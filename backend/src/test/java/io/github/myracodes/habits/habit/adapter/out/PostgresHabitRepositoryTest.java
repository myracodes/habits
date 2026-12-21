package io.github.myracodes.habits.habit.adapter.out;

import io.github.myracodes.habits.IntegrationTest;
import io.github.myracodes.habits.habit.adapter.out.persistence.PostgresCategoryRepository;
import io.github.myracodes.habits.habit.adapter.out.persistence.PostgresHabitRepository;
import io.github.myracodes.habits.habit.application.port.CategoryRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

@IntegrationTest
class PostgresHabitRepositoryTest extends HabitRepositoryContract {

    @Autowired
    private JdbcClient jdbc;

    @Override
    protected HabitRepository habits() {
        return new PostgresHabitRepository(jdbc);
    }

    @Override
    protected CategoryRepository categories() {
        return new PostgresCategoryRepository(jdbc);
    }

}
