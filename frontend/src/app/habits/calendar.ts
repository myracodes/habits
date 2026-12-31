import { isDueOn } from "./frequency";
import { Cadence, HabitHistory, History, Pause, PauseReason } from "./habit";
import { pauseShownOn } from "./pauses";
import { contains, daysIn, Period, periodsOverlapping } from "./period";

// The rules of the month and year dashboards: a calendar of the daily habits together, and the
// weekly and monthly habits apart, period by period.
//
// During a pause, what is done counts as usual, and what is missed is skipped: it looks done, with
// the icon of the pause, and is left out of the counts.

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
    /** Why the day is paused, if it is. None on an untracked day: there was nothing to miss yet. */
    readonly pause?: PauseReason;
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
 * - paused: followed, but every day was missed during a pause: nothing to count.
 */
export interface CalendarMonth extends Period {
    readonly state: "future" | "untracked" | "followed" | "paused";
    readonly days: readonly CalendarDay[];
    readonly done: number;
    readonly followed: number;
    /** How many days of the month have the icon of a pause. */
    readonly paused: number;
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
    /** Why the period is paused, if it is, even for one day. None when untracked, like a day. */
    readonly pause?: PauseReason;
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
export function calendarDays(
    history: History,
    range: Period,
    today: string,
    pauses: readonly Pause[] = [],
): CalendarDay[] {
    const dailyHabits = history.habits.filter(isDaily);
    // The period of a daily habit is a single day: found by its date, a year is quick to compute.
    const periodsByDate = dailyHabits.map(
        ({ periods }) => new Map(periods.map((period) => [period.start, period])),
    );
    return daysIn(range).map((date): CalendarDay => {
        const periods = periodsByDate.flatMap((byDate) => byDate.get(date) ?? []);
        const completed = periods.filter((period) => period.completed).length;
        const state = calendarDayState(dailyHabits, date, today, periods.length);
        const pause =
            state === "untracked"
                ? undefined
                : pauseShownOn(pauses, { start: date, end: date }, today);
        return { date, state, completed, followed: periods.length, pause };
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

/** What colours a day: how much was done when followed, "all" once in a pause, else its state. */
export function levelOfDay(
    day: CalendarDay,
    today: string,
): CompletionLevel | CalendarDay["state"] {
    if (day.pause !== undefined && day.date <= today) {
        return "all";
    }
    return day.state === "followed" ? completionLevel(day.completed, day.followed) : day.state;
}

/** What colours a week or a month, like a day. */
export function levelOfPeriod(period: PeriodCell): CompletionLevel | PeriodCell["state"] {
    if (period.state !== "followed") {
        return period.state;
    }
    return period.pause === undefined ? completionLevel(period.done, period.target) : "all";
}

/** The reasons of the pauses these days have, each one once: what the legend explains. */
export function pauseReasonsOf(days: readonly CalendarDay[]): PauseReason[] {
    return [...new Set(days.flatMap(({ pause }) => pause ?? []))];
}

/** Undefined when no day was followed, apart from those missed during a pause. */
export function calendarSummary(days: readonly CalendarDay[]): CalendarSummary | undefined {
    const isAllDone = (day: CalendarDay) => completionLevel(day.completed, day.followed) === "all";
    const counted = days.filter(
        (day) => day.state === "followed" && (day.pause === undefined || isAllDone(day)),
    );
    if (counted.length === 0) {
        return undefined;
    }
    return { done: counted.filter(isAllDone).length, followed: counted.length };
}

/** Each month of the range, as of `today`, with its days, for the daily habits together. */
export function calendarMonths(
    history: History,
    range: Period,
    today: string,
    pauses: readonly Pause[] = [],
): CalendarMonth[] {
    const days = calendarDays(history, range, today, pauses);
    return periodsOverlapping("MONTHLY", range).map((month): CalendarMonth => {
        const daysOfMonth = days.filter(({ date }) => contains(month, date));
        const summary = calendarSummary(daysOfMonth);
        return {
            ...month,
            state: calendarMonthState(month, daysOfMonth, summary, today),
            days: daysOfMonth,
            done: summary?.done ?? 0,
            followed: summary?.followed ?? 0,
            paused: daysOfMonth.filter(({ pause }) => pause !== undefined).length,
        };
    });
}

function calendarMonthState(
    month: Period,
    days: readonly CalendarDay[],
    summary: CalendarSummary | undefined,
    today: string,
): CalendarMonth["state"] {
    if (month.start > today) {
        return "future";
    }
    if (summary !== undefined) {
        return "followed";
    }
    return days.some(({ state }) => state === "followed") ? "paused" : "untracked";
}

/** Each weekly or monthly habit of the history over the range, as of `today`. */
export function periodRows(
    history: History,
    range: Period,
    today: string,
    pauses: readonly Pause[] = [],
): PeriodRow[] {
    return history.habits
        .filter((habit) => !isDaily(habit))
        .map((habit) => periodRow(habit, range, today, pauses));
}

function periodRow(
    habit: HabitHistory,
    range: Period,
    today: string,
    pauses: readonly Pause[],
): PeriodRow {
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
            pause: state === "untracked" ? undefined : pauseShownOn(pauses, period, today),
        };
    });
    return { id: habit.id, name: habit.name, cadence, periods, summary: summaryOf(periods) };
}

function summaryOf(periods: readonly PeriodCell[]): PeriodRowSummary | undefined {
    const followed = periods.filter(({ state }) => state === "followed");
    // The range is a single period, e.g. a month for a monthly habit: its check-ins, paused or not.
    // Otherwise, e.g. the weeks of a month: how many periods were completed.
    if (periods.length === 1 && followed.length === 1) {
        const [{ done, target, completed }] = followed;
        return { done, target, completed };
    }
    const counted = followed.filter(({ completed, pause }) => completed || pause === undefined);
    if (counted.length === 0) {
        return undefined;
    }
    const done = counted.filter(({ completed }) => completed).length;
    return { done, target: counted.length, completed: done === counted.length };
}

function isDaily({ frequency }: HabitHistory): boolean {
    return frequency.cadence === "DAILY";
}
