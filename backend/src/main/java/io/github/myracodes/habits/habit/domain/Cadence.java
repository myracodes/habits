package io.github.myracodes.habits.habit.domain;

import static java.time.DayOfWeek.MONDAY;
import static java.time.DayOfWeek.SUNDAY;
import static java.time.temporal.TemporalAdjusters.firstDayOfYear;
import static java.time.temporal.TemporalAdjusters.lastDayOfMonth;
import static java.time.temporal.TemporalAdjusters.lastDayOfYear;
import static java.time.temporal.TemporalAdjusters.nextOrSame;
import static java.time.temporal.TemporalAdjusters.previousOrSame;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;

/**
 * The period over which a habit's target is counted, then starts again from zero.
 */
public enum Cadence {
    DAILY,
    WEEKLY,
    MONTHLY,
    YEARLY;

    /**
     * Returns the period of this cadence that contains the given day.
     * Weeks run from Monday to Sunday, years from January to December.
     */
    public DateRange periodContaining(LocalDate day) {
        Objects.requireNonNull(day, "day must not be null");
        return switch (this) {
            case DAILY -> new DateRange(day, day);
            case WEEKLY -> new DateRange(day.with(previousOrSame(MONDAY)), day.with(nextOrSame(SUNDAY)));
            case MONTHLY -> new DateRange(day.withDayOfMonth(1), day.with(lastDayOfMonth()));
            case YEARLY -> new DateRange(day.with(firstDayOfYear()), day.with(lastDayOfYear()));
        };
    }

    /** Returns the period of this cadence that ends just before the given one starts. */
    public DateRange periodBefore(DateRange period) {
        return periodContaining(period.start().minusDays(1));
    }

    /** Returns the period of this cadence that starts just after the given one ends. */
    public DateRange periodAfter(DateRange period) {
        return periodContaining(period.end().plusDays(1));
    }

    /**
     * Returns the periods of this cadence that overlap the range, oldest first. They are whole
     * periods: the first one may start before the range, the last one may end after it.
     */
    public List<DateRange> periodsOverlapping(DateRange range) {
        // Like a for loop: a first period, a condition to go on, and how to get the next period.
        return Stream.iterate(
                        periodContaining(range.start()),
                        period -> !period.start().isAfter(range.end()),
                        this::periodAfter)
                .toList();
    }

    /**
     * Whether a {@link Pause} during a period of this cadence, even of one day, protects the streak when
     * the period is missed. Not for a year: nearly every year has a day of holiday, so no missed year
     * would ever break a streak, and the rest of the year leaves the time to do the habit.
     */
    public boolean isProtectedByPauses() {
        return this != YEARLY;
    }

}
