package io.github.myracodes.habits.habit.domain;

import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;

/**
 * A milestone reached with a habit: a streak of {@code goal} periods, or {@code goal} check-ins.
 *
 * <p>Like the streak and the points, badges are computed from the check-ins, never stored. A badge
 * stays once earned, since it counts the best streak, not the current one; an undo can take it back.
 */
public record Badge(Kind kind, int goal) {

    public enum Kind {
        /** The best streak reached the goal, e.g. 7 days in a row. */
        STREAK,
        /** The habit was checked in at least that many times, e.g. 100 times. */
        CHECK_INS
    }

    private static final List<Integer> CHECK_IN_GOALS = List.of(1, 10, 50, 100, 500, 1000);

    public Badge {
        Objects.requireNonNull(kind, "kind must not be null");
        if (goal < 1) {
            throw new IllegalArgumentException("goal must be at least 1, got " + goal);
        }
    }

    /**
     * Streak goals, in periods of the cadence: about a week, a month, a season and a year of days.
     * For years, they start at two: a single year is not a streak yet.
     */
    private static List<Integer> streakGoals(Cadence cadence) {
        return switch (cadence) {
            case DAILY -> List.of(7, 30, 100, 365);
            case WEEKLY -> List.of(4, 12, 26, 52);
            case MONTHLY -> List.of(3, 6, 12, 24);
            case YEARLY -> List.of(2, 3, 5, 10);
        };
    }

    /** The badges earned with this best streak and number of check-ins: streaks first, smallest goals first. */
    public static List<Badge> earned(Cadence cadence, int bestStreak, int totalCheckIns) {
        Stream<Badge> streaks = streakGoals(cadence).stream()
                .filter(goal -> goal <= bestStreak)
                .map(goal -> new Badge(Kind.STREAK, goal));
        Stream<Badge> checkIns = CHECK_IN_GOALS.stream()
                .filter(goal -> goal <= totalCheckIns)
                .map(goal -> new Badge(Kind.CHECK_INS, goal));
        return Stream.concat(streaks, checkIns).toList();
    }

}
