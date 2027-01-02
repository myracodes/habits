package io.github.myracodes.habits.habit.adapter.out.persistence;

import io.github.myracodes.habits.habit.application.port.PreferencesRepository;
import io.github.myracodes.habits.habit.domain.Preferences;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Adapter for the {@link PreferencesRepository} port: a row per user in PostgreSQL, with plain SQL. */
public class PostgresPreferencesRepository implements PreferencesRepository {

    private final JdbcClient jdbc;

    public PostgresPreferencesRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<Preferences> findByOwner(UserId owner) {
        return jdbc.sql("SELECT badges_shown FROM preferences WHERE owner_id = :ownerId")
                .param("ownerId", owner.value())
                .query((row, rowNumber) -> new Preferences(row.getBoolean("badges_shown")))
                .optional();
    }

    /** An upsert: two requests at the same time never fail nor store two rows. */
    @Override
    public void save(UserId owner, Preferences preferences) {
        jdbc.sql("""
                INSERT INTO preferences (owner_id, badges_shown)
                VALUES (:ownerId, :badgesShown)
                ON CONFLICT (owner_id) DO UPDATE
                SET badges_shown = EXCLUDED.badges_shown
                """)
                .param("ownerId", owner.value())
                .param("badgesShown", preferences.badgesShown())
                .update();
    }

    @Override
    public void deleteByOwner(UserId owner) {
        jdbc.sql("DELETE FROM preferences WHERE owner_id = :ownerId")
                .param("ownerId", owner.value())
                .update();
    }

}
