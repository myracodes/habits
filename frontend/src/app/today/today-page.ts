import { DatePipe, DOCUMENT } from "@angular/common";
import { Component, computed, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { HabitStore } from "../habits/habit-store";
import { HabitCard } from "./habit-card";

/** The home screen: today's habits with their progress, to check them in. */
@Component({
    selector: "app-today-page",
    imports: [DatePipe, HabitCard, RouterLink],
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

    protected readonly editing = signal(false);

    /** A word about the data shown, when they may not be what the server has. */
    protected readonly syncMessage = computed(() => {
        const pending = this.store.pendingCount();
        if (this.store.syncState() === "waiting") {
            return `Offline · ${pending === 1 ? "1 change" : `${pending} changes`} to send`;
        }
        if (pending > 0) {
            return "Saving…";
        }
        if (this.store.refreshState() === "failed") {
            return "Offline · showing the data saved on this phone";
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
