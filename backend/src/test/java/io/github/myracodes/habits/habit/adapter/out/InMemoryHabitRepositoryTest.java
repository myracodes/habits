package io.github.myracodes.habits.habit.adapter.out;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryCategoryRepository;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryHabitRepository;
import io.github.myracodes.habits.habit.application.port.CategoryRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;

class InMemoryHabitRepositoryTest extends HabitRepositoryContract {

    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();
    private final InMemoryCategoryRepository categories = new InMemoryCategoryRepository();

    @Override
    protected HabitRepository habits() {
        return habits;
    }

    @Override
    protected CategoryRepository categories() {
        return categories;
    }

}
