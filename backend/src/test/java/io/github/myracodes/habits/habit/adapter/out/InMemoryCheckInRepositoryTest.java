package io.github.myracodes.habits.habit.adapter.out;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryCheckInRepository;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryHabitRepository;
import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;

class InMemoryCheckInRepositoryTest extends CheckInRepositoryContract {

    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();
    private final InMemoryCheckInRepository checkIns = new InMemoryCheckInRepository();

    @Override
    protected HabitRepository habits() {
        return habits;
    }

    @Override
    protected CheckInRepository checkIns() {
        return checkIns;
    }

}
