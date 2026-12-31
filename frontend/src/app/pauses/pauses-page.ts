import { Component, computed, inject, OnInit } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Pause } from "../habits/habit";
import { PAUSE_REASONS } from "../habits/habit-labels";
import { HabitStore } from "../habits/habit-store";
import { contains } from "../habits/period";
import { formatDayRange } from "../shared/locale";
import { PauseIcon } from "../shared/pause-icon";

/** The user's pauses, holidays and sick days, the most recent first: to open one, or add one. */
@Component({
    selector: "app-pauses-page",
    imports: [PauseIcon, RouterLink],
    templateUrl: "./pauses-page.html",
    styleUrl: "./pauses-page.scss",
})
export class PausesPage implements OnInit {
    protected readonly store = inject(HabitStore);

    /** Each pause with its reason and its days in words, e.g. "Vacances", "24 – 31 décembre". */
    protected readonly rows = computed(() =>
        [...this.store.pauses()].reverse().map((pause) => ({
            pause,
            reason: PAUSE_REASONS[pause.reason],
            days: formatDayRange(pause, this.store.day()),
            state: this.stateOf(pause),
        })),
    );

    /** "loading" and "failed": the pauses are not known on the phone yet. */
    protected readonly view = computed(() => {
        if (this.store.overview() !== undefined) {
            return "list";
        }
        return this.store.refreshState() === "failed" ? "failed" : "loading";
    });

    ngOnInit(): void {
        // Opened from its address: the pauses may not be known on the phone yet.
        if (this.store.overview() === undefined) {
            void this.store.refresh();
        }
    }

    /** Nothing to say of a pause that is over. */
    private stateOf(pause: Pause): string | undefined {
        const today = this.store.day();
        if (pause.start > today) {
            return "À venir";
        }
        return contains(pause, today) ? "En cours" : undefined;
    }
}
