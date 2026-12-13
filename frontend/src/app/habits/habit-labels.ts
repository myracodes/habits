import { Cadence, Frequency, HabitProgress } from "./habit";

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
    const period = PERIOD[frequency.cadence];
    return `${streak} ${streak === 1 ? period : `${period}s`} in a row`;
}

/** Progress over the current period: "2 of 3 today", "1 of 1 this week". */
export function progressLabel({ frequency, progress }: HabitProgress): string {
    return `${progress.done} of ${progress.target} ${CURRENT_PERIOD[frequency.cadence]}`;
}
