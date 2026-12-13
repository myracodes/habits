package io.github.myracodes.habits.habit.domain;

import java.util.Objects;

/**
 * How far a habit got over one period: {@code done} check-ins out of a {@code target}.
 *
 * <p>Unlike {@link Progress}, it only counts the check-ins, without keeping each of them: enough for
 * the history, which can span a year.
 */
public record PeriodSummary(DateRange period, int done, int target) {

    public PeriodSummary {
        Objects.requireNonNull(period, "period must not be null");
        if (done < 0) {
            throw new IllegalArgumentException("done must not be negative, got " + done);
        }
        if (target < 1) {
            throw new IllegalArgumentException("target must be at least 1, got " + target);
        }
    }

    public boolean isCompleted() {
        return done >= target;
    }

}
