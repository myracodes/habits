package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;

/**
 * Gives one habit, e.g. to fill the form that edits it.
 */
public class GetHabitUseCase {

    private final HabitRepository habits;

    public GetHabitUseCase(HabitRepository habits) {
        this.habits = habits;
    }

    public Habit get(HabitId id) {
        return habits.findById(id).orElseThrow(() -> new HabitNotFoundException(id));
    }

}
