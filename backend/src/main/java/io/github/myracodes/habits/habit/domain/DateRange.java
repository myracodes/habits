package io.github.myracodes.habits.habit.domain;

import java.time.LocalDate;
import java.util.Objects;

/**
 * A range of days, from {@code start} to {@code end}, both included.
 */
public record DateRange(LocalDate start, LocalDate end) {

    public DateRange {
        Objects.requireNonNull(start, "start must not be null");
        Objects.requireNonNull(end, "end must not be null");
        if (end.isBefore(start)) {
            throw new IllegalArgumentException("end (" + end + ") must not be before start (" + start + ")");
        }
    }

    public boolean contains(LocalDate day) {
        return !day.isBefore(start) && !day.isAfter(end);
    }

    /** Returns the smallest range that covers both this range and the other one. */
    public DateRange spanWith(DateRange other) {
        LocalDate earliestStart = start.isBefore(other.start) ? start : other.start;
        LocalDate latestEnd = end.isAfter(other.end) ? end : other.end;
        return new DateRange(earliestStart, latestEnd);
    }

}
