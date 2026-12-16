import { experienceOf } from "./experience";
import { DayOverview, Habit, HabitProgress } from "./habit";
import { duePeriodBefore, isDueOn } from "./frequency";
import { EarnedBefore, earnedBefore, progressOf } from "./habit-progress";
import { periodContaining } from "./period";

// Changes to a day's overview made on the phone, with the backend's rules (GetDayOverviewUseCase).
// Each function returns a new overview: the one it is given never changes.

/** The overview of these habits, with the experience their points add up to. */
export function dayOverview(date: string, habits: readonly HabitProgress[]): DayOverview {
    const points = habits.reduce((sum, habit) => sum + habit.points, 0);
    return { date, habits, experience: experienceOf(points) };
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
        habit,
        overview.date,
        existing?.progress.checkIns ?? [],
        existing === undefined ? undefined : earnedBefore(existing),
    );
    const others = overview.habits.filter(({ id }) => id !== habit.id);
    return dayOverview(overview.date, byName([...others, updated]));
}

/** The overview without this habit: its points go with it, like its check-ins on the server. */
export function withoutHabit(overview: DayOverview, habitId: string): DayOverview {
    return dayOverview(
        overview.date,
        overview.habits.filter(({ id }) => id !== habitId),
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
    );
}

/** Sorted by name, ignoring case, like the server (Java's String.CASE_INSENSITIVE_ORDER). */
function byName(habits: HabitProgress[]): HabitProgress[] {
    return habits.sort((a, b) => {
        const [first, second] = [a.name.toLowerCase(), b.name.toLowerCase()];
        return first < second ? -1 : first > second ? 1 : 0;
    });
}
