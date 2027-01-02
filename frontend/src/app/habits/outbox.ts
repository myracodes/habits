import { DOCUMENT } from "@angular/common";
import { HttpErrorResponse } from "@angular/common/http";
import { DestroyRef, inject, Injectable, signal } from "@angular/core";
import { LocalStore } from "../shared/local-store";
import { Change } from "./changes";
import { HabitApi } from "./habit-api";

/**
 * idle: nothing to send. sending: a change is on its way.
 * waiting: the server could not be reached; the outbox tries again until it answers.
 */
export type OutboxState = "idle" | "sending" | "waiting";

const SAVED_KEY = "outbox";
const FIRST_RETRY_DELAY = 2_000;
const MAX_RETRY_DELAY = 60_000;

/**
 * The changes made on the phone, waiting to be sent to the server, like the outbox of an email app.
 *
 * - They are saved on the phone: closing the app loses nothing, they are sent at the next visit.
 * - They are sent one at a time, in the order they were made: if "undo" reached the server
 *   before the check-in it undoes, the server would delete nothing, then store the check-in.
 * - Without network, they wait: the outbox tries again later, and as soon as the phone is online.
 * - A change the server refuses (e.g. a check-in of a habit deleted on another device) can never
 *   succeed: it is dropped, and `refused` tells the screen.
 * - When the user signs out, they are forgotten: they belong to that user only.
 */
@Injectable({ providedIn: "root" })
export class Outbox {
    private readonly api = inject(HabitApi);
    private readonly localStore = inject(LocalStore);

    private readonly pendingChanges = signal<readonly Change[]>([]);
    private readonly confirmedChanges = signal<readonly Change[]>([]);
    private readonly currentState = signal<OutboxState>("idle");
    private readonly lastRefused = signal<Change | undefined>(undefined);

    /** Changes not confirmed by the server yet, oldest first. */
    readonly pending = this.pendingChanges.asReadonly();
    /** Changes the server confirmed during this visit, oldest first. A few a day: kept, never trimmed. */
    readonly confirmed = this.confirmedChanges.asReadonly();
    readonly state = this.currentState.asReadonly();
    /** The last change the server refused, until the screen has shown it. */
    readonly refused = this.lastRefused.asReadonly();

    private loaded = false;
    private sending = false;
    /** Goes up each time the changes are forgotten: an answer to an older request is then ignored. */
    private generation = 0;
    private retryTimer: ReturnType<typeof setTimeout> | undefined;
    private retryDelay = FIRST_RETRY_DELAY;

    constructor() {
        const window = inject(DOCUMENT).defaultView;
        const sendNow = () => void this.flush();
        // The phone tells the page when the network comes back: no need to wait for the next try.
        window?.addEventListener("online", sendNow);
        inject(DestroyRef).onDestroy(() => {
            window?.removeEventListener("online", sendNow);
            clearTimeout(this.retryTimer);
        });
        void this.load();
    }

    /** Takes back the changes left by a previous visit, then sends them. */
    private async load(): Promise<void> {
        const generation = this.generation;
        const saved = (await this.localStore.get<Change[]>(SAVED_KEY)) ?? [];
        // Forgotten while loading: the saved changes belonged to the user who signed out.
        const kept = generation === this.generation ? saved : [];
        // Changes made while loading come after the saved ones.
        this.pendingChanges.update((madeMeanwhile) => [...kept, ...madeMeanwhile]);
        this.loaded = true;
        await this.save();
        void this.flush();
    }

    add(change: Change): void {
        this.pendingChanges.update((pending) => [...pending, change]);
        void this.save();
        void this.flush();
    }

    forgetRefused(): void {
        this.lastRefused.set(undefined);
    }

    /** Forgets every change, e.g. when the user signs out. The phone's copy is cleared by the caller. */
    forget(): void {
        this.generation++;
        // The next user starts with short waits, even if this one was offline for long.
        this.retryDelay = FIRST_RETRY_DELAY;
        this.pendingChanges.set([]);
        this.confirmedChanges.set([]);
        this.lastRefused.set(undefined);
        this.currentState.set("idle");
    }

