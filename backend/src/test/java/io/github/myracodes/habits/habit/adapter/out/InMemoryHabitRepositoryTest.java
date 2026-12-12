package io.github.myracodes.habits.habit.adapter.out;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryHabitRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;

class InMemoryHabitRepositoryTest extends HabitRepositoryContract {

    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();

    @Override
    protected HabitRepository habits() {
        return habits;
    }

}
