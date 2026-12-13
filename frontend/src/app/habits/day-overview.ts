import { DayOverview, Habit, HabitProgress } from "./habit";
import { progressOf, streakBefore } from "./habit-progress";
import { periodBefore, periodContaining } from "./period";

// Changes to a day's overview made on the phone, with the backend's rules (GetDayOverviewUseCase).
// Each function returns a new overview: the one it is given never changes.

/**
 * The overview of another day, from what is known on the phone. Each habit keeps the check-ins
 * that are still in its period: on Sunday, the week's check-ins still count; on Monday, none.
 */
export function moveToDay(overview: DayOverview, day: string): DayOverview {
    if (overview.date === day) {
        return overview;
    }
    return {
        date: day,
        habits: overview.habits.map((habit) =>
            progressOf(habit, day, habit.progress.checkIns, streakBeforePeriodOf(habit, day)),
        ),
    };
}

/**
 * The streak before the period that contains the day. In the next period, it goes on if the habit's
 * period was completed. Further away, the phone does not know the periods in between: it starts
 * again from zero until the server answers.
 */
function streakBeforePeriodOf(habit: HabitProgress, day: string): number {
    const { cadence } = habit.frequency;
    const { periodStart, completed } = habit.progress;
    const period = periodContaining(cadence, day);
    if (period.start === periodStart) {
        return streakBefore(habit);
    }
    if (periodBefore(cadence, period).start === periodStart) {
        return completed ? habit.streak : 0;
    }
    return 0;
}

/** The overview with this habit added, or updated if it is already there. */
export function withHabit(overview: DayOverview, habit: Habit): DayOverview {
    const existing = overview.habits.find(({ id }) => id === habit.id);
    // A new frequency can change the period: only the known check-ins of the new period count.
    // The server judges past periods again with the new frequency; until it answers, their streak stays.
    const updated = progressOf(
        habit,
        overview.date,
        existing?.progress.checkIns ?? [],
        existing === undefined ? 0 : streakBefore(existing),
    );
    const others = overview.habits.filter(({ id }) => id !== habit.id);
    return { ...overview, habits: byName([...others, updated]) };
}

export function withoutHabit(overview: DayOverview, habitId: string): DayOverview {
    return { ...overview, habits: overview.habits.filter(({ id }) => id !== habitId) };
}

export function updateHabit(
    overview: DayOverview,
    habitId: string,
    update: (habit: HabitProgress) => HabitProgress,
): DayOverview {
    return {
        ...overview,
        habits: overview.habits.map((habit) => (habit.id === habitId ? update(habit) : habit)),
    };
}

/** Sorted by name, ignoring case, like the server (Java's String.CASE_INSENSITIVE_ORDER). */
function byName(habits: HabitProgress[]): HabitProgress[] {
    return habits.sort((a, b) => {
        const [first, second] = [a.name.toLowerCase(), b.name.toLowerCase()];
        return first < second ? -1 : first > second ? 1 : 0;
    });
}
