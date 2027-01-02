import { computed, effect, inject, Injectable, signal, untracked } from "@angular/core";
import { Auth } from "../auth/auth";
import { LocalStore } from "../shared/local-store";
import { toLocalIsoDate } from "../shared/local-date";
import { applyChange, changesPastStreaks } from "./changes";
import { moved } from "./categories";
import {
    categoriesOf,
    DEFAULT_PREFERENCES,
    moveToDay,
    pausesOf,
    preferencesOf,
} from "./day-overview";
import { Category, DayOverview, Habit, HabitProgress, Pause, Preferences } from "./habit";
import { HabitApi } from "./habit-api";
import { lastCheckInOn } from "./habit-progress";
import { Outbox } from "./outbox";

/** loading: a request is on its way. failed: the server could not be reached. */
export type RefreshState = "idle" | "loading" | "done" | "failed";

/** The server's last answer, and how many changes it had already confirmed when it was asked. */
interface Snapshot {
    readonly overview: DayOverview;
    readonly confirmedBefore: number;
}

const SAVED_KEY = "overview";

/**
 * The habits shown by the app, and the changes made to them.
 *
 * What is shown is computed from three parts:
 * 1. the server's last answer, saved on the phone to be shown at once at the next visit, even offline;
 * 2. the changes the server confirmed since that answer;
 * 3. the changes still waiting in the outbox.
 *
 * Applying a change twice gives the same result as once: a change that the server's answer
 * may already include can be applied again without being counted twice.
 *
 * Today can show another day, to check in a forgotten day or in advance: its own answer from the
 * server, kept in memory only, with the same changes applied.
 *
 * Everything belongs to the signed-in user: when they sign out, it is forgotten, on screen and on the phone.
 */
@Injectable({ providedIn: "root" })
export class HabitStore {
    private readonly api = inject(HabitApi);
    private readonly auth = inject(Auth);
    private readonly outbox = inject(Outbox);
    private readonly localStore = inject(LocalStore);

    private readonly snapshot = signal<Snapshot | undefined>(undefined);
    private readonly currentDay = signal(today());
    private readonly currentRefreshState = signal<RefreshState>("idle");
    private latestRefresh = 0;

    /** Another day opened on Today with its arrows; undefined for the phone's day. */
    private readonly otherDay = signal<string | undefined>(undefined);
    /** The server's last answer for each other day opened. Not saved on the phone: they are seldom opened. */
    private readonly otherDaySnapshots = signal<ReadonlyMap<string, Snapshot>>(new Map());
    private readonly otherDayRefreshState = signal<RefreshState>("idle");
    private latestOtherDayRefresh = 0;

    /** The day shown: the phone's day at the last refresh. */
    readonly day = this.currentDay.asReadonly();
    readonly refreshState = this.currentRefreshState.asReadonly();

    /** What the server has: its last answer with the changes it confirmed since. Saved on the phone. */
    private readonly serverOverview = computed(() => {
        const snapshot = this.snapshot();
        if (snapshot === undefined) {
            return undefined;
        }
        const confirmedSince = this.outbox.confirmed().slice(snapshot.confirmedBefore);
        return confirmedSince.reduce(applyChange, snapshot.overview);
    });

    /** The habits of the day, with the changes not sent yet. Undefined until something is known. */
    readonly overview = computed(() => {
        const server = this.serverOverview();
        if (server === undefined) {
            return undefined;
        }
        const pending = this.outbox.pending();
        // Applied on the server's day first: a check-in of that day, not sent yet, completes its period
        // and keeps the streak going on the next day. Then again on the day shown: a check-in of today
        // would be lost on yesterday's habits. Applying a change twice gives the same result as once.
        const onServerDay = pending.reduce(applyChange, server);
        return pending.reduce(applyChange, moveToDay(onServerDay, this.day()));
    });

    /** The user's categories, in their order, with the changes not sent yet. */
    readonly categories = computed(() => {
        const overview = this.overview();
        return overview === undefined ? [] : categoriesOf(overview);
    });

    /** The user's pauses, the oldest first, with the changes not sent yet. */
    readonly pauses = computed(() => {
        const overview = this.overview();
        return overview === undefined ? [] : pausesOf(overview);
    });

