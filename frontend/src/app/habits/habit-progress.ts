import { pointsFor } from "./experience";
import { CheckIn, Habit, HabitProgress } from "./habit";
import { contains, periodContaining } from "./period";

// The same counting rules as the backend's Progress, Habit.streak and Habit.points, applied on the phone
// to show a change before the server confirms it. The server stays the reference: its answers replace these.

/** What a habit earned before its current period: the streak that leads to it, and points. */
export interface EarnedBefore {
    readonly streak: number;
    readonly points: number;
}

const NOTHING: EarnedBefore = { streak: 0, points: 0 };

/**
 * The habit's progress over the period that contains the day, from the check-ins known on the phone.
 * Check-ins of other habits, or outside that period, are ignored (like Habit.progressOn).
 */
export function progressOf(
    habit: Habit,
    day: string,
    knownCheckIns: readonly CheckIn[],
    before: EarnedBefore = NOTHING,
): HabitProgress {
    const period = periodContaining(habit.frequency.cadence, day);
    const checkIns = knownCheckIns.filter(
        (checkIn) => checkIn.habitId === habit.id && contains(period, checkIn.date),
    );
    return withCheckIns(
        {
            ...habit,
            streak: before.streak,
            points: before.points,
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

/** The habit with one more check-in, if that check-in falls in the current period. */
export function withCheckIn(habit: HabitProgress, checkIn: CheckIn): HabitProgress {
    const { periodStart, periodEnd, checkIns } = habit.progress;
    const inPeriod = contains({ start: periodStart, end: periodEnd }, checkIn.date);
    // Already there: applying the same change twice gives the same result (idempotent).
    if (!inPeriod || checkIns.some(({ id }) => id === checkIn.id)) {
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

/** The check-in that "undo" removes: the most recent one of the period. */
export function lastCheckIn(habit: HabitProgress): CheckIn | undefined {
    return habit.progress.checkIns.at(-1);
}

/** What the habit earned before its current period: its streak and points, without that period. */
export function earnedBefore({ streak, points, progress }: HabitProgress): EarnedBefore {
    return {
        streak: progress.completed ? streak - 1 : streak,
        points: points - pointsFor(progress.done, progress.target),
    };
}

function withCheckIns(habit: HabitProgress, checkIns: readonly CheckIn[]): HabitProgress {
    const { target } = habit.progress;
    const done = checkIns.length;
    const completed = done >= target;
    const before = earnedBefore(habit);
    return {
        ...habit,
        // The current period adds to the streak once completed; until then, it does not break it.
        streak: before.streak + (completed ? 1 : 0),
        points: before.points + pointsFor(done, target),
        progress: { ...habit.progress, checkIns, done, completed },
    };
}

// sort() keeps the order of equal days: a new check-in comes after the others of its day.
function oldestFirst(checkIns: readonly CheckIn[]): CheckIn[] {
    return [...checkIns].sort((a, b) => a.date.localeCompare(b.date));
}
