import { Component, computed, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { byCategory } from "../habits/categories";
import { isFollowed } from "../habits/day-overview";
import { PAUSE_REASONS, relativeDayLabel } from "../habits/habit-labels";
import { HabitStore } from "../habits/habit-store";
import { isShownOn } from "../habits/months";
import { pauseOn } from "../habits/pauses";
import { dayAfter, daysSince } from "../habits/period";
import { formatFrenchDate } from "../shared/locale";
import { PauseIcon } from "../shared/pause-icon";
import { HabitRow } from "./habit-row";

/**
 * The home screen: today's habits with their progress, to check them in. Its arrows open the other
 * days, to check in a forgotten day or in advance.
 */
@Component({
    selector: "app-today-page",
    imports: [HabitRow, PauseIcon, RouterLink],
    templateUrl: "./today-page.html",
    styleUrl: "./today-page.scss",
    host: {
        // The phone tells the page when it gets its network back.
        "(window:online)": "store.refresh()",
    },
})
export class TodayPage {
    protected readonly store = inject(HabitStore);

    /** The title, between the arrows: "Aujourd'hui", or another day, "mercredi 16 déc.". */
    protected readonly shownDayName = computed(() => {
        const day = this.store.shownDay();
        return day === this.store.day() ? "Aujourd'hui" : formatFrenchDate(day, "EEEE d MMM");
    });
    /** Said when the day changes: "Hier, vendredi 11 décembre", "Dans 3 jours, ...". */
    protected readonly spokenDay = computed(() => {
        const day = this.store.shownDay();
        const relative = relativeDayLabel(daysSince(this.store.day(), day));
        return `${relative}, ${formatFrenchDate(day, "EEEE d MMMM")}`;
    });
    protected readonly pauseReasons = PAUSE_REASONS;
    /** The pause of the day shown, if any: a holiday or a sick day. The rest of the page is the same. */
    protected readonly pause = computed(() => pauseOn(this.store.pauses(), this.store.shownDay()));
    protected readonly editing = signal(false);
    /** The habits followed on the day shown: archived ones are not. */
    protected readonly followedHabits = computed(() =>
        (this.store.shownOverview()?.habits ?? []).filter(isFollowed),
    );
    protected readonly hasArchives = computed(() =>
        (this.store.overview()?.habits ?? []).some((habit) => !isFollowed(habit)),
    );
    /** The habits to do on the day shown; all of them while editing, to change any. */
    protected readonly shownHabits = computed(() => {
        const habits = this.followedHabits();
        return this.editing()
            ? habits
            : habits.filter((habit) => isShownOn(habit, this.store.shownDay()));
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
}
