package io.github.myracodes.habits.habit.adapter.out;

import io.github.myracodes.habits.IntegrationTest;
import io.github.myracodes.habits.habit.adapter.out.persistence.PostgresPauseRepository;
import io.github.myracodes.habits.habit.application.port.PauseRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

@IntegrationTest
class PostgresPauseRepositoryTest extends PauseRepositoryContract {

    @Autowired
    private JdbcClient jdbc;

    @Override
    protected PauseRepository pauses() {
        return new PostgresPauseRepository(jdbc);
    }

}
