package io.github.myracodes.habits.habit.adapter.out;

import io.github.myracodes.habits.IntegrationTest;
import io.github.myracodes.habits.habit.adapter.out.persistence.PostgresCategoryRepository;
import io.github.myracodes.habits.habit.application.port.CategoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

@IntegrationTest
class PostgresCategoryRepositoryTest extends CategoryRepositoryContract {

    @Autowired
    private JdbcClient jdbc;

    @Override
    protected CategoryRepository categories() {
        return new PostgresCategoryRepository(jdbc);
    }

}
