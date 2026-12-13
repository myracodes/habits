import { Cadence } from "./habit";

/** A range of days, both included, as ISO days. */
export interface Period {
    readonly start: string;
    readonly end: string;
}

/**
 * The day, week (Monday to Sunday) or month that contains the day.
 * The same rule as the backend's Cadence.periodContaining, to show progress before the server answers.
 */
export function periodContaining(cadence: Cadence, day: string): Period {
    // A calendar day has no time zone: computing in UTC avoids the clock changes of summer time.
    const date = new Date(`${day}T00:00:00Z`);
    switch (cadence) {
        case "DAILY":
            return { start: day, end: day };
        case "WEEKLY": {
            const daysSinceMonday = (date.getUTCDay() + 6) % 7; // getUTCDay(): 0 is Sunday
            const monday = addDays(date, -daysSinceMonday);
            return { start: isoDay(monday), end: isoDay(addDays(monday, 6)) };
        }
        case "MONTHLY": {
            const year = date.getUTCFullYear();
            const month = date.getUTCMonth();
            // Day 0 of the next month is the last day of this one.
            return {
                start: isoDay(new Date(Date.UTC(year, month, 1))),
                end: isoDay(new Date(Date.UTC(year, month + 1, 0))),
            };
        }
    }
}

/** The period of the cadence that ends just before this one starts, like Cadence.periodBefore. */
export function periodBefore(cadence: Cadence, { start }: Period): Period {
    const dayBefore = addDays(new Date(`${start}T00:00:00Z`), -1);
    return periodContaining(cadence, isoDay(dayBefore));
}

/** Whether the day is in the period. ISO days compare like text: "2026-12-07" < "2026-12-12". */
export function contains({ start, end }: Period, day: string): boolean {
    return day >= start && day <= end;
}

function addDays(date: Date, days: number): Date {
    return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function isoDay(date: Date): string {
    return date.toISOString().slice(0, 10);
}
