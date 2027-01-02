import { Component, computed, inject, OnInit } from "@angular/core";
import { RouterLink } from "@angular/router";
import { groupedByCategory } from "../habits/categories";
import { isFollowed } from "../habits/day-overview";
import { frequencyLabel, spokenFrequencyLabel } from "../habits/habit-labels";
import { HabitStore } from "../habits/habit-store";

/**
 * Every habit followed, whatever the day, to change any of them: Today only shows those to do on a
 * day. The archived ones are in the settings.
 */
@Component({
    selector: "app-my-habits-page",
    imports: [RouterLink],
    templateUrl: "./my-habits-page.html",
    styleUrl: "./my-habits-page.scss",
})
export class MyHabitsPage implements OnInit {
    protected readonly store = inject(HabitStore);

    /** The habits by category, each with what it asks for, e.g. "3 fois par jour". */
    protected readonly groups = computed(() => {
        const habits = (this.store.overview()?.habits ?? []).filter(isFollowed);
        return groupedByCategory(habits, this.store.categories()).map((group) => ({
            category: group.category,
            rows: group.habits.map(({ id, name, frequency }) => ({
                id,
                name,
                frequency: frequencyLabel(frequency),
                spokenFrequency: spokenFrequencyLabel(frequency),
            })),
        }));
    });
    /** Without any category, a single list needs no title. */
    protected readonly titled = computed(() =>
        this.groups().some(({ category }) => category !== undefined),
    );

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
}
