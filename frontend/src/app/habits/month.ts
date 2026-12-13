import { Cadence, HabitHistory, History } from "./habit";
import { contains, daysIn, Period, periodsOverlapping } from "./period";

/**
 * A day of the calendar, for the daily habits together.
 * - future: still to come.
 * - untracked: no daily habit followed yet that day: before their first check-in.
 * - followed: `completed` of the `followed` daily habits reached their target.
 */
export interface CalendarDay {
    readonly date: string;
    readonly state: "future" | "untracked" | "followed";
    readonly completed: number;
    readonly followed: number;
}

/** How much of a followed day was done: no daily habit, less than half, half or more, all. */
export type CompletionLevel = "none" | "some" | "most" | "all";

/** On how many of the followed days every daily habit was completed. */
export interface CalendarSummary {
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

/**
 * Each day of the range, as of `today`, for the daily habits together.
 * Weekly and monthly habits are left out: one day does not tell whether their period succeeds.
 */
export function calendarDays(history: History, range: Period, today: string): CalendarDay[] {
    const dailyHabits = history.habits.filter(({ frequency }) => frequency.cadence === "DAILY");
    return daysIn(range).map((date): CalendarDay => {
        const periods = dailyHabits.flatMap(({ periods }) =>
            periods.filter((period) => contains(period, date)),
        );
        const completed = periods.filter((period) => period.completed).length;
        const state = date > today ? "future" : periods.length === 0 ? "untracked" : "followed";
        return { date, state, completed, followed: periods.length };
    });
}

/** The level of a followed day. */
export function completionLevel({ completed, followed }: CalendarDay): CompletionLevel {
    if (completed === followed) {
        return "all";
    }
    if (completed === 0) {
        return "none";
    }
    return completed * 2 >= followed ? "most" : "some";
}

/** Undefined when no day was followed. */
export function calendarSummary(days: readonly CalendarDay[]): CalendarSummary | undefined {
    const followed = days.filter(({ state }) => state === "followed");
    if (followed.length === 0) {
        return undefined;
    }
    const done = followed.filter((day) => completionLevel(day) === "all").length;
    return { done, followed: followed.length };
}

/** Each weekly or monthly habit of the history over the range, as of `today`. */
export function periodRows(history: History, range: Period, today: string): PeriodRow[] {
    return history.habits
        .filter(({ frequency }) => frequency.cadence !== "DAILY")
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
