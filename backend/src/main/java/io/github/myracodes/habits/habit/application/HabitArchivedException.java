package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.domain.HabitId;

/** The habit is archived: it is not followed, so it cannot be checked in until it is restored. */
public class HabitArchivedException extends RuntimeException {

    public HabitArchivedException(HabitId id) {
        super("Habit " + id.value() + " is archived");
    }

}
