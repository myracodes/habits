package io.github.myracodes.habits.habit.adapter.out.persistence;

import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.Cadence;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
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

    @Override
    public Optional<Habit> findById(HabitId id) {
        return jdbc.sql("SELECT id, name, frequency_times, frequency_cadence FROM habit WHERE id = :id")
                .param("id", id.value())
                .query(PostgresHabitRepository::toHabit)
                .optional();
    }

    @Override
    public List<Habit> findAll() {
        return jdbc.sql("SELECT id, name, frequency_times, frequency_cadence FROM habit")
                .query(PostgresHabitRepository::toHabit)
                .list();
    }

    /**
     * "Upsert" in one statement: inserts the habit, or updates it if the id already exists.
     * Two identical requests arriving at the same time cannot create the habit twice.
     */
    @Override
    public void save(Habit habit) {
        jdbc.sql("""
                INSERT INTO habit (id, name, frequency_times, frequency_cadence)
                VALUES (:id, :name, :times, :cadence)
                ON CONFLICT (id) DO UPDATE
                SET name = EXCLUDED.name,
                    frequency_times = EXCLUDED.frequency_times,
                    frequency_cadence = EXCLUDED.frequency_cadence
                """)
                .param("id", habit.getId().value())
                .param("name", habit.getName())
                .param("times", habit.getFrequency().times())
                .param("cadence", habit.getFrequency().cadence().name())
                .update();
    }

    @Override
    public void deleteById(HabitId id) {
        jdbc.sql("DELETE FROM habit WHERE id = :id")
                .param("id", id.value())
                .update();
    }

    private static Habit toHabit(ResultSet row, int rowNumber) throws SQLException {
        Frequency frequency = new Frequency(
                row.getInt("frequency_times"),
                Cadence.valueOf(row.getString("frequency_cadence")));
        return new Habit(new HabitId(row.getObject("id", UUID.class)), row.getString("name"), frequency);
    }

}
