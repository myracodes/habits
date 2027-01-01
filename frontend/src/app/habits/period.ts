import { Cadence } from "./habit";

/** A range of days, both included, as ISO days. */
export interface Period {
    readonly start: string;
    readonly end: string;
}

/**
 * The day, week (Monday to Sunday), month or year that contains the day.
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
        case "YEARLY":
            return wholeYear(yearOf(day));
    }
}

/** The period of the cadence that ends just before this one starts, like Cadence.periodBefore. */
export function periodBefore(cadence: Cadence, { start }: Period): Period {
    const dayBefore = addDays(new Date(`${start}T00:00:00Z`), -1);
    return periodContaining(cadence, isoDay(dayBefore));
}

/** The period of the cadence that starts just after this one ends, like Cadence.periodAfter. */
export function periodAfter(cadence: Cadence, { end }: Period): Period {
    const dayAfter = addDays(new Date(`${end}T00:00:00Z`), 1);
    return periodContaining(cadence, isoDay(dayAfter));
}

/** Every period of the cadence with at least one day in the range, in order, like Cadence.periodsOverlapping. */
export function periodsOverlapping(cadence: Cadence, range: Period): Period[] {
    const periods: Period[] = [];
    for (
        let period = periodContaining(cadence, range.start);
        period.start <= range.end;
        period = periodAfter(cadence, period)
    ) {
        periods.push(period);
    }
    return periods;
}

/** Whether the day is in the period. ISO days compare like text: "2026-12-07" < "2026-12-12". */
export function contains({ start, end }: Period, day: string): boolean {
    return day >= start && day <= end;
}

/** Whether the two periods have at least one day in common. */
export function overlaps(period: Period, other: Period): boolean {
    return period.start <= other.end && other.start <= period.end;
}

/** Every day of the period, in order: 7 for a week. */
export function daysIn({ start, end }: Period): string[] {
    const days: string[] = [];
    for (let day = start; day <= end; day = isoDay(addDays(new Date(`${day}T00:00:00Z`), 1))) {
        days.push(day);
    }
    return days;
}

/** The days left in the period from the day, the day included: 5 from a Wednesday to its Sunday. */
export function daysLeftIn({ end }: Period, day: string): number {
    return daysIn({ start: day, end }).length;
}

/** The day this many days after the day, or before it if negative: "2026-12-11" one day before the 12th. */
export function dayAfter(day: string, days: number): string {
    return isoDay(addDays(new Date(`${day}T00:00:00Z`), days));
}

/** How many days the day is after the other one, negative if before: -1 for the day before. */
export function daysSince(other: string, day: string): number {
    const DAY_MS = 24 * 60 * 60 * 1000;
    return Math.round(
        (new Date(`${day}T00:00:00Z`).getTime() - new Date(`${other}T00:00:00Z`).getTime()) /
            DAY_MS,
    );
}

/** The year of the day: 2026 for "2026-12-12". */
export function yearOf(day: string): number {
    return Number(day.slice(0, 4));
}

/** The month of the day, from 1 to 12: 12 for "2026-12-25". */
export function monthOf(day: string): number {
    return Number(day.slice(5, 7));
}

/** The whole calendar year: 1 January to 31 December. */
export function wholeYear(year: number): Period {
    return { start: `${year}-01-01`, end: `${year}-12-31` };
}

function addDays(date: Date, days: number): Date {
    return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function isoDay(date: Date): string {
    return date.toISOString().slice(0, 10);
}
