import { Component, computed, inject, OnInit, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { isFollowed } from "../habits/day-overview";
import { HabitProgress } from "../habits/habit";
import { deletionQuestion } from "../habits/habit-labels";
import { HabitStore } from "../habits/habit-store";
import { HistoryStore } from "../habits/history-store";
import { formatFrenchDate } from "../shared/locale";

/**
 * The archived habits, by name: no longer followed, kept with their history. One tap restores one;
 * deleting one, for good, asks first.
 */
@Component({
    selector: "app-archives-page",
    imports: [RouterLink],
    templateUrl: "./archives-page.html",
    styleUrl: "./archives-page.scss",
})
export class ArchivesPage implements OnInit {
    protected readonly store = inject(HabitStore);
    private readonly historyStore = inject(HistoryStore);

    /** Each archived habit with its day: "Archivée le 12 déc. 2026". */
    protected readonly rows = computed(() =>
        (this.store.overview()?.habits ?? [])
            .filter((habit) => !isFollowed(habit))
            .map((habit) => ({
                habit,
                archived: `Archivée le ${formatFrenchDate(habit.archivedOn!, "d MMM y")}`,
            })),
    );

    /** Said once a habit is restored or deleted, as its row goes away. */
    protected readonly outcome = signal<string | undefined>(undefined);

    /** "loading" and "failed": the habits are not known on the phone yet. */
    protected readonly view = computed(() => {
        if (this.store.overview() !== undefined) {
            return "list";
        }
        return this.store.refreshState() === "failed" ? "failed" : "loading";
    });

    ngOnInit(): void {
        // Opened from its address: the habits may not be known on the phone yet.
        if (this.store.overview() === undefined) {
            void this.store.refresh();
        }
    }

    protected restore(habit: HabitProgress): void {
        this.store.restoreHabit(habit.id);
        this.outcome.set(`«\u00a0${habit.name}\u00a0» est de nouveau suivie.`);
    }

    protected delete(habit: HabitProgress): void {
        if (!confirm(deletionQuestion(habit.name))) {
            return;
        }
        this.store.deleteHabit(habit.id);
        void this.historyStore.forgetHabit(habit.id);
        this.outcome.set(`«\u00a0${habit.name}\u00a0» est supprimée.`);
    }
}
