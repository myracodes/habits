package io.github.myracodes.habits.habit.domain;

import java.time.LocalDate;
import java.util.Objects;

/**
 * How many times a habit was checked in on one day.
 *
 * <p>Enough to tell whether a past period was completed, without loading each of its check-ins.
 */
public record CheckInCount(HabitId habitId, LocalDate date, int count) {

    public CheckInCount {
        Objects.requireNonNull(habitId, "habitId must not be null");
        Objects.requireNonNull(date, "date must not be null");
        if (count < 1) {
            throw new IllegalArgumentException("count must be at least 1, got " + count);
        }
    }

}
