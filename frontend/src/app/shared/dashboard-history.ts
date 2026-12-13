import { computed, effect, inject, Signal, untracked } from "@angular/core";
import { History } from "../habits/habit";
import { HabitStore } from "../habits/habit-store";
import { HistoryStore } from "../habits/history-store";
import { Period } from "../habits/period";

/** What a dashboard knows of the range it shows. */
export interface DashboardHistory {
    /** What the habits did during the range. Undefined until the server's answer and the habits are known. */
    readonly value: Signal<History | undefined>;
    /** The server could not be reached: what is shown was saved on the phone. */
    readonly offline: Signal<boolean>;
    /** The server could not be reached, for the range or for the habits: what to say when there is nothing to show. */
    readonly failed: Signal<boolean>;
    /** Asks the server again for what is missing. */
    tryAgain(): void;
}

/**
 * The history of the range a dashboard shows. Each range shown is asked to the server; meanwhile,
 * its answer saved on the phone is shown, if any.
 *
 * Like inject(), it is called in a field of the page: its effect lives as long as the page.
 */
export function dashboardHistory(range: Signal<Period>): DashboardHistory {
    const habits = inject(HabitStore);
    const histories = inject(HistoryStore);

    const refreshHabitsIfUnknown = () => {
        if (habits.overview() === undefined) {
            void habits.refresh();
        }
    };

    effect(() => {
        const current = range();
        // Only the range is watched: what refresh reads must not ask the server again.
        untracked(() => void histories.refresh(current));
    });
    // Opened from its address: the habits may not be known on the phone yet.
    refreshHabitsIfUnknown();

    const value = computed(() => histories.historyDuring(range()));
    const state = computed(() => histories.stateOf(range()));
    return {
        value,
        offline: computed(() => value() !== undefined && state() === "failed"),
        failed: computed(() => state() === "failed" || habits.refreshState() === "failed"),
        tryAgain: () => {
            void histories.refresh(range());
            refreshHabitsIfUnknown();
        },
    };
}