    /** How the user likes the app to look, with the changes not sent yet. */
    readonly preferences = computed(() => {
        const overview = this.overview();
        return overview === undefined ? DEFAULT_PREFERENCES : preferencesOf(overview);
    });

    /** The day shown on Today: the phone's day, or another one opened with the arrows. */
    readonly shownDay = computed(() => this.otherDay() ?? this.day());

    /** The habits of the day shown on Today, with the changes not sent yet. */
    readonly shownOverview = computed(() => {
        const day = this.otherDay();
        if (day === undefined) {
            return this.overview();
        }
        const snapshot = this.otherDaySnapshots().get(day);
        if (snapshot === undefined) {
            return undefined;
        }
        // The changes of every day: a check-in only counts on the days of its period.
        const changes = [
            ...this.outbox.confirmed().slice(snapshot.confirmedBefore),
            ...this.outbox.pending(),
        ];
        return changes.reduce(applyChange, snapshot.overview);
    });

    readonly shownRefreshState = computed(() =>
        this.otherDay() === undefined ? this.refreshState() : this.otherDayRefreshState(),
    );

    readonly pendingCount = computed(() => this.outbox.pending().length);
    readonly syncState = this.outbox.state;
    readonly refused = this.outbox.refused;

    constructor() {
        void this.loadSavedOverview();
        // Effects run again when a signal they read changes, like a computed with a side effect.
        effect(() => {
            const server = this.serverOverview();
            if (server !== undefined) {
                void this.localStore.set(SAVED_KEY, server);
            }
        });
        // The outbox has just reached the server: if the day could not be loaded, ask again.
        effect(() => {
            if (this.outbox.state() === "idle" && untracked(this.shownRefreshState) === "failed") {
                untracked(() => void this.refresh());
            }
        });
        // The server has just got a pause that its last answer did not know: it asks for the streaks
        // again, as the phone cannot judge the periods of the past.
        effect(() => {
            const confirmedSince = this.outbox
                .confirmed()
                .slice(this.snapshot()?.confirmedBefore ?? 0);
            if (this.outbox.state() === "idle" && confirmedSince.some(changesPastStreaks)) {
                untracked(() => void this.refresh());
            }
        });
        // Signed out here, in another tab, or for good by the sign-in service:
        // the next user of the phone must find nothing of this one.
        effect(() => {
            if (!this.auth.signedIn()) {
                untracked(() => void this.forget());
            }
        });
    }

    /**
     * Asks the server for today's habits, and for the other day shown if there is one, and sends the
     * changes waiting in the outbox.
     */
    async refresh(): Promise<void> {
        const request = ++this.latestRefresh;
        const day = today();
        this.currentDay.set(day);
        const other = this.otherDay();
        // The day shown may have become today, overnight.
        if (other === day) {
            this.otherDay.set(undefined);
        } else if (other !== undefined) {
            void this.refreshOtherDay(other);
        }
        this.currentRefreshState.set("loading");
        void this.outbox.flush();
        // The answer includes every change confirmed before the request: only later ones are applied.
        const confirmedBefore = this.outbox.confirmed().length;
        try {
            const overview = await this.api.dayOverview(day);
            if (request === this.latestRefresh) {
                this.snapshot.set({ overview, confirmedBefore });
                this.currentRefreshState.set("done");
            }
        } catch {
            if (request === this.latestRefresh) {
                this.currentRefreshState.set("failed");
            }
        }
    }

    showToday(): void {
        this.showDay(today());
    }

    /** Shows this day on Today: the phone's day, or another one, asked to the server. */
    showDay(day: string): void {
        if (day === today()) {
            this.otherDay.set(undefined);
            // Changes made on other days may have changed today's streaks and points.
            void this.refresh();
            return;
        }
        this.otherDay.set(day);
        void this.refreshOtherDay(day);
    }

    habit(habitId: string): HabitProgress | undefined {
        return this.overview()?.habits.find(({ id }) => id === habitId);
    }

    /** Checks the habit in on the day shown on Today. */
    checkIn(habitId: string): void {
        // The day of the tap on the phone, not the day the server receives it.
        const date = this.otherDay() ?? today();
        this.outbox.add({ type: "checkIn", checkIn: { id: crypto.randomUUID(), habitId, date } });
    }

