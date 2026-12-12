package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.domain.HabitId;

public class HabitNotFoundException extends RuntimeException {

    public HabitNotFoundException(HabitId id) {
        super("Habit " + id.value() + " not found");
    }

}
