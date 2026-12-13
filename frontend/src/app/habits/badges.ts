import { Badge, Cadence, HabitProgress } from "./habit";

// The same goals as the backend's Badge, to show a badge as soon as it is earned.

/** In periods of the cadence: about a week, a month, a season and a year of days. */
const STREAK_GOALS: Record<Cadence, readonly number[]> = {
    DAILY: [7, 30, 100, 365],
    WEEKLY: [4, 12, 26, 52],
    MONTHLY: [3, 6, 12, 24],
};
const CHECK_IN_GOALS: readonly number[] = [1, 10, 50, 100, 500, 1000];

/** A badge still to earn, and how far the habit is from it: e.g. 12 of 30 days in a row. */
export interface NextBadge {
    readonly badge: Badge;
    readonly reached: number;
}

/** The badges earned with this best streak and number of check-ins: streaks first, smallest goals first. */
export function earnedBadges(cadence: Cadence, bestStreak: number, totalCheckIns: number): Badge[] {
    return [
        ...STREAK_GOALS[cadence]
            .filter((goal) => goal <= bestStreak)
            .map((goal): Badge => ({ kind: "STREAK", goal })),
        ...CHECK_IN_GOALS.filter((goal) => goal <= totalCheckIns).map((goal): Badge => ({
            kind: "CHECK_INS",
            goal,
        })),
    ];
}

/** The number of badges of all these habits. */
export function badgeCount(habits: readonly HabitProgress[]): number {
    return habits.reduce((count, habit) => count + habit.badges.length, 0);
}

/**
 * The next badge of each kind, if any is left. A streak badge needs a streak that long: how far the
 * habit is from it is its current streak, not its best one.
 */
export function nextBadges(habit: HabitProgress): NextBadge[] {
    const { frequency, streak, bestStreak, totalCheckIns } = habit;
    const streakGoal = STREAK_GOALS[frequency.cadence].find((goal) => goal > bestStreak);
    const checkInGoal = CHECK_IN_GOALS.find((goal) => goal > totalCheckIns);
    const next: NextBadge[] = [];
    if (streakGoal !== undefined) {
        next.push({ badge: { kind: "STREAK", goal: streakGoal }, reached: streak });
    }
    if (checkInGoal !== undefined) {
        next.push({ badge: { kind: "CHECK_INS", goal: checkInGoal }, reached: totalCheckIns });
    }
    return next;
}
