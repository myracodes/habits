package io.github.myracodes.habits.habit.domain;

import java.util.Objects;

/**
 * How many times a habit should be done per period, e.g. 3 times a day or once a week.
 */
public record Frequency(int times, Cadence cadence) {

    public Frequency {
        if (times < 1) {
            throw new IllegalArgumentException("times must be at least 1, got " + times);
        }
        Objects.requireNonNull(cadence, "cadence must not be null");
    }

    public static Frequency daily(int times) {
        return new Frequency(times, Cadence.DAILY);
    }

    public static Frequency weekly(int times) {
        return new Frequency(times, Cadence.WEEKLY);
    }

    public static Frequency monthly(int times) {
        return new Frequency(times, Cadence.MONTHLY);
    }

}
