package io.github.myracodes.habits.habit.domain;

import java.time.LocalDate;
import java.util.Objects;

/**
 * One completion of a habit, on the user's local day.
 */
public record CheckIn(HabitId habitId, LocalDate date) {

    public CheckIn {
        Objects.requireNonNull(habitId, "habitId must not be null");
        Objects.requireNonNull(date, "date must not be null");
    }

}
