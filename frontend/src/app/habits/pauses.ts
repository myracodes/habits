import { Cadence, Pause, PauseReason } from "./habit";
import { overlaps, Period } from "./period";

// The same rules as the backend's Pause and Habit.streak: what is missed during a pause is skipped.

/** A year, leap or not: the same limit as the backend (Pause.MAX_DAYS). */
export const MAX_PAUSE_DAYS = 366;

/**
 * Whether a pause protects the periods of this cadence it overlaps, like Cadence.isProtectedByPauses.
 * Not a year: nearly every year has a day of holiday, so no missed year would ever break a streak.
 */
export function isProtectedByPauses(cadence: Cadence): boolean {
    return cadence !== "YEARLY";
}

/**
 * Whether the period may be missed: the user was in a pause for at least one day of it, like
 * Habit.isPausedDuring.
 */
export function isPausedDuring(
    pauses: readonly Pause[],
    cadence: Cadence,
    period: Period,
): boolean {
    return isProtectedByPauses(cadence) && pauses.some((pause) => overlaps(pause, period));
}

/**
 * The pause of that day, if any. When pauses overlap, the one that started last: a sick day during a
 * holiday says more than the holiday.
 */
export function pauseOn(pauses: readonly Pause[], day: string): Pause | undefined {
    return pauseDuring(pauses, { start: day, end: day });
}

/**
 * Why the dashboards show a day, a week or a month as paused, as of `today`. A pause to come only
 * shows on the periods to come: until its first day, the current week or month goes on as usual.
 */
export function pauseShownOn(
    pauses: readonly Pause[],
    { start, end }: Period,
    today: string,
): PauseReason | undefined {
    const isCurrent = start <= today && today < end;
    return pauseDuring(pauses, { start, end: isCurrent ? today : end })?.reason;
}

function pauseDuring(pauses: readonly Pause[], period: Period): Pause | undefined {
    return byStart(pauses.filter((pause) => overlaps(pause, period))).at(-1);
}

/** The oldest first, like the server (Pause.BY_START). */
export function byStart(pauses: readonly Pause[]): Pause[] {
    return [...pauses].sort((first, second) => first.start.localeCompare(second.start));
}
