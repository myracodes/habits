package io.github.myracodes.habits.habit.adapter.out.persistence;

import io.github.myracodes.habits.habit.application.port.PauseRepository;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.Pause;
import io.github.myracodes.habits.habit.domain.PauseId;
import io.github.myracodes.habits.habit.domain.PauseReason;
import io.github.myracodes.habits.user.domain.UserId;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Adapter for the {@link PauseRepository} port that stores pauses in PostgreSQL, with plain SQL. */
public class PostgresPauseRepository implements PauseRepository {

    private static final String COLUMNS = "id, owner_id, reason, start_date, end_date";

    private final JdbcClient jdbc;

    public PostgresPauseRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<Pause> findById(PauseId id) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM pause WHERE id = :id")
                .param("id", id.value())
                .query(PostgresPauseRepository::toPause)
                .optional();
    }

    @Override
    public List<Pause> findAllOwnedBy(UserId owner) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM pause WHERE owner_id = :ownerId")
                .param("ownerId", owner.value())
                .query(PostgresPauseRepository::toPause)
                .list();
    }

    /** An upsert, as for habits: never two pauses for two identical requests, never another owner's. */
    @Override
    public void save(Pause pause) {
        jdbc.sql("""
                INSERT INTO pause (id, owner_id, reason, start_date, end_date)
                VALUES (:id, :ownerId, :reason, :startDate, :endDate)
                ON CONFLICT (id) DO UPDATE
                SET reason = EXCLUDED.reason,
                    start_date = EXCLUDED.start_date,
                    end_date = EXCLUDED.end_date
                WHERE pause.owner_id = EXCLUDED.owner_id
                """)
                .param("id", pause.getId().value())
                .param("ownerId", pause.getOwnerId().value())
                .param("reason", pause.getReason().name())
                .param("startDate", pause.getRange().start())
                .param("endDate", pause.getRange().end())
                .update();
    }

    @Override
    public void deleteById(PauseId id) {
        jdbc.sql("DELETE FROM pause WHERE id = :id")
                .param("id", id.value())
                .update();
    }

    private static Pause toPause(ResultSet row, int rowNumber) throws SQLException {
        return new Pause(
                new PauseId(row.getObject("id", UUID.class)),
                new UserId(row.getObject("owner_id", UUID.class)),
                PauseReason.valueOf(row.getString("reason")),
                new DateRange(
                        row.getObject("start_date", LocalDate.class), row.getObject("end_date", LocalDate.class)));
    }

}
