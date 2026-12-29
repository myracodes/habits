import { Component, computed, inject } from "@angular/core";
import { RouterLink, RouterLinkActive } from "@angular/router";
import { HabitStore } from "../habits/habit-store";

/**
 * The round buttons at the top of every page: the level and badges, a new habit, the settings.
 * The button of the page shown is marked. A page can add buttons of its own, given as content:
 * they come between the level and the new habit, e.g. Today's edit button.
 */
@Component({
    selector: "app-page-actions",
    imports: [RouterLink, RouterLinkActive],
    templateUrl: "./page-actions.html",
    styleUrl: "./page-actions.scss",
})
export class PageActions {
    private readonly store = inject(HabitStore);

    /** The level is a small bonus, not the point: shown once there is a habit to earn it with. */
    protected readonly hasHabits = computed(() => (this.store.overview()?.habits.length ?? 0) > 0);
}
