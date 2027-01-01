package io.github.myracodes.habits.habit.adapter.out.persistence;

import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.Cadence;
import io.github.myracodes.habits.habit.domain.CategoryId;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.habit.domain.MonthRange;
import io.github.myracodes.habits.user.domain.UserId;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.Month;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;

/**
 * Adapter for the {@link HabitRepository} port that stores habits in PostgreSQL, with plain SQL.
 * The table is created by the Flyway migrations in {@code src/main/resources/db/migration}.
 */
public class PostgresHabitRepository implements HabitRepository {

    private final JdbcClient jdbc;

    public PostgresHabitRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    private static final String COLUMNS = """
            id, owner_id, name, frequency_times, frequency_cadence, frequency_days,
            frequency_first_month, frequency_last_month, category_id, archived_on""";

    @Override
    public Optional<Habit> findById(HabitId id) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM habit WHERE id = :id")
                .param("id", id.value())
                .query(PostgresHabitRepository::toHabit)
                .optional();
    }

    @Override
    public List<Habit> findAllOwnedBy(UserId owner) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM habit WHERE owner_id = :ownerId")
                .param("ownerId", owner.value())
                .query(PostgresHabitRepository::toHabit)
                .list();
    }

    /**
     * "Upsert" in one statement: inserts the habit, or updates it if the id already exists.
     * Two identical requests arriving at the same time cannot create the habit twice.
     * The WHERE clause is a last line of defence: a habit of another owner is never overwritten.
     */
    @Override
    public void save(Habit habit) {
        jdbc.sql("""
                INSERT INTO habit (
                    id, owner_id, name, frequency_times, frequency_cadence, frequency_days,
                    frequency_first_month, frequency_last_month, category_id, archived_on)
                VALUES (
                    :id, :ownerId, :name, :times, :cadence, :days,
                    :firstMonth, :lastMonth, :categoryId, :archivedOn)
                ON CONFLICT (id) DO UPDATE
                SET name = EXCLUDED.name,
                    frequency_times = EXCLUDED.frequency_times,
                    frequency_cadence = EXCLUDED.frequency_cadence,
                    frequency_days = EXCLUDED.frequency_days,
                    frequency_first_month = EXCLUDED.frequency_first_month,
                    frequency_last_month = EXCLUDED.frequency_last_month,
                    category_id = EXCLUDED.category_id,
                    archived_on = EXCLUDED.archived_on
                WHERE habit.owner_id = EXCLUDED.owner_id
                """)
                .param("id", habit.getId().value())
                .param("ownerId", habit.getOwnerId().value())
                .param("name", habit.getName())
                .param("times", habit.getFrequency().times())
                .param("cadence", habit.getFrequency().cadence().name())
                // A Java array becomes a PostgreSQL array: {MONDAY,SUNDAY}.
                .param("days", habit.getFrequency().days().stream().map(DayOfWeek::name).toArray(String[]::new))
                .param("firstMonth", habit.getFrequency().months().first().getValue())
                .param("lastMonth", habit.getFrequency().months().last().getValue())
                // Its SQL type given, as null has none: PostgreSQL could not tell what this null is.
                .param("categoryId", habit.getCategoryId().map(CategoryId::value).orElse(null), Types.OTHER)
                .param("archivedOn", habit.getArchivedOn().orElse(null), Types.DATE)
                .update();
    }

    @Override
    public void deleteById(HabitId id) {
        jdbc.sql("DELETE FROM habit WHERE id = :id")
                .param("id", id.value())
                .update();
    }

    private static Habit toHabit(ResultSet row, int rowNumber) throws SQLException {
        Set<DayOfWeek> days = Arrays.stream((String[]) row.getArray("frequency_days").getArray())
                .map(DayOfWeek::valueOf)
                .collect(Collectors.toSet());
        MonthRange months = new MonthRange(
                Month.of(row.getInt("frequency_first_month")),
                Month.of(row.getInt("frequency_last_month")));
        Frequency frequency = new Frequency(
                row.getInt("frequency_times"),
                Cadence.valueOf(row.getString("frequency_cadence")),
                days,
                months);
        Habit habit = new Habit(
                new HabitId(row.getObject("id", UUID.class)),
                new UserId(row.getObject("owner_id", UUID.class)),
                row.getString("name"),
                frequency);
        UUID categoryId = row.getObject("category_id", UUID.class);
        if (categoryId != null) {
            habit.putIn(new CategoryId(categoryId));
        }
        LocalDate archivedOn = row.getObject("archived_on", LocalDate.class);
        if (archivedOn != null) {
            habit.archive(archivedOn);
        }
        return habit;
    }

}
