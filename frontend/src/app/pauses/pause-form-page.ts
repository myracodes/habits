import { Component, computed, inject, input, linkedSignal, OnInit } from "@angular/core";
import { form, FormField, FormRoot, required, validate } from "@angular/forms/signals";
import { Router, RouterLink } from "@angular/router";
import { PauseReason } from "../habits/habit";
import { dayCountLabel, PAUSE_REASONS } from "../habits/habit-labels";
import { HabitStore } from "../habits/habit-store";
import { MAX_PAUSE_DAYS } from "../habits/pauses";
import { daysSince } from "../habits/period";
import { PauseIcon } from "../shared/pause-icon";

/** What the form edits: a pause's fields, before they are saved. */
interface PauseFormModel {
    reason: PauseReason;
    /** ISO days, as the date fields give them; empty when one is cleared. */
    start: string;
    end: string;
}

/** Creates a pause (/settings/pauses/new), or edits or deletes one (/settings/pauses/{pauseId}). */
@Component({
    selector: "app-pause-form-page",
    imports: [FormField, FormRoot, PauseIcon, RouterLink],
    templateUrl: "./pause-form-page.html",
    styleUrl: "./pause-form-page.scss",
})
export class PauseFormPage implements OnInit {
    protected readonly store = inject(HabitStore);
    private readonly router = inject(Router);

    protected readonly reasons: readonly PauseReason[] = ["HOLIDAY", "SICKNESS"];
    protected readonly reasonNames = PAUSE_REASONS;

    /** The id in the address, given by the router. Undefined for a new pause. */
    readonly pauseId = input<string>();

    /** Chosen once: saving twice must not create two pauses. */
    private readonly newPauseId = crypto.randomUUID();

    /** The pause being edited, as known on the phone. */
    private readonly existing = computed(() => {
        const pauseId = this.pauseId();
        return pauseId === undefined ? undefined : this.store.pause(pauseId);
    });

    /** Changes only when another pause is found: what is being chosen is kept. */
    private readonly pauseToEdit = computed(() => this.existing(), {
        equal: (first, second) => first?.id === second?.id,
    });

    /** Read once: overnight, the form must not go back to its first values. */
    private readonly today = this.store.day();

    /** A new pause is a holiday of one day, today, at first. */
    protected readonly model = linkedSignal<PauseFormModel>(() => {
        const pause = this.pauseToEdit();
        if (pause !== undefined) {
            return { reason: pause.reason, start: pause.start, end: pause.end };
        }
        return { reason: "HOLIDAY", start: this.today, end: this.today };
    });

    /** "loading" and "missing": the pause of the address is not known on the phone. */
    protected readonly view = computed(() => {
        if (this.pauseId() === undefined || this.existing() !== undefined) {
            return "form";
        }
        return this.store.refreshState() === "loading" ? "loading" : "missing";
    });

    // The same rules as the backend's domain, checked here to answer at once.
    protected readonly pauseForm = form(
        this.model,
        (pause) => {
            required(pause.start, { message: "Choisis le premier jour." });
            required(pause.end, { message: "Choisis le dernier jour." });
            validate(pause.end, ({ value, valueOf }) => {
                const start = valueOf(pause.start);
                const end = value();
                if (start === "" || end === "") {
                    return undefined;
                }
                if (end < start) {
                    return { kind: "beforeStart", message: "Il est avant le premier jour." };
                }
                return lengthOf({ start, end }) > MAX_PAUSE_DAYS
                    ? { kind: "tooLong", message: `${MAX_PAUSE_DAYS} jours au maximum.` }
                    : undefined;
            });
        },
        // Called by [formRoot] on submit, only when the form is valid.
        { submission: { action: () => this.save() } },
    );

    /** Under the days, how long the pause is: "9 jours". None while they are not valid. */
    protected readonly length = computed(() =>
        this.pauseForm().valid() ? dayCountLabel(lengthOf(this.model())) : undefined,
    );

    ngOnInit(): void {
        // Opened from its address: the pauses may not be known on the phone yet.
        if (this.view() !== "form") {
            void this.store.refresh();
        }
    }

    protected chooseReason(reason: PauseReason): void {
        this.pauseForm.reason().value.set(reason);
    }

    /** A first day chosen after the last one takes it along: one field less to change. */
    protected moveEnd(): void {
        const { start, end } = this.model();
        if (end !== "" && start > end) {
            this.pauseForm.end().value.set(start);
        }
    }

    protected async delete(): Promise<void> {
        const pauseId = this.pauseId();
        const question =
            "Supprimer cette pause\u00a0? Les habitudes loupées ces jours-là casseront à nouveau ta série.";
        if (pauseId === undefined || !confirm(question)) {
            return;
        }
        // Leaves the page first: without its pause, it would say it could not be loaded.
        await this.router.navigateByUrl("/settings/pauses");
        this.store.deletePause(pauseId);
    }

    /** Saved on the phone and shown at once; the outbox sends it to the server. */
    private async save(): Promise<void> {
        this.store.savePause({ id: this.pauseId() ?? this.newPauseId, ...this.model() });
        await this.router.navigateByUrl("/settings/pauses");
    }
}

/** The number of days, both ends included. */
function lengthOf({ start, end }: { readonly start: string; readonly end: string }): number {
    return daysSince(start, end) + 1;
}
