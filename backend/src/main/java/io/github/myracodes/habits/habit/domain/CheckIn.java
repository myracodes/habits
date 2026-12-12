package io.github.myracodes.habits.habit.domain;

import java.time.LocalDate;
import java.util.Objects;

/**
 * One completion of a habit, on the user's local day.
 *
 * <p>A check-in has an id but never changes once made (it can only be undone),
 * so it is a record: two check-ins are equal when all their fields are equal.
 */
public record CheckIn(CheckInId id, HabitId habitId, LocalDate date) {

    public CheckIn {
        Objects.requireNonNull(id, "id must not be null");
        Objects.requireNonNull(habitId, "habitId must not be null");
        Objects.requireNonNull(date, "date must not be null");
    }

}
