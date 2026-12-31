import { Pause } from "./habit";
import { contains, overlaps, Period } from "./period";

// The same rules as the backend's Pause and Habit.streak: what is missed during a pause is skipped.

/** A year, leap or not: the same limit as the backend (Pause.MAX_DAYS). */
export const MAX_PAUSE_DAYS = 366;

/** Whether the user was in a pause for at least one day of the period, like Habit.isPausedDuring. */
export function isPausedDuring(pauses: readonly Pause[], period: Period): boolean {
    return pauses.some((pause) => overlaps(pause, period));
}

/**
 * The pause of that day, if any. When pauses overlap, the one that started last: a sick day during a
 * holiday says more than the holiday.
 */
export function pauseOn(pauses: readonly Pause[], day: string): Pause | undefined {
    return byStart(pauses)
        .filter((pause) => contains(pause, day))
        .at(-1);
}

/** The oldest first, like the server (Pause.BY_START). */
export function byStart(pauses: readonly Pause[]): Pause[] {
    return [...pauses].sort((first, second) => first.start.localeCompare(second.start));
}
