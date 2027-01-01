package io.github.myracodes.habits.habit.domain;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.Collections;
import java.util.EnumSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

/**
 * How many times a habit should be done per period, e.g. 3 times a day or once a week, on which days
 * of the week a daily habit is due, e.g. on Sunday only, and in which months a yearly habit should be
 * done, e.g. from February to April.
 *
 * <p>The periods of a habit are those of its cadence, without the days it is not due: for a daily
 * habit due on Sunday, the period before a Sunday is the Sunday before. Check-ins on other days stay
 * stored, but do not count: changing the days changes what counted, without losing anything.
 *
 * <p>The months are only a reminder, unlike the days: the app shows the habit from the first one, and
 * says it is late after the last one. Done in any other month, it counts for its year all the same:
 * nothing computed here (streaks, points, history) reads them.
 */
public record Frequency(int times, Cadence cadence, Set<DayOfWeek> days, MonthRange months) {

    /** Monday to Sunday: the days of a weekly, monthly or yearly habit, and of a daily habit by default. */
    public static final Set<DayOfWeek> EVERY_DAY = Collections.unmodifiableSet(EnumSet.allOf(DayOfWeek.class));

    public Frequency {
        if (times < 1) {
            throw new IllegalArgumentException("times must be at least 1, got " + times);
        }
        Objects.requireNonNull(cadence, "cadence must not be null");
        Objects.requireNonNull(days, "days must not be null");
        if (days.isEmpty()) {
            throw new IllegalArgumentException("days must not be empty");
        }
        // "2 times a week, on Tuesday and Thursday" is a daily habit on those days: one rule, not two.
        if (cadence != Cadence.DAILY && !days.equals(EVERY_DAY)) {
            throw new IllegalArgumentException("days can only be chosen for a daily habit, got " + days);
        }
        Objects.requireNonNull(months, "months must not be null");
        if (cadence != Cadence.YEARLY && !months.equals(MonthRange.WHOLE_YEAR)) {
            throw new IllegalArgumentException("months can only be chosen for a yearly habit, got " + months);
        }
        // An EnumSet keeps the days from Monday to Sunday; the copy cannot be changed from outside.
        days = Collections.unmodifiableSet(EnumSet.copyOf(days));
    }

    /** A frequency due every day of the week, all year round. */
    public Frequency(int times, Cadence cadence) {
        this(times, cadence, EVERY_DAY, MonthRange.WHOLE_YEAR);
    }

    public static Frequency daily(int times) {
        return new Frequency(times, Cadence.DAILY);
    }

    /** A daily frequency due on these days only, e.g. {@code daily(1, Set.of(SUNDAY))}. */
    public static Frequency daily(int times, Set<DayOfWeek> days) {
        return new Frequency(times, Cadence.DAILY, days, MonthRange.WHOLE_YEAR);
    }

    public static Frequency weekly(int times) {
        return new Frequency(times, Cadence.WEEKLY);
    }

    public static Frequency monthly(int times) {
        return new Frequency(times, Cadence.MONTHLY);
    }

    public static Frequency yearly(int times) {
        return new Frequency(times, Cadence.YEARLY);
    }

    /** A yearly frequency to reach in these months, e.g. {@code yearly(1, new MonthRange(FEBRUARY, APRIL))}. */
    public static Frequency yearly(int times, MonthRange months) {
        return new Frequency(times, Cadence.YEARLY, EVERY_DAY, months);
    }

    /** Whether the habit is due on that day: always, unless it is a daily habit due on other days. */
    public boolean isDueOn(LocalDate day) {
        return days.contains(day.getDayOfWeek());
    }

    /** The period that ends before the given one: for a daily habit, the day before that it is due on. */
    public DateRange periodBefore(DateRange period) {
        DateRange before = cadence.periodBefore(period);
        // At most six days back: at least one day of the week is due.
        while (!isDueOn(before.start())) {
            before = cadence.periodBefore(before);
        }
        return before;
    }

    /** The periods that overlap the range, oldest first, as {@link Cadence#periodsOverlapping}, but only due ones. */
    public List<DateRange> periodsOverlapping(DateRange range) {
        return cadence.periodsOverlapping(range).stream()
                .filter(period -> isDueOn(period.start()))
                .toList();
    }

}
