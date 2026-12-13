// Test data shared by the tests. The app itself never imports this file.
import { earnedBadges } from "./badges";
import { pointsFor } from "./experience";
import { CheckIn, HabitProgress } from "./habit";
import { EarnedBefore } from "./habit-progress";

/** The day the tests' clock is set to: Saturday 12 December 2026. */
export const TEST_DAY = "2026-12-12";

/** A daily habit on TEST_DAY, with `done` check-ins that day, and nothing earned before. */
export function dailyHabit(name: string, done: number, target: number): HabitProgress {
    const id = crypto.randomUUID();
    const checkIns: CheckIn[] = Array.from({ length: done }, () => ({
        id: crypto.randomUUID(),
        habitId: id,
        date: TEST_DAY,
    }));
    return {
        id,
        name,
        frequency: { times: target, cadence: "DAILY" },
        progress: {
            done,
            target,
            completed: done >= target,
            periodStart: TEST_DAY,
            periodEnd: TEST_DAY,
            checkIns,
        },
        streak: done >= target ? 1 : 0,
        bestStreak: done >= target ? 1 : 0,
        totalCheckIns: done,
        points: pointsFor(done, target),
        badges: earnedBadges("DAILY", done >= target ? 1 : 0, done),
    };
}

/** What a habit achieved before its current period: nothing, except what is given. */
export function earned(achieved: Partial<EarnedBefore>): EarnedBefore {
    return { streak: 0, bestStreak: 0, totalCheckIns: 0, points: 0, ...achieved };
}

/** Lets pending promises run, e.g. a change waiting in the outbox before its request is sent. */
export function settle(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 0));
}
