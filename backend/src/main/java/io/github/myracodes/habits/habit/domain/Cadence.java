package io.github.myracodes.habits.habit.domain;

import static java.time.DayOfWeek.MONDAY;
import static java.time.DayOfWeek.SUNDAY;
import static java.time.temporal.TemporalAdjusters.lastDayOfMonth;
import static java.time.temporal.TemporalAdjusters.nextOrSame;
import static java.time.temporal.TemporalAdjusters.previousOrSame;

import java.time.LocalDate;
import java.util.Objects;

/**
 * The period over which a habit's target is counted, then starts again from zero.
 */
public enum Cadence {
    DAILY,
    WEEKLY,
    MONTHLY;

    /**
     * Returns the period of this cadence that contains the given day.
     * Weeks run from Monday to Sunday.
     */
    public DateRange periodContaining(LocalDate day) {
        Objects.requireNonNull(day, "day must not be null");
        return switch (this) {
            case DAILY -> new DateRange(day, day);
            case WEEKLY -> new DateRange(day.with(previousOrSame(MONDAY)), day.with(nextOrSame(SUNDAY)));
            case MONTHLY -> new DateRange(day.withDayOfMonth(1), day.with(lastDayOfMonth()));
        };
    }

    /** Returns the period of this cadence that ends just before the given one starts. */
    public DateRange periodBefore(DateRange period) {
        return periodContaining(period.start().minusDays(1));
    }

}
