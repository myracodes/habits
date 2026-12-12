import { inject, Injectable } from "@angular/core";
import { CheckIn } from "./habit";
import { HabitApi } from "./habit-api";

/** A change made on the phone, waiting to be sent. Plain data, so that it can be stored. */
export type Change =
    | { readonly type: "checkIn"; readonly checkIn: CheckIn }
    | { readonly type: "undoCheckIn"; readonly checkIn: CheckIn };

/**
 * Sends the changes made on the phone to the server, one at a time, in the order they were made.
 *
 * The order matters: if "undo" reached the server before the check-in it undoes, the server would
 * delete nothing, then store the check-in.
 */
@Injectable({ providedIn: "root" })
export class Outbox {
    private readonly api = inject(HabitApi);
    private queue: Promise<unknown> = Promise.resolve();

    /** Resolves once the server has the change; rejects if it refused it or could not be reached. */
    send(change: Change): Promise<void> {
        const sent = this.queue.then(() => this.sendNow(change));
        // A failed change must not block the ones after it.
        this.queue = sent.catch(() => undefined);
        return sent;
    }

    private async sendNow(change: Change): Promise<void> {
        switch (change.type) {
            case "checkIn":
                await this.api.checkIn(change.checkIn);
                return;
            case "undoCheckIn":
                await this.api.undoCheckIn(change.checkIn.id);
                return;
        }
    }
}
