import { isDueOn } from "./frequency";
import { Cadence, HabitHistory, History, Pause, PauseReason } from "./habit";
import { pauseShownOn } from "./pauses";
import { contains, daysIn, Period } from "./period";

/**
 * One day of a habit's week.
 * - off: a day the habit is not due: neither done nor missed, before today or after.
 * - future: still to come.
 * - untracked: before the period of the habit's first check-in: not followed yet, rather than missed.
 * - followed: a day to count, with its check-ins.
 */
export interface WeekDay {
    readonly date: string;
    readonly state: "off" | "future" | "untracked" | "followed";
    readonly done: number;
    /** What the day needs to be completed: the target of a daily habit, any check-in otherwise. */
    readonly target: number;
    /** Why the day is paused, if it is. None when the habit is not due, or not followed yet. */
    readonly pause?: PauseReason;
}

/** How the week went, e.g. 4 of 6 days completed, or 1 of 2 check-ins for a weekly habit. */
export interface WeekSummary {
    readonly done: number;
    readonly target: number;
    readonly completed: boolean;
}

/** A habit over a week, from Monday to Sunday. */
export interface WeekRow {
    readonly id: string;
    readonly name: string;
    readonly cadence: Cadence;
    readonly days: readonly WeekDay[];
    /** None when the period goes beyond the week (a month, a year), or before the habit was followed. */
    readonly summary: WeekSummary | undefined;
}

/** Each habit of the history over the week, as of `today`: later days are still to come. */
export function weekRows(
    history: History,
    week: Period,
    today: string,
    pauses: readonly Pause[] = [],
): WeekRow[] {
    return history.habits.map((habit) => weekRow(habit, week, today, pauses));
}

function weekRow(
    habit: HabitHistory,
    week: Period,
    today: string,
    pauses: readonly Pause[],
): WeekRow {
    const { cadence } = habit.frequency;
    const days = daysIn(week).map((date): WeekDay => {
        const done = habit.days.find((day) => day.date === date)?.done ?? 0;
        const target = cadence === "DAILY" ? habit.frequency.times : 1;
        const state = stateOf(habit, date, today);
        const pause =
            state === "off" || state === "untracked"
                ? undefined
                : pauseShownOn(pauses, { start: date, end: date }, today);
        return { date, state, done, target, pause };
    });
    return { id: habit.id, name: habit.name, cadence, days, summary: summaryOf(habit, days, week) };
}

function stateOf(habit: HabitHistory, date: string, today: string): WeekDay["state"] {
    if (!isDueOn(habit.frequency, date)) {
        return "off";
    }
    if (date > today) {
        return "future";
    }
    return habit.periods.some((period) => contains(period, date)) ? "followed" : "untracked";
}

function summaryOf(
    habit: HabitHistory,
    days: readonly WeekDay[],
    week: Period,
): WeekSummary | undefined {
    switch (habit.frequency.cadence) {
        case "DAILY": {
            const isDone = (day: WeekDay) => day.done >= day.target;
            // A day missed during a pause is skipped, like in the streak.
            const counted = days.filter(
                (day) => day.state === "followed" && (day.pause === undefined || isDone(day)),
            );
            if (counted.length === 0) {
                return undefined;
            }
            const done = counted.filter(isDone).length;
            return { done, target: counted.length, completed: done === counted.length };
        }
        case "WEEKLY": {
            const period = habit.periods.find(({ start }) => start === week.start);
            return (
                period && { done: period.done, target: period.target, completed: period.completed }
            );
        }
        case "MONTHLY":
        case "YEARLY":
            return undefined;
    }
}
