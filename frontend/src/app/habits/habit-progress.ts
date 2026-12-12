import { CheckIn, HabitProgress } from "./habit";

// The same counting rules as the backend's Progress, applied on the phone to show a change
// before the server confirms it. The server stays the reference: its answers replace these.

/** The habit with one more check-in, if that check-in falls in the current period. */
export function withCheckIn(habit: HabitProgress, checkIn: CheckIn): HabitProgress {
    const { periodStart, periodEnd, checkIns } = habit.progress;
    // ISO days compare like text: "2026-12-07" < "2026-12-12".
    const inPeriod = checkIn.date >= periodStart && checkIn.date <= periodEnd;
    if (!inPeriod || checkIns.some(({ id }) => id === checkIn.id)) {
        return habit;
    }
    const oldestFirst = [...checkIns, checkIn].sort((a, b) => a.date.localeCompare(b.date));
    return withCheckIns(habit, oldestFirst);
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

function withCheckIns(habit: HabitProgress, checkIns: readonly CheckIn[]): HabitProgress {
    const done = checkIns.length;
    return {
        ...habit,
        progress: { ...habit.progress, checkIns, done, completed: done >= habit.progress.target },
    };
}
