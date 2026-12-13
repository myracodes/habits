import { Badge, Cadence, Frequency, HabitProgress } from "./habit";

// A Record over the Cadence type: adding a cadence without its label does not compile.
const PERIOD: Record<Cadence, string> = { DAILY: "day", WEEKLY: "week", MONTHLY: "month" };
const CURRENT_PERIOD: Record<Cadence, string> = {
    DAILY: "today",
    WEEKLY: "this week",
    MONTHLY: "this month",
};

/** How often a habit should be done: "Every day", "Twice a week", "3 times a day". */
export function frequencyLabel({ times, cadence }: Frequency): string {
    const period = PERIOD[cadence];
    switch (times) {
        case 1:
            return `Every ${period}`;
        case 2:
            return `Twice a ${period}`;
        default:
            return `${times} times a ${period}`;
    }
}

/** The streak: "5 days in a row", "1 week in a row". */
export function streakLabel({ frequency, streak }: HabitProgress): string {
    return inARow(streak, frequency.cadence);
}

/** A badge: "7 days in a row", "First check-in", "100 times". */
export function badgeLabel({ kind, goal }: Badge, cadence: Cadence): string {
    switch (kind) {
        case "STREAK":
            return inARow(goal, cadence);
        case "CHECK_INS":
            return goal === 1 ? "First check-in" : `${goal.toLocaleString("en-US")} times`;
    }
}

function inARow(count: number, cadence: Cadence): string {
    const period = PERIOD[cadence];
    return `${count} ${count === 1 ? period : `${period}s`} in a row`;
}

/** Said when a check-in completes the current period: "Drink water: done today!". */
export function completedLabel({ name, frequency }: HabitProgress): string {
    return `${name}: done ${CURRENT_PERIOD[frequency.cadence]}!`;
}

/** Progress over the current period: "2 of 3 today", "1 of 1 this week". */
export function progressLabel({ frequency, progress }: HabitProgress): string {
    return `${progress.done} of ${progress.target} ${CURRENT_PERIOD[frequency.cadence]}`;
}
