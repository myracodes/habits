import { experienceOf } from "./experience";
import { Category, DayOverview, Habit, HabitProgress, Pause, Preferences } from "./habit";
import { duePeriodBefore, isDueOn } from "./frequency";
import { EarnedBefore, earnedBefore, progressOf } from "./habit-progress";
import { byStart, isPausedDuring } from "./pauses";
import { periodContaining } from "./period";

// Changes to a day's overview made on the phone, with the backend's rules (GetDayOverviewUseCase).
// Each function returns a new overview: the one it is given never changes.

/** Those of a user who has not chosen anything yet, as on the server (Preferences.DEFAULT). */
export const DEFAULT_PREFERENCES: Preferences = { badgesShown: true };

/** The overview of these parts, with the experience the points of the habits add up to. */
export function dayOverview(
    date: string,
    habits: readonly HabitProgress[],
    categories: readonly Category[] = [],
    pauses: readonly Pause[] = [],
    preferences = DEFAULT_PREFERENCES,
): DayOverview {
    const points = habits.reduce((sum, habit) => sum + habit.points, 0);
    return { date, habits, experience: experienceOf(points), categories, pauses, preferences };
}

/** The overview with these parts changed, and the others kept. */
function changed(
    overview: DayOverview,
    parts: Partial<Omit<DayOverview, "experience">>,
): DayOverview {
    const { date, habits, categories, pauses, preferences } = { ...overview, ...parts };
    return dayOverview(date, habits, categories, pauses, preferences);
}

/** The user's categories, in their order: none in what the phone saved before they existed. */
export function categoriesOf(overview: DayOverview): readonly Category[] {
    return overview.categories ?? [];
}

/** The user's pauses, the oldest first: none in what the phone saved before they existed. */
export function pausesOf(overview: DayOverview): readonly Pause[] {
    return overview.pauses ?? [];
}

/** The user's preferences: the default ones in what the phone saved before they existed. */
export function preferencesOf(overview: DayOverview): Preferences {
    return overview.preferences ?? DEFAULT_PREFERENCES;
}

/**
 * The overview of another day, from what is known on the phone. Each habit keeps the check-ins
 * that are still in its period: on Sunday, the week's check-ins still count; on Monday, none.
 */
export function moveToDay(overview: DayOverview, day: string): DayOverview {
    if (overview.date === day) {
        return overview;
    }
    const pauses = pausesOf(overview);
    return changed(overview, {
        date: day,
        habits: overview.habits.map((habit) =>
            progressOf(
                habit,
                day,
                habit.progress.checkIns,
                earnedBeforePeriodOf(habit, day, pauses),
            ),
        ),
    });
}

/**
 * What the habit achieved before the period that contains the day. In another period, everything the
 * habit's period brought is in the past, and its streak goes on in the next period if that period was
 * completed. Further away, the phone does not know the periods in between: the streak starts again
 * from zero until the server answers.
 *
 * Days the habit is not due are skipped: on such a day, the streak tells up to the due day before,
 * and goes on until the next due day. So are the periods missed during a pause, like Habit.streak.
 */
function earnedBeforePeriodOf(
    habit: HabitProgress,
    day: string,
    pauses: readonly Pause[],
): EarnedBefore {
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
    const missed = knownIsDue && !completed && !isPausedDuring(pauses, frequency.cadence, known);
    const streakAfterIt = missed ? 0 : habit.streak;
    let before = duePeriodBefore(frequency, period);
    while (before.start > lastJudged.start && isPausedDuring(pauses, frequency.cadence, before)) {
        before = duePeriodBefore(frequency, before);
    }
    const followsIt = before.start === lastJudged.start;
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
    return changed(overview, { habits: byName([...others, updated]) });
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
    return changed(overview, { habits: overview.habits.filter(({ id }) => id !== habitId) });
}

export function updateHabit(
    overview: DayOverview,
    habitId: string,
    update: (habit: HabitProgress) => HabitProgress,
): DayOverview {
    return changed(overview, {
        habits: overview.habits.map((habit) => (habit.id === habitId ? update(habit) : habit)),
    });
}

/** The overview with this category added, or updated if it is already there. */
export function withCategory(overview: DayOverview, category: Category): DayOverview {
    const others = categoriesOf(overview).filter(({ id }) => id !== category.id);
    return changed(overview, { categories: byPosition([...others, category]) });
}

/** The overview without this category: its habits stay, in no category, as on the server. */
export function withoutCategory(overview: DayOverview, categoryId: string): DayOverview {
    return changed(overview, {
        habits: overview.habits.map((habit) =>
            habit.categoryId === categoryId ? { ...habit, categoryId: null } : habit,
        ),
        categories: categoriesOf(overview).filter(({ id }) => id !== categoryId),
    });
}

/**
 * The overview with this pause added, or updated if it is already there. The streaks stay as they
 * are until the server answers: it knows the periods of the past, which the pause may repair.
 */
export function withPause(overview: DayOverview, pause: Pause): DayOverview {
    const others = pausesOf(overview).filter(({ id }) => id !== pause.id);
    return changed(overview, { pauses: byStart([...others, pause]) });
}

/** The overview without this pause; its streaks too wait for the server's answer. */
export function withoutPause(overview: DayOverview, pauseId: string): DayOverview {
    return changed(overview, { pauses: pausesOf(overview).filter(({ id }) => id !== pauseId) });
}

/** The overview with these preferences instead of the ones before. */
export function withPreferences(overview: DayOverview, preferences: Preferences): DayOverview {
    return changed(overview, { preferences });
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
