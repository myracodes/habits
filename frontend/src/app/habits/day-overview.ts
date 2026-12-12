import { DayOverview, Habit, HabitProgress } from "./habit";
import { progressOf } from "./habit-progress";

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
        habits: overview.habits.map((habit) => progressOf(habit, day, habit.progress.checkIns)),
    };
}

/** The overview with this habit added, or updated if it is already there. */
export function withHabit(overview: DayOverview, habit: Habit): DayOverview {
    const existing = overview.habits.find(({ id }) => id === habit.id);
    // A new frequency can change the period: only the known check-ins of the new period count.
    const updated = progressOf(habit, overview.date, existing?.progress.checkIns ?? []);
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
