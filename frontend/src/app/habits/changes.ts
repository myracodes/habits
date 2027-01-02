import {
    archived,
    restored,
    updateHabit,
    withCategory,
    withHabit,
    withoutCategory,
    withoutHabit,
    withoutPause,
    withPause,
    withPreferences,
} from "./day-overview";
import { Category, CheckIn, DayOverview, Habit, Pause, Preferences } from "./habit";
import { withCheckIn, withoutCheckIn } from "./habit-progress";

/**
 * A change made on the phone, waiting to be sent to the server.
 * Plain data, not functions, so that it can be saved on the phone and sent after a restart.
 * The `type` field tells TypeScript which variant it is, like a sealed interface of records in Java.
 */
export type Change =
    | { readonly type: "checkIn"; readonly checkIn: CheckIn }
    | { readonly type: "undoCheckIn"; readonly checkIn: CheckIn }
    | { readonly type: "saveHabit"; readonly habit: Habit }
    | { readonly type: "deleteHabit"; readonly habitId: string }
    | { readonly type: "archiveHabit"; readonly habitId: string; readonly day: string }
    | { readonly type: "restoreHabit"; readonly habitId: string }
    | { readonly type: "saveCategory"; readonly category: Category }
    | { readonly type: "deleteCategory"; readonly categoryId: string }
    | { readonly type: "savePause"; readonly pause: Pause }
    | { readonly type: "deletePause"; readonly pauseId: string }
    | { readonly type: "savePreferences"; readonly preferences: Preferences };

/**
 * The overview as it will be once the server has the change.
 * Applying a change twice gives the same result as once: a change the server already has
 * can be applied again on top of its data without counting it twice.
 */
export function applyChange(overview: DayOverview, change: Change): DayOverview {
    switch (change.type) {
        case "checkIn":
            return updateHabit(overview, change.checkIn.habitId, (habit) =>
                withCheckIn(habit, change.checkIn),
            );
        case "undoCheckIn":
            return updateHabit(overview, change.checkIn.habitId, (habit) =>
                withoutCheckIn(habit, change.checkIn.id),
            );
        case "saveHabit":
            return withHabit(overview, change.habit);
        case "deleteHabit":
            return withoutHabit(overview, change.habitId);
        case "archiveHabit":
            return updateHabit(overview, change.habitId, (habit) => archived(habit, change.day));
        case "restoreHabit":
            return updateHabit(overview, change.habitId, restored);
        case "saveCategory":
            return withCategory(overview, change.category);
        case "deleteCategory":
            return withoutCategory(overview, change.categoryId);
        case "savePause":
            return withPause(overview, change.pause);
        case "deletePause":
            return withoutPause(overview, change.pauseId);
        case "savePreferences":
            return withPreferences(overview, change.preferences);
    }
}

/**
 * Whether the change may repair or break the streaks of the past: only the server, which knows every
 * check-in, can tell them.
 */
export function changesPastStreaks({ type }: Change): boolean {
    return type === "savePause" || type === "deletePause";
}
