import { isDueOn } from "./frequency";
import { Cadence, HabitHistory, History } from "./habit";
import { contains, daysIn, Period, periodsOverlapping } from "./period";

// The rules of the month and year dashboards: a calendar of the daily habits together, and the
// weekly and monthly habits apart, period by period.

/**
 * A day of the calendar, for the daily habits together.
 * - off: no daily habit is due that day, before today or after.
 * - future: still to come.
 * - untracked: no daily habit followed yet that day: before their first check-in.
 * - followed: `completed` of the `followed` daily habits reached their target.
 */
export interface CalendarDay {
    readonly date: string;
    readonly state: "off" | "future" | "untracked" | "followed";
    readonly completed: number;
    readonly followed: number;
}

/** How much was done: nothing, less than half, half or more, all. */
export type CompletionLevel = "none" | "some" | "most" | "all";

/** On how many of the followed days every daily habit was completed. */
export interface CalendarSummary {
    readonly done: number;
    readonly followed: number;
}

/**
 * A month of the calendar, with its days.
 * - future: still to come.
 * - untracked: no daily habit followed yet that month.
 * - followed: every daily habit was completed on `done` of the `followed` days.
 */
export interface CalendarMonth extends Period {
    readonly state: "future" | "untracked" | "followed";
    readonly days: readonly CalendarDay[];
    readonly done: number;
    readonly followed: number;
}

/**
 * A period of a weekly or monthly habit: a week or a month.
 * Untracked: before the period of the habit's first check-in.
 */
export interface PeriodCell extends Period {
    readonly state: "future" | "untracked" | "followed";
    readonly done: number;
    readonly target: number;
    readonly completed: boolean;
}

/** How a weekly or monthly habit went: the weeks completed out of those followed, or the month's check-ins. */
export interface PeriodRowSummary {
    readonly done: number;
    readonly target: number;
    readonly completed: boolean;
}

/** A weekly or monthly habit over the range, one period after the other. */
export interface PeriodRow {
    readonly id: string;
    readonly name: string;
    readonly cadence: Cadence;
    readonly periods: readonly PeriodCell[];
    /** None before the habit was followed. */
    readonly summary: PeriodRowSummary | undefined;
}

/** Whether the history has a daily habit: without one, a calendar would only show empty days. */
export function hasDailyHabits(history: History): boolean {
    return history.habits.some(isDaily);
}

/**
 * Each day of the range, as of `today`, for the daily habits together.
 * Weekly and monthly habits are left out: one day does not tell whether their period succeeds.
 */
export function calendarDays(history: History, range: Period, today: string): CalendarDay[] {
    const dailyHabits = history.habits.filter(isDaily);
    // The period of a daily habit is a single day: found by its date, a year is quick to compute.
    const periodsByDate = dailyHabits.map(
        ({ periods }) => new Map(periods.map((period) => [period.start, period])),
    );
    return daysIn(range).map((date): CalendarDay => {
        const periods = periodsByDate.flatMap((byDate) => byDate.get(date) ?? []);
        const completed = periods.filter((period) => period.completed).length;
        const state = calendarDayState(dailyHabits, date, today, periods.length);
        return { date, state, completed, followed: periods.length };
    });
}

function calendarDayState(
    dailyHabits: readonly HabitHistory[],
    date: string,
    today: string,
    followed: number,
): CalendarDay["state"] {
    if (!dailyHabits.some(({ frequency }) => isDueOn(frequency, date))) {
        return "off";
    }
    if (date > today) {
        return "future";
    }
    return followed === 0 ? "untracked" : "followed";
}

/**
 * How much was done: of the daily habits followed on a day, or of the target of a period.
 * Beyond the target, a period is completed all the same.
 */
export function completionLevel(done: number, total: number): CompletionLevel {
    if (done >= total) {
        return "all";
    }
    if (done === 0) {
        return "none";
    }
    return done * 2 >= total ? "most" : "some";
}

/** Undefined when no day was followed. */
export function calendarSummary(days: readonly CalendarDay[]): CalendarSummary | undefined {
    const followed = days.filter(({ state }) => state === "followed");
    if (followed.length === 0) {
        return undefined;
    }
    const done = followed.filter(
        (day) => completionLevel(day.completed, day.followed) === "all",
    ).length;
    return { done, followed: followed.length };
}

/** Each month of the range, as of `today`, with its days, for the daily habits together. */
export function calendarMonths(history: History, range: Period, today: string): CalendarMonth[] {
    const days = calendarDays(history, range, today);
    return periodsOverlapping("MONTHLY", range).map((month): CalendarMonth => {
        const daysOfMonth = days.filter(({ date }) => contains(month, date));
        const summary = calendarSummary(daysOfMonth);
        const state =
            month.start > today ? "future" : summary === undefined ? "untracked" : "followed";
        return {
            ...month,
            state,
            days: daysOfMonth,
            done: summary?.done ?? 0,
            followed: summary?.followed ?? 0,
        };
    });
}

/** Each weekly or monthly habit of the history over the range, as of `today`. */
export function periodRows(history: History, range: Period, today: string): PeriodRow[] {
    return history.habits
        .filter((habit) => !isDaily(habit))
        .map((habit) => periodRow(habit, range, today));
}

function periodRow(habit: HabitHistory, range: Period, today: string): PeriodRow {
    const { cadence, times } = habit.frequency;
    const periods = periodsOverlapping(cadence, range).map((period): PeriodCell => {
        const summary = habit.periods.find(({ start }) => start === period.start);
        const state =
            period.start > today ? "future" : summary === undefined ? "untracked" : "followed";
        return {
            ...period,
            state,
            done: summary?.done ?? 0,
            target: times,
            completed: summary?.completed ?? false,
        };
    });
    return { id: habit.id, name: habit.name, cadence, periods, summary: summaryOf(periods) };
}

function summaryOf(periods: readonly PeriodCell[]): PeriodRowSummary | undefined {
    const followed = periods.filter(({ state }) => state === "followed");
    if (followed.length === 0) {
        return undefined;
    }
    // The range is a single period, e.g. a month for a monthly habit: its check-ins.
    // Otherwise, e.g. the weeks of a month: how many periods were completed.
    if (periods.length === 1) {
        const [{ done, target, completed }] = followed;
        return { done, target, completed };
    }
    const done = followed.filter(({ completed }) => completed).length;
    return { done, target: followed.length, completed: done === followed.length };
}

function isDaily({ frequency }: HabitHistory): boolean {
    return frequency.cadence === "DAILY";
}
