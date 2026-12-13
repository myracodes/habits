// Test data shared by the tests. The app itself never imports this file.
import { pointsFor } from "./experience";
import { CheckIn, HabitProgress } from "./habit";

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
        points: pointsFor(done, target),
    };
}

/** Lets pending promises run, e.g. a change waiting in the outbox before its request is sent. */
export function settle(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 0));
}
