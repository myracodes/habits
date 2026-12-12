package io.github.myracodes.habits.habit.adapter.out;

import io.github.myracodes.habits.IntegrationTest;
import io.github.myracodes.habits.habit.adapter.out.persistence.PostgresCheckInRepository;
import io.github.myracodes.habits.habit.adapter.out.persistence.PostgresHabitRepository;
import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

@IntegrationTest
class PostgresCheckInRepositoryTest extends CheckInRepositoryContract {

    @Autowired
    private JdbcClient jdbc;

    @Override
    protected HabitRepository habits() {
        return new PostgresHabitRepository(jdbc);
    }

    @Override
    protected CheckInRepository checkIns() {
        return new PostgresCheckInRepository(jdbc);
    }

}
