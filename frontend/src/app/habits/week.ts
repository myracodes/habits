import { isDueOn } from "./frequency";
import { Cadence, HabitHistory, History } from "./habit";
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
    /** None for a monthly habit, whose months go beyond the week, or before the habit was followed. */
    readonly summary: WeekSummary | undefined;
}

/** Each habit of the history over the week, as of `today`: later days are still to come. */
export function weekRows(history: History, week: Period, today: string): WeekRow[] {
    return history.habits.map((habit) => weekRow(habit, week, today));
}

function weekRow(habit: HabitHistory, week: Period, today: string): WeekRow {
    const { cadence } = habit.frequency;
    const days = daysIn(week).map((date): WeekDay => {
        const done = habit.days.find((day) => day.date === date)?.done ?? 0;
        const target = cadence === "DAILY" ? habit.frequency.times : 1;
        return { date, state: stateOf(habit, date, today), done, target };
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
            const followed = days.filter(({ state }) => state === "followed");
            if (followed.length === 0) {
                return undefined;
            }
            const done = followed.filter((day) => day.done >= day.target).length;
            return { done, target: followed.length, completed: done === followed.length };
        }
        case "WEEKLY": {
            const period = habit.periods.find(({ start }) => start === week.start);
            return (
                period && { done: period.done, target: period.target, completed: period.completed }
            );
        }
        case "MONTHLY":
            return undefined;
    }
}
