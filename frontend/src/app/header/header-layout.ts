import { Component, computed, DOCUMENT, inject } from "@angular/core";
import { isActive, Router, RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { HabitStore } from "../habits/habit-store";
import { Preferences } from "../settings/preferences";
import { formatFrenchDate } from "../shared/locale";

/**
 * Every signed-in page, under the same header: today's date, then the round buttons, always in the
 * same order (home, level and badges, new habit, my habits, settings). The button of the page shown
 * is marked.
 * Like a layout route in React Router, as the tab bar.
 */
@Component({
    selector: "app-header-layout",
    imports: [RouterLink, RouterLinkActive, RouterOutlet],
    templateUrl: "./header-layout.html",
    styleUrl: "./header-layout.scss",
    host: { "(document:visibilitychange)": "refreshIfVisible()" },
})
export class HeaderLayout {
    private readonly document = inject(DOCUMENT);
    private readonly router = inject(Router);
    protected readonly store = inject(HabitStore);
    protected readonly preferences = inject(Preferences);

    /** "mercredi 16 déc.", "mardi 1er déc.": short, next to the buttons. */
    protected readonly date = computed(() => formatFrenchDate(this.store.day(), "EEEE d MMM"));
    /** Where the date leads, then the date in words: "Aujourd'hui, mercredi 16 décembre". */
    protected readonly dateLabel = computed(
        () => `Aujourd'hui, ${formatFrenchDate(this.store.day(), "EEEE d MMMM")}`,
    );
    /** The level, unless the user hides it, and the list of the habits are shown once there is a habit. */
    protected readonly hasHabits = computed(() => (this.store.overview()?.habits.length ?? 0) > 0);

    // isActive gives a signal: whether the address shown is this one, or one under it.
    private readonly underHabits = isActive("/habits", this.router);
    private readonly onNewHabit = isActive("/habits/new", this.router);
    /** On the list of the habits or the form of one of them: /habits/new has a button of its own. */
    protected readonly inMyHabits = computed(() => this.underHabits() && !this.onNewHabit());

    /**
     * On Today, showing another day, the house and the date bring it back to today. From another
     * page, opening Today does it already.
     */
    protected goHome(onToday: boolean): void {
        if (onToday) {
            this.store.showToday();
        }
    }

    /**
     * On the phone, the app can stay open in the background for days, on any page. When it comes
     * back on screen, the date and the habits are those of the current day, with fresh data.
     */
    protected refreshIfVisible(): void {
        if (this.document.visibilityState === "visible") {
            void this.store.refresh();
        }
    }
}
