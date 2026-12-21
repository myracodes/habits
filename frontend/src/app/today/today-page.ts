import { DOCUMENT } from "@angular/common";
import { Component, computed, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { byCategory } from "../habits/categories";
import { isDueOn } from "../habits/frequency";
import { HabitStore } from "../habits/habit-store";
import { formatFrenchDate } from "../shared/locale";
import { HabitRow } from "./habit-row";

/** The home screen: today's habits with their progress, to check them in. */
@Component({
    selector: "app-today-page",
    imports: [HabitRow, RouterLink],
    templateUrl: "./today-page.html",
    styleUrl: "./today-page.scss",
    host: {
        "(document:visibilitychange)": "refreshIfVisible()",
        // The phone tells the page when it gets its network back.
        "(window:online)": "store.refresh()",
    },
})
export class TodayPage {
    private readonly document = inject(DOCUMENT);
    protected readonly store = inject(HabitStore);

    /** "mercredi 16 déc.", "mardi 1er déc.": short, next to the buttons. */
    protected readonly date = computed(() => formatFrenchDate(this.store.day(), "EEEE d MMM"));
    protected readonly editing = signal(false);
    /** The habits due today; all of them while editing, to change any. */
    protected readonly shownHabits = computed(() => {
        const habits = this.store.overview()?.habits ?? [];
        return this.editing()
            ? habits
            : habits.filter(({ frequency }) => isDueOn(frequency, this.store.day()));
    });
    /** The habits shown, grouped by category, each with its category. */
    protected readonly rows = computed(() => {
        const categories = this.store.categories();
        return byCategory(this.shownHabits(), categories).map((habit) => ({
            habit,
            category: categories.find(({ id }) => id === habit.categoryId),
        }));
    });
    /** The categories of the habits shown, in their order: what the colours of the rows mean. */
    protected readonly legend = computed(() => {
        const shown = new Set(this.rows().map(({ category }) => category));
        return this.store.categories().filter((category) => shown.has(category));
    });

    /** A word about the data shown, when they may not be what the server has. */
    protected readonly syncMessage = computed(() => {
        const pending = this.store.pendingCount();
        if (this.store.syncState() === "waiting") {
            return `Hors ligne · ${pending === 1 ? "1 modification" : `${pending} modifications`} à envoyer`;
        }
        if (pending > 0) {
            return "Enregistrement…";
        }
        if (this.store.refreshState() === "failed") {
            return "Hors ligne · données enregistrées sur ce téléphone";
        }
        return undefined;
    });

    constructor() {
        void this.store.refresh();
    }

    protected dismissRefused(): void {
        this.store.forgetRefused();
        // What the phone shows may be outdated, e.g. a habit deleted on another device.
        void this.store.refresh();
    }

    /**
     * On the phone, the app can stay open in the background for days.
     * When it comes back on screen, show the current day with fresh data.
     */
    protected refreshIfVisible(): void {
        if (this.document.visibilityState === "visible") {
            void this.store.refresh();
        }
    }
}
