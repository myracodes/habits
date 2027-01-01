import { DayOfWeek, Frequency } from "./habit";
import { Period, periodBefore } from "./period";

// The same rules as the backend's Frequency: a daily habit may be due on some days of the week only.
// Check-ins on the other days do not count.

/** Monday to Sunday: the days of a weekly, monthly or yearly habit, and of a daily habit by default. */
export const EVERY_DAY: readonly DayOfWeek[] = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
];

/**
 * The days the habit is due, from Monday to Sunday: every day when the phone saved the habit before
 * the days existed.
 */
export function daysOf({ days }: Frequency): readonly DayOfWeek[] {
    const due = EVERY_DAY.filter((day) => days?.includes(day) ?? true);
    // Never empty: a habit due on no day would have no period, and the loops below no end.
    return due.length === 0 ? EVERY_DAY : due;
}

/** Whether every day is due: the habit has no days of its own. */
export function isDueEveryDay(frequency: Frequency): boolean {
    return daysOf(frequency).length === EVERY_DAY.length;
}

/** The day of the week of an ISO day: "SATURDAY" for "2026-12-12". */
export function dayOfWeek(day: string): DayOfWeek {
    // A calendar day has no time zone: in UTC, getUTCDay() gives its weekday, 0 for Sunday.
    const sinceMonday = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
    return EVERY_DAY[sinceMonday];
}

/** Whether the habit is due on that day, like Frequency.isDueOn. */
export function isDueOn(frequency: Frequency, day: string): boolean {
    return daysOf(frequency).includes(dayOfWeek(day));
}

/**
 * The period that ends before this one, like Frequency.periodBefore: for a daily habit, the day
 * before that it is due on.
 */
export function duePeriodBefore(frequency: Frequency, period: Period): Period {
    let before = periodBefore(frequency.cadence, period);
    while (!isDueOn(frequency, before.start)) {
        before = periodBefore(frequency.cadence, before);
    }
    return before;
}