    /** Removes the habit's last check-in on the day shown on Today, like checkIn adds one there. */
    undo(habit: HabitProgress): void {
        const checkIn = lastCheckInOn(habit, this.shownDay());
        if (checkIn !== undefined) {
            this.outbox.add({ type: "undoCheckIn", checkIn });
        }
    }

    saveHabit(habit: Habit): void {
        this.outbox.add({ type: "saveHabit", habit });
    }

    deleteHabit(habitId: string): void {
        this.outbox.add({ type: "deleteHabit", habitId });
    }

    /** Stops following the habit after today, the phone's day. */
    archiveHabit(habitId: string): void {
        this.outbox.add({ type: "archiveHabit", habitId, day: today() });
    }

    restoreHabit(habitId: string): void {
        this.outbox.add({ type: "restoreHabit", habitId });
    }

    category(categoryId: string): Category | undefined {
        return this.categories().find(({ id }) => id === categoryId);
    }

    saveCategory(category: Category): void {
        this.outbox.add({ type: "saveCategory", category });
    }

    deleteCategory(categoryId: string): void {
        this.outbox.add({ type: "deleteCategory", categoryId });
    }

    /** Moves the category up (-1) or down (+1): each category whose place changes is saved. */
    moveCategory(categoryId: string, offset: -1 | 1): void {
        for (const category of moved(this.categories(), categoryId, offset)) {
            this.saveCategory(category);
        }
    }

    pause(pauseId: string): Pause | undefined {
        return this.pauses().find(({ id }) => id === pauseId);
    }

    savePause(pause: Pause): void {
        this.outbox.add({ type: "savePause", pause });
    }

    deletePause(pauseId: string): void {
        this.outbox.add({ type: "deletePause", pauseId });
    }

    savePreferences(preferences: Preferences): void {
        this.outbox.add({ type: "savePreferences", preferences });
    }

    /**
     * Deletes the account and all its data on the server, for good, without waiting in the outbox:
     * the user waits for the answer. The changes not sent yet are dropped first. Rejects when the
     * server could not do it all: the screen then asks it again for what is left. Once it is done,
     * signing out forgets the rest, on the phone.
     */
    async deleteAccount(): Promise<void> {
        await this.outbox.discard();
        try {
            await this.api.deleteAccount();
        } catch (error) {
            void this.refresh();
            throw error;
        }
    }

    forgetRefused(): void {
        this.outbox.forgetRefused();
    }

    private async loadSavedOverview(): Promise<void> {
        const saved = await this.localStore.get<DayOverview>(SAVED_KEY);
        // The server may have answered first: its answer is more recent.
        // Signed out meanwhile: the saved habits belonged to the user who left.
        if (saved !== undefined && this.snapshot() === undefined && this.auth.signedIn()) {
            this.snapshot.set({ overview: saved, confirmedBefore: 0 });
        }
    }

    private async refreshOtherDay(day: string): Promise<void> {
        const request = ++this.latestOtherDayRefresh;
        this.otherDayRefreshState.set("loading");
        const confirmedBefore = this.outbox.confirmed().length;
        try {
            const overview = await this.api.dayOverview(day);
            // A later request is for another day, or for the next user: this answer is not shown.
            if (request === this.latestOtherDayRefresh) {
                this.otherDaySnapshots.update((snapshots) =>
                    new Map(snapshots).set(day, { overview, confirmedBefore }),
                );
                this.otherDayRefreshState.set("done");
            }
        } catch {
            if (request === this.latestOtherDayRefresh) {
                this.otherDayRefreshState.set("failed");
            }
        }
    }

    private async forget(): Promise<void> {
        // An answer on its way belongs to the user who signed out: it will be ignored.
        this.latestRefresh++;
        this.latestOtherDayRefresh++;
        this.snapshot.set(undefined);
        this.otherDay.set(undefined);
        this.otherDaySnapshots.set(new Map());
        this.otherDayRefreshState.set("idle");
        this.currentRefreshState.set("idle");
        this.outbox.forget();
        await this.localStore.clear();
    }
}

function today(): string {
    return toLocalIsoDate(new Date());
}
