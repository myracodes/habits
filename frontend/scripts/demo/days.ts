/**
 * Days as ISO strings (2026-12-22), as in the API. They are computed in UTC, where every day has
 * 24 hours: a change of time in the user's time zone never shifts a day.
 */
import type { Weekday } from "./scenario.ts";

export type Day = string;

const WEEKDAYS: readonly Weekday[] = [
    "SUNDAY",
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
];

export function addDays(day: Day, count: number): Day {
    const date = new Date(`${day}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + count);
    return date.toISOString().slice(0, 10);
}

export function isoWeekday(day: Day): Weekday {
    return WEEKDAYS[new Date(`${day}T00:00:00Z`).getUTCDay()]!;
}

/** The days from `first` to `last`, both included. */
export function daysFrom(first: Day, last: Day): Day[] {
    const days: Day[] = [];
    for (let day = first; day <= last; day = addDays(day, 1)) {
        days.push(day);
    }
    return days;
}

/** The day it is in Paris, the user's time zone, at that moment. */
export function dayInParis(now: Date): Day {
    // The Canadian English format writes the date as 2026-12-22.
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(now);
}
