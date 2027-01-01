// Test data shared by the tests. The app itself never imports this file.
import { earnedBadges } from "./badges";
import { pointsFor } from "./experience";
import {
    Cadence,
    CheckIn,
    DayOfWeek,
    Frequency,
    Habit,
    HabitHistory,
    HabitProgress,
    History,
    Pause,
    PauseReason,
    PeriodSummary,
} from "./habit";
import { EarnedBefore } from "./habit-progress";
import { Period } from "./period";

/** The day the tests' clock is set to: Saturday 12 December 2026. */
export const TEST_DAY = "2026-12-12";

/** The week of TEST_DAY: Monday 7 to Sunday 13 December 2026. */
export const TEST_WEEK: Period = { start: "2026-12-07", end: "2026-12-13" };

/** The month of TEST_DAY: December 2026. */
export const TEST_MONTH: Period = { start: "2026-12-01", end: "2026-12-31" };

/** The year of TEST_DAY: 2026. */
export const TEST_YEAR: Period = { start: "2026-01-01", end: "2026-12-31" };

/** A daily habit on TEST_DAY, with `done` check-ins that day, and nothing earned before. */
export function dailyHabit(name: string, done: number, target: number): HabitProgress {
    const id = crypto.randomUUID();
    const checkIns: CheckIn[] = Array.from({ length: done }, () => ({
        id: crypto.randomUUID(),
        habitId: id,
        date: TEST_DAY,
    }));
    return {
        id,
        name,
        frequency: { times: target, cadence: "DAILY" },
        progress: {
            done,
            target,
            completed: done >= target,
            periodStart: TEST_DAY,
            periodEnd: TEST_DAY,
            checkIns,
        },
        streak: done >= target ? 1 : 0,
        bestStreak: done >= target ? 1 : 0,
        totalCheckIns: done,
        points: pointsFor(done, target),
        badges: earnedBadges("DAILY", done >= target ? 1 : 0, done),
    };
}

/** A weekly habit in TEST_WEEK, checked in once on each of these days, and nothing earned before. */
export function weeklyHabit(name: string, target: number, ...dates: string[]): HabitProgress {
    return habitOver("WEEKLY", TEST_WEEK, name, target, dates);
}

/** A monthly habit in TEST_MONTH, checked in once on each of these days, and nothing earned before. */
export function monthlyHabit(name: string, target: number, ...dates: string[]): HabitProgress {
    return habitOver("MONTHLY", TEST_MONTH, name, target, dates);
}

/** A yearly habit in TEST_YEAR, checked in once on each of these days, and nothing earned before. */
export function yearlyHabit(name: string, target: number, ...dates: string[]): HabitProgress {
    return habitOver("YEARLY", TEST_YEAR, name, target, dates);
}

function habitOver(
    cadence: Cadence,
    period: Period,
    name: string,
    target: number,
    dates: string[],
): HabitProgress {
    const id = crypto.randomUUID();
    const done = dates.length;
    const completed = done >= target;
    return {
        id,
        name,
        frequency: { times: target, cadence },
        progress: {
            done,
            target,
            completed,
            periodStart: period.start,
            periodEnd: period.end,
            checkIns: dates.map((date) => ({ id: crypto.randomUUID(), habitId: id, date })),
        },
        streak: completed ? 1 : 0,
        bestStreak: completed ? 1 : 0,
        totalCheckIns: done,
        points: pointsFor(done, target),
        badges: earnedBadges(cadence, completed ? 1 : 0, done),
    };
}

/** The habit, due on these days only, e.g. dueOn(dailyHabit("Vitamins", 0, 1), "SUNDAY"). */
export function dueOn<T extends { readonly frequency: Frequency }>(
    habit: T,
    ...days: DayOfWeek[]
): T {
    return { ...habit, frequency: { ...habit.frequency, days } };
}

/** The yearly habit, to do in these months, e.g. inMonths(yearlyHabit("Dentist", 1), 2, 4). */
export function inMonths<T extends { readonly frequency: Frequency }>(
    habit: T,
    first: number,
    last: number,
): T {
    return { ...habit, frequency: { ...habit.frequency, months: { first, last } } };
}

/** A pause from one day to another, both included; a holiday unless told otherwise. */
export function pauseOver(start: string, end: string, reason: PauseReason = "HOLIDAY"): Pause {
    return { id: crypto.randomUUID(), reason, start, end };
}

/** A period of the history: `done` check-ins out of `target`. */
export function periodSummary(
    start: string,
    end: string,
    done: number,
    target: number,
): PeriodSummary {
    return { start, end, done, target, completed: done >= target };
}

/** The server's history of a habit: its check-ins on each day, and its periods. */
export function habitHistory(
    { id, name, frequency }: Habit,
    days: Record<string, number>,
    periods: PeriodSummary[],
): HabitHistory {
    const dayCounts = Object.entries(days).map(([date, done]) => ({ date, done }));
    return { id, name, frequency, days: dayCounts, periods };
}

/** The server's answer for TEST_WEEK. */
export function weekHistory(...habits: HabitHistory[]): History {
    return { from: TEST_WEEK.start, to: TEST_WEEK.end, habits };
}

/** The server's answer for TEST_MONTH. */
export function monthHistory(...habits: HabitHistory[]): History {
    return { from: TEST_MONTH.start, to: TEST_MONTH.end, habits };
}

/** The server's answer for TEST_YEAR. */
export function yearHistory(...habits: HabitHistory[]): History {
    return { from: TEST_YEAR.start, to: TEST_YEAR.end, habits };
}

/** What a habit achieved before its current period: nothing, except what is given. */
export function earned(achieved: Partial<EarnedBefore>): EarnedBefore {
    return { streak: 0, bestStreak: 0, totalCheckIns: 0, points: 0, ...achieved };
}

/** Lets pending promises run, e.g. a change waiting in the outbox before its request is sent. */
export function settle(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 0));
}
