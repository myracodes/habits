import { DOCUMENT } from "@angular/common";
import { Component, computed, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Auth } from "../auth/auth";
import { badgeCount } from "../habits/badges";
import { HabitStore } from "../habits/habit-store";
import { formatFrenchDate } from "../shared/locale";
import { HabitRow } from "./habit-row";
import { LevelCard } from "./level-card";

/** The home screen: the user's level, and today's habits with their progress, to check them in. */
@Component({
    selector: "app-today-page",
    imports: [HabitRow, LevelCard, RouterLink],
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
    private readonly auth = inject(Auth);
    protected readonly store = inject(HabitStore);

    /** "mercredi 16 déc.", "mardi 1er déc.": short, next to the buttons. */
    protected readonly date = computed(() => formatFrenchDate(this.store.day(), "EEEE d MMM"));
    protected readonly editing = signal(false);
    protected readonly badgeCount = computed(() => badgeCount(this.store.overview()?.habits ?? []));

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

    /**
     * Signing out forgets the data kept on the phone, including the changes not sent yet:
     * if there are some, the user decides. The app then opens the sign-in page.
     */
    protected async signOut(): Promise<void> {
        const pending = this.store.pendingCount();
        const lost =
            pending === 1
                ? "1 modification pas encore envoyée sera perdue"
                : `${pending} modifications pas encore envoyées seront perdues`;
        if (pending > 0 && !confirm(`${lost}. Se déconnecter quand même\u00a0?`)) {
            return;
        }
        await this.auth.signOut();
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
