package io.github.myracodes.habits.habit.domain;

/**
 * Experience points (XP), earned by checking in habits, and the level they give.
 *
 * <p>Each check-in brings 10 points, up to the target of its period: checking in more often than
 * planned brings nothing more. Reaching the target brings 20 points more. Each level needs 100 points
 * more than the one before: level 2 starts at 100 points, level 3 at 300, level 4 at 600.
 */
public record Experience(int points) {

    public static final int POINTS_PER_CHECK_IN = 10;
    public static final int POINTS_PER_COMPLETED_PERIOD = 20;
    private static final int MORE_POINTS_PER_LEVEL = 100;

    public Experience {
        if (points < 0) {
            throw new IllegalArgumentException("points must not be negative, got " + points);
        }
    }

    /** Points earned over one period, with {@code done} check-ins out of a {@code target}. */
    public static int pointsFor(int done, int target) {
        int counted = Math.min(done, target);
        int bonus = done >= target ? POINTS_PER_COMPLETED_PERIOD : 0;
        return counted * POINTS_PER_CHECK_IN + bonus;
    }

    public int level() {
        int level = 1;
        while (pointsToReach(level + 1) <= points) {
            level++;
        }
        return level;
    }

    /** Points at which the current level started. */
    public int levelStart() {
        return pointsToReach(level());
    }

    /** Points at which the next level starts. */
    public int nextLevelStart() {
        return pointsToReach(level() + 1);
    }

    // 100 + 200 + ... for each level before: 0 for level 1, 100 for level 2, 300 for level 3.
    private static int pointsToReach(int level) {
        return MORE_POINTS_PER_LEVEL * level * (level - 1) / 2;
    }

}
