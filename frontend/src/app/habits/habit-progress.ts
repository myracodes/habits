import { earnedBadges } from "./badges";
import { pointsFor } from "./experience";
import { isDueOn } from "./frequency";
import { CheckIn, Habit, HabitProgress } from "./habit";
import { contains, periodContaining } from "./period";

// The same counting rules as the backend's Progress and Habit (streak, best streak, check-ins, points),
// applied on the phone to show a change before the server confirms it. The server stays the reference:
// its answers replace these.

/** What a habit achieved before its current period. */
export interface EarnedBefore {
    /** The streak that leads to the current period. */
    readonly streak: number;
    readonly bestStreak: number;
    readonly totalCheckIns: number;
    readonly points: number;
}

const NOTHING: EarnedBefore = { streak: 0, bestStreak: 0, totalCheckIns: 0, points: 0 };

/**
 * The habit's progress over the period that contains the day, from the check-ins known on the phone.
 * Check-ins of other habits, outside that period, or on a day the habit is not due, are ignored
 * (like Habit.progressOn).
 */
export function progressOf(
    habit: Habit,
    day: string,
    knownCheckIns: readonly CheckIn[],
    before: EarnedBefore = NOTHING,
): HabitProgress {
    const period = periodContaining(habit.frequency.cadence, day);
    const checkIns = knownCheckIns.filter(
        (checkIn) =>
            checkIn.habitId === habit.id &&
            contains(period, checkIn.date) &&
            isDueOn(habit.frequency, checkIn.date),
    );
    return withCheckIns(
        {
            ...habit,
            ...before,
            badges: [],
            progress: {
                done: 0,
                target: habit.frequency.times,
                completed: false,
                periodStart: period.start,
                periodEnd: period.end,
                checkIns: [],
            },
        },
        oldestFirst(checkIns),
    );
}

/**
 * The habit with one more check-in, if that check-in falls in the current period, on a day the habit
 * is due: a check-in made before its days changed no longer counts, as on the server.
 */
export function withCheckIn(habit: HabitProgress, checkIn: CheckIn): HabitProgress {
    const { periodStart, periodEnd, checkIns } = habit.progress;
    const counts =
        contains({ start: periodStart, end: periodEnd }, checkIn.date) &&
        isDueOn(habit.frequency, checkIn.date);
    // Already there: applying the same change twice gives the same result (idempotent).
    if (!counts || checkIns.some(({ id }) => id === checkIn.id)) {
        return habit;
    }
    return withCheckIns(habit, oldestFirst([...checkIns, checkIn]));
}

/** The habit without that check-in. */
export function withoutCheckIn(habit: HabitProgress, checkInId: string): HabitProgress {
    const { checkIns } = habit.progress;
    if (!checkIns.some(({ id }) => id === checkInId)) {
        return habit;
    }
    return withCheckIns(
        habit,
        checkIns.filter(({ id }) => id !== checkInId),
    );
}

/** Whether one more check-in reaches the target of the current period: the moment to celebrate. */
export function completesPeriod({ progress }: HabitProgress): boolean {
    return !progress.completed && progress.done + 1 >= progress.target;
}

/**
 * The check-in that "undo" removes on that day: the most recent one of the day, never one of
 * another day of the period, e.g. Wednesday's when undoing a mistake on Monday.
 */
export function lastCheckInOn(habit: HabitProgress, day: string): CheckIn | undefined {
    return habit.progress.checkIns.filter(({ date }) => date === day).at(-1);
}

/**
 * Whether the habit is done on that day, as its check says. A daily habit's period is its day: done
 * once its target is reached. A weekly, monthly or yearly habit is done on the days it was checked
 * in, even before its period is complete.
 */
export function isDoneOn(habit: HabitProgress, day: string): boolean {
    if (habit.frequency.cadence === "DAILY") {
        return habit.progress.completed;
    }
    return lastCheckInOn(habit, day) !== undefined;
}

/** What the habit achieved before its current period. */
export function earnedBefore(habit: HabitProgress): EarnedBefore {
    const { streak, bestStreak, totalCheckIns, points, progress } = habit;
    return {
        streak: progress.completed ? streak - 1 : streak,
        // Maybe reached in the current period: the phone cannot tell, so an undo does not lower it
        // until the server answers.
        bestStreak,
        totalCheckIns: totalCheckIns - progress.done,
        points: points - pointsFor(progress.done, progress.target),
    };
}

function withCheckIns(habit: HabitProgress, checkIns: readonly CheckIn[]): HabitProgress {
    const { target } = habit.progress;
    const done = checkIns.length;
    const completed = done >= target;
    const before = earnedBefore(habit);
    // The current period adds to the streak once completed; until then, it does not break it.
    const streak = before.streak + (completed ? 1 : 0);
    const bestStreak = Math.max(before.bestStreak, streak);
    const totalCheckIns = before.totalCheckIns + done;
    return {
        ...habit,
        streak,
        bestStreak,
        totalCheckIns,
        points: before.points + pointsFor(done, target),
        badges: earnedBadges(habit.frequency.cadence, bestStreak, totalCheckIns),
        progress: { ...habit.progress, checkIns, done, completed },
    };
}

// sort() keeps the order of equal days: a new check-in comes after the others of its day.
function oldestFirst(checkIns: readonly CheckIn[]): CheckIn[] {
    return [...checkIns].sort((a, b) => a.date.localeCompare(b.date));
}
