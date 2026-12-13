package io.github.myracodes.habits.habit.adapter.out.persistence;

import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.CheckInCount;
import io.github.myracodes.habits.habit.domain.CheckInId;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.HabitId;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;

/**
 * Adapter for the {@link CheckInRepository} port that stores check-ins in PostgreSQL, with plain SQL.
 */
public class PostgresCheckInRepository implements CheckInRepository {

    private final JdbcClient jdbc;

    public PostgresCheckInRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<CheckIn> findById(CheckInId id) {
        return jdbc.sql("SELECT id, habit_id, date FROM check_in WHERE id = :id")
                .param("id", id.value())
                .query(PostgresCheckInRepository::toCheckIn)
                .optional();
    }

    @Override
    public List<CheckIn> findWithin(Collection<HabitId> habitIds, DateRange range) {
        // "IN ()" is not valid SQL: without habits, there is nothing to look for.
        if (habitIds.isEmpty()) {
            return List.of();
        }
        return jdbc.sql("""
                SELECT id, habit_id, date FROM check_in
                WHERE habit_id IN (:habitIds) AND date BETWEEN :start AND :end
                """)
                // A list parameter becomes one placeholder per value: IN (?, ?, ?).
                .param("habitIds", habitIds.stream().map(HabitId::value).toList())
                .param("start", range.start())
                .param("end", range.end())
                .query(PostgresCheckInRepository::toCheckIn)
                .list();
    }

    @Override
    public List<CheckInCount> countPerDay(Collection<HabitId> habitIds) {
        if (habitIds.isEmpty()) {
            return List.of();
        }
        // The database counts: it sends one row per habit and day, not one per check-in.
        return jdbc.sql("""
                SELECT habit_id, date, count(*) AS count FROM check_in
                WHERE habit_id IN (:habitIds)
                GROUP BY habit_id, date
                """)
                .param("habitIds", habitIds.stream().map(HabitId::value).toList())
                .query((row, rowNumber) -> new CheckInCount(
                        new HabitId(row.getObject("habit_id", UUID.class)),
                        row.getObject("date", LocalDate.class),
                        row.getInt("count")))
                .list();
    }

    /**
     * Ignores a check-in whose id is already stored. Two identical check-ins arriving
     * at the same time (e.g. sent again by the phone's queue) are recorded only once.
     */
    @Override
    public void save(CheckIn checkIn) {
        jdbc.sql("""
                INSERT INTO check_in (id, habit_id, date)
                VALUES (:id, :habitId, :date)
                ON CONFLICT (id) DO NOTHING
                """)
                .param("id", checkIn.id().value())
                .param("habitId", checkIn.habitId().value())
                .param("date", checkIn.date())
                .update();
    }

    @Override
    public void deleteById(CheckInId id) {
        jdbc.sql("DELETE FROM check_in WHERE id = :id")
                .param("id", id.value())
                .update();
    }

    @Override
    public void deleteByHabitId(HabitId habitId) {
        jdbc.sql("DELETE FROM check_in WHERE habit_id = :habitId")
                .param("habitId", habitId.value())
                .update();
    }

    private static CheckIn toCheckIn(ResultSet row, int rowNumber) throws SQLException {
        return new CheckIn(
                new CheckInId(row.getObject("id", UUID.class)),
                new HabitId(row.getObject("habit_id", UUID.class)),
                row.getObject("date", LocalDate.class));
    }

}
