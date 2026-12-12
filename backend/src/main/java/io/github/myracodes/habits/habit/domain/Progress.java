package io.github.myracodes.habits.habit.domain;

import java.util.Objects;

/**
 * How far a habit is over one period: {@code done} check-ins out of a {@code target}.
 */
public record Progress(DateRange period, int done, int target) {

    public Progress {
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

    public int remaining() {
        return Math.max(0, target - done);
    }

}