    /**
     * Drops the changes not sent yet, on the phone too, e.g. before the account is deleted: sent
     * after it, they would store data again.
     */
    async discard(): Promise<void> {
        this.forget();
        await this.save();
    }

    /** Sends the pending changes, one at a time, in order. Does nothing if it is already sending. */
    async flush(): Promise<void> {
        if (!this.loaded || this.sending) {
            return;
        }
        this.sending = true;
        const generation = this.generation;
        clearTimeout(this.retryTimer);
        try {
            await this.sendPending(generation);
        } finally {
            this.sending = false;
        }
        // Forgotten while a change was on its way: the changes made since are still to send.
        if (generation !== this.generation) {
            void this.flush();
        }
    }

    private async sendPending(generation: number): Promise<void> {
        while (this.pending().length > 0) {
            const change = this.pending()[0];
            // After a failure, it stays "waiting" until the server answers: no flicker at each try.
            if (this.state() === "idle") {
                this.currentState.set("sending");
            }
            const outcome = await sendAndTell(this.api, change);
            // Forgotten meanwhile (the user signed out): this answer no longer matters. If the change
            // was made after, it stays pending and is sent again, which is safe: writes are idempotent.
            if (generation !== this.generation) {
                return;
            }
            if (outcome === "unreachable") {
                this.currentState.set("waiting");
                this.retryLater();
                return;
            }
            if (outcome === "sent") {
                this.confirmedChanges.update((confirmed) => [...confirmed, change]);
            } else {
                this.lastRefused.set(change);
            }
            this.currentState.set("sending");
            this.pendingChanges.update(([, ...rest]) => rest);
            await this.save();
            this.retryDelay = FIRST_RETRY_DELAY;
        }
        this.currentState.set("idle");
    }

    /** Waits longer after each failure (2 s, 4 s, 8 s... up to a minute), not to flood a sleeping server. */
    private retryLater(): void {
        this.retryTimer = setTimeout(() => void this.flush(), this.retryDelay);
        this.retryDelay = Math.min(this.retryDelay * 2, MAX_RETRY_DELAY);
    }

    private async save(): Promise<void> {
        // Before loading, saving would erase the changes left by the previous visit.
        if (this.loaded) {
            await this.localStore.set(SAVED_KEY, this.pending());
        }
    }
}

/** Sends the change, and tells how it went. */
async function sendAndTell(
    api: HabitApi,
    change: Change,
): Promise<"sent" | "refused" | "unreachable"> {
    try {
        await send(api, change);
        return "sent";
    } catch (error) {
        return isRefusal(error) ? "refused" : "unreachable";
    }
}

function send(api: HabitApi, change: Change): Promise<unknown> {
    switch (change.type) {
        case "checkIn":
            return api.checkIn(change.checkIn);
        case "undoCheckIn":
            return api.undoCheckIn(change.checkIn.id);
        case "saveHabit":
            return api.saveHabit(change.habit.id, {
                name: change.habit.name,
                frequency: change.habit.frequency,
                categoryId: change.habit.categoryId ?? null,
            });
        case "deleteHabit":
            return api.deleteHabit(change.habitId);
        case "archiveHabit":
            return api.archiveHabit(change.habitId, { day: change.day });
        case "restoreHabit":
            return api.restoreHabit(change.habitId);
        case "saveCategory": {
            const { id, name, colour, position } = change.category;
            return api.saveCategory(id, { name, colour, position });
        }
        case "deleteCategory":
            return api.deleteCategory(change.categoryId);
        case "savePause": {
            const { id, reason, start, end } = change.pause;
            return api.savePause(id, { reason, start, end });
        }
        case "deletePause":
            return api.deletePause(change.pauseId);
        case "savePreferences":
            return api.savePreferences(change.preferences);
    }
}

/**
 * The server answered that the change is wrong (4xx): sending it again would get the same answer.
 * Except 401 (no valid token: it is renewed once online), 408 (timeout) and 429 (too many
 * requests), which mean "try again later".
 * No answer (status 0) or a server error (5xx): it may work later.
 */
function isRefusal(error: unknown): boolean {
    return (
        error instanceof HttpErrorResponse &&
        error.status >= 400 &&
        error.status < 500 &&
        ![401, 408, 429].includes(error.status)
    );
}
