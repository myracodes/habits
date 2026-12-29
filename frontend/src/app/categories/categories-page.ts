import { Component, computed, inject, OnInit } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Category } from "../habits/habit";
import { habitCountLabel } from "../habits/habit-labels";
import { HabitStore } from "../habits/habit-store";
import { PageActions } from "../shared/page-actions";

/** The user's categories, in their order: to open one, move it, or add one. */
@Component({
    selector: "app-categories-page",
    imports: [RouterLink, PageActions],
    templateUrl: "./categories-page.html",
    styleUrl: "./categories-page.scss",
})
export class CategoriesPage implements OnInit {
    protected readonly store = inject(HabitStore);

    /** Each category with the number of its habits, e.g. "3 habitudes". */
    protected readonly rows = computed(() => {
        const habits = this.store.overview()?.habits ?? [];
        return this.store.categories().map((category) => ({
            category,
            habits: habitCountLabel(
                habits.filter(({ categoryId }) => categoryId === category.id).length,
            ),
        }));
    });

    /** "loading" and "failed": the categories are not known on the phone yet. */
    protected readonly view = computed(() => {
        if (this.store.overview() !== undefined) {
            return "list";
        }
        return this.store.refreshState() === "failed" ? "failed" : "loading";
    });

    ngOnInit(): void {
        // Opened from its address: the categories may not be known on the phone yet.
        if (this.store.overview() === undefined) {
            void this.store.refresh();
        }
    }

    protected move(category: Category, offset: -1 | 1): void {
        this.store.moveCategory(category.id, offset);
    }
}
