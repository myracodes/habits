package io.github.myracodes.habits.habit.domain;

import java.util.Comparator;
import java.util.List;
import java.util.Objects;

/**
 * How far a habit is over one period: its check-ins in that period, out of a {@code target}.
 *
 * <p>The check-ins are kept, not just counted, so that the app can show and undo them.
 */
public record Progress(DateRange period, List<CheckIn> checkIns, int target) {

    public Progress {
        Objects.requireNonNull(period, "period must not be null");
        Objects.requireNonNull(checkIns, "checkIns must not be null");
        if (target < 1) {
            throw new IllegalArgumentException("target must be at least 1, got " + target);
        }
        for (CheckIn checkIn : checkIns) {
            if (!period.contains(checkIn.date())) {
                throw new IllegalArgumentException(
                        "check-in on " + checkIn.date() + " is outside the period " + period);
            }
        }
        // Oldest first. toList() also makes a copy that cannot be changed.
        checkIns = checkIns.stream().sorted(Comparator.comparing(CheckIn::date)).toList();
    }

    public int done() {
        return checkIns.size();
    }

    public boolean isCompleted() {
        return done() >= target;
    }

    public int remaining() {
        return Math.max(0, target - done());
    }

}
