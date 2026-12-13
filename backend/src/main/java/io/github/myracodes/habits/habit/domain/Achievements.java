package io.github.myracodes.habits.habit.domain;

import java.util.List;

/**
 * What a habit achieved up to its current period, computed from its check-ins.
 *
 * @param streak periods in a row where the target was reached, see {@link Habit#streak}
 * @param bestStreak the longest streak so far, see {@link Habit#bestStreak}
 * @param totalCheckIns check-ins so far, see {@link Habit#totalCheckIns}
 * @param points experience points, see {@link Habit#points}
 * @param badges the milestones reached, see {@link Badge#earned}
 */
public record Achievements(int streak, int bestStreak, int totalCheckIns, int points, List<Badge> badges) {

    public Achievements {
        // A copy that cannot be changed: the record stays immutable.
        badges = List.copyOf(badges);
    }

}
