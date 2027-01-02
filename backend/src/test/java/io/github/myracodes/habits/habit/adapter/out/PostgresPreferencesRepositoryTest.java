package io.github.myracodes.habits.habit.adapter.out;

import io.github.myracodes.habits.IntegrationTest;
import io.github.myracodes.habits.habit.adapter.out.persistence.PostgresPreferencesRepository;
import io.github.myracodes.habits.habit.application.port.PreferencesRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

@IntegrationTest
class PostgresPreferencesRepositoryTest extends PreferencesRepositoryContract {

    @Autowired
    private JdbcClient jdbc;

    @Override
    protected PreferencesRepository preferences() {
        return new PostgresPreferencesRepository(jdbc);
    }

}
