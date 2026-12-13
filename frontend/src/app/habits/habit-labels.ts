import { Badge, Cadence, Frequency, HabitProgress } from "./habit";
import {
    CalendarDay,
    CalendarMonth,
    CalendarSummary,
    PeriodCell,
    PeriodRow,
    PeriodRowSummary,
} from "./calendar";
import { WeekDay, WeekSummary } from "./week";

// A Record over the Cadence type: adding a cadence without its label does not compile.
const PERIOD: Record<Cadence, string> = { DAILY: "day", WEEKLY: "week", MONTHLY: "month" };
const CURRENT_PERIOD: Record<Cadence, string> = {
    DAILY: "today",
    WEEKLY: "this week",
    MONTHLY: "this month",
};

/** How often a habit should be done: "Every day", "Twice a week", "3 times a day". */
export function frequencyLabel({ times, cadence }: Frequency): string {
    const period = PERIOD[cadence];
    switch (times) {
        case 1:
            return `Every ${period}`;
        case 2:
            return `Twice a ${period}`;
        default:
            return `${times} times a ${period}`;
    }
}

/** The streak: "5 days in a row", "1 week in a row". */
export function streakLabel({ frequency, streak }: HabitProgress): string {
    return inARow(streak, frequency.cadence);
}

/** A badge: "7 days in a row", "First check-in", "100 times". */
export function badgeLabel({ kind, goal }: Badge, cadence: Cadence): string {
    switch (kind) {
        case "STREAK":
            return inARow(goal, cadence);
        case "CHECK_INS":
            return goal === 1 ? "First check-in" : `${goal.toLocaleString("en-US")} times`;
    }
}

function inARow(count: number, cadence: Cadence): string {
    const period = PERIOD[cadence];
    return `${count} ${count === 1 ? period : `${period}s`} in a row`;
}

/** Said when a check-in completes the current period: "Drink water: done today!". */
export function completedLabel({ name, frequency }: HabitProgress): string {
    return `${name}: done ${CURRENT_PERIOD[frequency.cadence]}!`;
}

/** Progress over the current period: "2 of 3 today", "1 of 1 this week". */
export function progressLabel({ frequency, progress }: HabitProgress): string {
    return `${progress.done} of ${progress.target} ${CURRENT_PERIOD[frequency.cadence]}`;
}

/** What a day of the week dashboard shows, for screen readers: "2 of 3", "checked in twice"... */
export function weekDayLabel(cadence: Cadence, { state, done, target }: WeekDay): string {
    switch (state) {
        case "future":
            return "to come";
        case "untracked":
            return "not followed yet";
        case "followed":
            if (cadence === "DAILY") {
                return `${done} of ${target}`;
            }
            return done === 0 ? "no check-in" : `checked in ${timesLabel(done)}`;
    }
}

/** How the week went: "4 of 6 days" for a daily habit, "1 of 2 times" for a weekly one. */
export function weekSummaryLabel(cadence: Cadence, { done, target }: WeekSummary): string {
    return outOf(done, target, cadence === "DAILY" ? "day" : "time");
}

/** A day of the month dashboard, for screen readers: "2 of 3 daily habits done", "to come"... */
export function calendarDayLabel({ state, completed, followed }: CalendarDay): string {
    switch (state) {
        case "future":
            return "to come";
        case "untracked":
            return "no daily habit followed yet";
        case "followed":
            return `${outOf(completed, followed, "daily habit")} done`;
    }
}

/** How the daily habits went: "All daily habits done on 5 of 12 days". */
export function calendarSummaryLabel({ done, followed }: CalendarSummary): string {
    return `All daily habits done on ${outOf(done, followed, "day")}`;
}

/** A month of the year dashboard, for screen readers: "all daily habits done on 5 of 12 days"... */
export function calendarMonthLabel({ state, done, followed }: CalendarMonth): string {
    switch (state) {
        case "future":
            return "to come";
        case "untracked":
            return "no daily habit followed yet";
        case "followed":
            return `all daily habits done on ${outOf(done, followed, "day")}`;
    }
}

/** A week or a month of a habit, for screen readers: "1 of 2", "not followed yet"... */
export function periodCellLabel({ state, done, target }: PeriodCell): string {
    switch (state) {
        case "future":
            return "to come";
        case "untracked":
            return "not followed yet";
        case "followed":
            return `${done} of ${target}`;
    }
}

/** How a weekly or monthly habit went: "2 of 3 weeks", or "2 of 4 times" over its single month. */
export function periodRowSummaryLabel(
    { cadence, periods }: PeriodRow,
    { done, target }: PeriodRowSummary,
): string {
    return outOf(done, target, periods.length === 1 ? "time" : PERIOD[cadence]);
}

/** "2 of 3 days", "0 of 1 day": the unit follows the total. */
function outOf(done: number, total: number, unit: string): string {
    return `${done} of ${total} ${total === 1 ? unit : `${unit}s`}`;
}

function timesLabel(count: number): string {
    switch (count) {
        case 1:
            return "once";
        case 2:
            return "twice";
        default:
            return `${count} times`;
    }
}
