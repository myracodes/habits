import { isDueOn } from "./frequency";
import { Frequency, HabitProgress, MonthRange } from "./habit";
import { lastCheckInOn } from "./habit-progress";
import { monthOf, periodContaining, yearOf } from "./period";

// The months of a yearly habit, e.g. the dentist between February and April. They only choose when
// Today shows it: the server keeps them, and nothing that is counted (progress, streaks, points,
// dashboards) depends on them. Done in any other month, the habit counts for its year all the same.

/** The months of a habit that has none of its own. */
export const WHOLE_YEAR: MonthRange = { first: 1, last: 12 };

/** The months of the habit: the whole year when the phone saved it before the months existed. */
export function monthsOf({ months }: Frequency): MonthRange {
    return months ?? WHOLE_YEAR;
}

/** Whether the habit is for the whole year: it has no months of its own. */
export function isForWholeYear(frequency: Frequency): boolean {
    const { first, last } = monthsOf(frequency);
    return first === WHOLE_YEAR.first && last === WHOLE_YEAR.last;
}

/**
 * Whether Today shows the habit on that day. A habit with months of its own shows from the first one
 * until it is done, even late; then from the next day it is out of the way, until the next year. It
 * also shows on each day it was checked in, to undo it.
 */
export function isShownOn(habit: HabitProgress, day: string): boolean {
    const { frequency, progress } = habit;
    if (!isDueOn(frequency, day)) {
        return false;
    }
    if (isForWholeYear(frequency) || lastCheckInOn(habit, day) !== undefined) {
        return true;
    }
    // As it was on that day: a day before the one it was done on still shows it.
    const doneBefore = progress.checkIns.filter(({ date }) => date < day).length;
    return monthOf(day) >= monthsOf(frequency).first && doneBefore < progress.target;
}

/** Whether the habit should have been done by that day: its months are over, and its target not reached. */
export function isLateOn({ frequency, progress }: HabitProgress, day: string): boolean {
    return !progress.completed && monthOf(day) > monthsOf(frequency).last;
}

/** The last day to do a yearly habit in time, in the year of the day: "2026-04-30" for April. */
export function lastDayOfMonths(frequency: Frequency, day: string): string {
    const lastMonth = String(monthsOf(frequency).last).padStart(2, "0");
    return periodContaining("MONTHLY", `${yearOf(day)}-${lastMonth}-01`).end;
}
