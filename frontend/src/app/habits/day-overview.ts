import { experienceOf } from "./experience";
import { Category, DayOverview, Habit, HabitProgress } from "./habit";
import { duePeriodBefore, isDueOn } from "./frequency";
import { EarnedBefore, earnedBefore, progressOf } from "./habit-progress";
import { periodContaining } from "./period";

// Changes to a day's overview made on the phone, with the backend's rules (GetDayOverviewUseCase).
// Each function returns a new overview: the one it is given never changes.

/** The overview of these habits and categories, with the experience their points add up to. */
export function dayOverview(
    date: string,
    habits: readonly HabitProgress[],
    categories: readonly Category[] = [],
): DayOverview {
    const points = habits.reduce((sum, habit) => sum + habit.points, 0);
    return { date, habits, experience: experienceOf(points), categories };
}

/** The user's categories, in their order: none in what the phone saved before they existed. */
export function categoriesOf(overview: DayOverview): readonly Category[] {
    return overview.categories ?? [];
}

/**
 * The overview of another day, from what is known on the phone. Each habit keeps the check-ins
 * that are still in its period: on Sunday, the week's check-ins still count; on Monday, none.
 */
export function moveToDay(overview: DayOverview, day: string): DayOverview {
    if (overview.date === day) {
        return overview;
    }
    return dayOverview(
        day,
        overview.habits.map((habit) =>
            progressOf(habit, day, habit.progress.checkIns, earnedBeforePeriodOf(habit, day)),
        ),
        categoriesOf(overview),
    );
}

/**
 * What the habit achieved before the period that contains the day. In another period, everything the
 * habit's period brought is in the past, and its streak goes on in the next period if that period was
 * completed. Further away, the phone does not know the periods in between: the streak starts again
 * from zero until the server answers.
 *
 * Days the habit is not due are skipped: on such a day, the streak tells up to the due day before,
 * and goes on until the next due day.
 */
function earnedBeforePeriodOf(habit: HabitProgress, day: string): EarnedBefore {
    const { frequency } = habit;
    const { periodStart, periodEnd, completed } = habit.progress;
    const period = periodContaining(frequency.cadence, day);
    if (period.start === periodStart) {
        return earnedBefore(habit);
    }
    const known = { start: periodStart, end: periodEnd };
    const knownIsDue = isDueOn(frequency, periodStart);
    // The last period the streak has judged, and the streak once it was over.
    const lastJudged = knownIsDue ? known : duePeriodBefore(frequency, known);
    const streakAfterIt = knownIsDue && !completed ? 0 : habit.streak;
    const followsIt = duePeriodBefore(frequency, period).start === lastJudged.start;
    return {
        streak: followsIt ? streakAfterIt : 0,
        bestStreak: habit.bestStreak,
        totalCheckIns: habit.totalCheckIns,
        points: habit.points,
    };
}

/** The overview with this habit added, or updated if it is already there. */
export function withHabit(overview: DayOverview, habit: Habit): DayOverview {
    const existing = overview.habits.find(({ id }) => id === habit.id);
    // A new frequency can change the period: only the known check-ins of the new period count.
    // The server judges past periods again with the new frequency; until it answers, what they earned stays.
    const updated = progressOf(
        // Saving does not change the archive, on the server either.
        { ...habit, archivedOn: habit.archivedOn ?? existing?.archivedOn ?? null },
        overview.date,
        existing?.progress.checkIns ?? [],
        existing === undefined ? undefined : earnedBefore(existing),
    );
    const others = overview.habits.filter(({ id }) => id !== habit.id);
    return dayOverview(overview.date, byName([...others, updated]), categoriesOf(overview));
}

/** Whether the habit is followed: not archived. */
export function isFollowed(habit: Habit): boolean {
    return (habit.archivedOn ?? null) === null;
}

/** The habit archived after that day; archived again, it keeps its first day (like Habit.archive). */
export function archived<T extends Habit>(habit: T, day: string): T {
    return isFollowed(habit) ? { ...habit, archivedOn: day } : habit;
}

/** The habit followed again. */
export function restored<T extends Habit>(habit: T): T {
    return { ...habit, archivedOn: null };
}

/** The overview without this habit: its points go with it, like its check-ins on the server. */
export function withoutHabit(overview: DayOverview, habitId: string): DayOverview {
    return dayOverview(
        overview.date,
        overview.habits.filter(({ id }) => id !== habitId),
        categoriesOf(overview),
    );
}

export function updateHabit(
    overview: DayOverview,
    habitId: string,
    update: (habit: HabitProgress) => HabitProgress,
): DayOverview {
    return dayOverview(
        overview.date,
        overview.habits.map((habit) => (habit.id === habitId ? update(habit) : habit)),
        categoriesOf(overview),
    );
}

/** The overview with this category added, or updated if it is already there. */
export function withCategory(overview: DayOverview, category: Category): DayOverview {
    const others = categoriesOf(overview).filter(({ id }) => id !== category.id);
    return dayOverview(overview.date, overview.habits, byPosition([...others, category]));
}

/** The overview without this category: its habits stay, in no category, as on the server. */
export function withoutCategory(overview: DayOverview, categoryId: string): DayOverview {
    return dayOverview(
        overview.date,
        overview.habits.map((habit) =>
            habit.categoryId === categoryId ? { ...habit, categoryId: null } : habit,
        ),
        categoriesOf(overview).filter(({ id }) => id !== categoryId),
    );
}

/** Sorted by name, ignoring case, like the server (Java's String.CASE_INSENSITIVE_ORDER). */
function byName(habits: HabitProgress[]): HabitProgress[] {
    return habits.sort(compareNames);
}

/** Sorted by position, then by name, like the server (Category.BY_POSITION). */
function byPosition(categories: Category[]): Category[] {
    return categories.sort((a, b) => a.position - b.position || compareNames(a, b));
}

function compareNames(a: { readonly name: string }, b: { readonly name: string }): number {
    const [first, second] = [a.name.toLowerCase(), b.name.toLowerCase()];
    return first < second ? -1 : first > second ? 1 : 0;
}
