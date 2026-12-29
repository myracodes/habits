import { DOCUMENT } from "@angular/common";
import { Component, computed, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { byCategory } from "../habits/categories";
import { isFollowed } from "../habits/day-overview";
import { isDueOn } from "../habits/frequency";
import { relativeDayLabel } from "../habits/habit-labels";
import { HabitStore } from "../habits/habit-store";
import { dayAfter, daysSince } from "../habits/period";
import { formatFrenchDate } from "../shared/locale";
import { PageActions } from "../shared/page-actions";
import { HabitRow } from "./habit-row";

/**
 * The home screen: today's habits with their progress, to check them in. Its arrows open the other
 * days, to check in a forgotten day or in advance.
 */
@Component({
    selector: "app-today-page",
    imports: [HabitRow, RouterLink, PageActions],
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
    protected readonly date = computed(() => formatFrenchDate(this.store.shownDay(), "EEEE d MMM"));
    protected readonly isToday = computed(() => this.store.shownDay() === this.store.day());
    /** Said when the day changes: "Hier, vendredi 11 décembre", "Dans 3 jours, ...". */
    protected readonly spokenDay = computed(() => {
        const day = this.store.shownDay();
        const relative = relativeDayLabel(daysSince(this.store.day(), day));
        return `${relative}, ${formatFrenchDate(day, "EEEE d MMMM")}`;
    });
    protected readonly editing = signal(false);
    /** The habits due today; all of them while editing, to change any. */
    /** The habits followed on the day shown: archived ones are not. */
    protected readonly followedHabits = computed(() =>
        (this.store.shownOverview()?.habits ?? []).filter(isFollowed),
    );
    protected readonly hasArchives = computed(() =>
        (this.store.overview()?.habits ?? []).some((habit) => !isFollowed(habit)),
    );
    protected readonly shownHabits = computed(() => {
        const habits = this.followedHabits();
        return this.editing()
            ? habits
            : habits.filter(({ frequency }) => isDueOn(frequency, this.store.shownDay()));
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
        if (this.store.shownRefreshState() === "failed") {
            return "Hors ligne · données enregistrées sur ce téléphone";
        }
        return undefined;
    });

    constructor() {
        // Opened again from the tab bar: back to today.
        this.store.showToday();
    }

    protected showDayAfter(days: number): void {
        this.store.showDay(dayAfter(this.store.shownDay(), days));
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
