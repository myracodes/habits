import { Component, inject, input, linkedSignal, signal } from "@angular/core";
import { form, FormField, FormRoot, maxLength, min, validate } from "@angular/forms/signals";
import { Router, RouterLink } from "@angular/router";
import { Cadence, Habit } from "../habits/habit";
import { HabitApi } from "../habits/habit-api";

/** What the form edits: a habit's fields, before they are sent. */
interface HabitFormModel {
    name: string;
    times: number;
    cadence: Cadence;
}

const NEW_HABIT: HabitFormModel = { name: "", times: 1, cadence: "DAILY" };

/** The same limit as the backend (Habit.MAX_NAME_LENGTH). */
const MAX_NAME_LENGTH = 100;

/** Creates a habit (/habits/new), or edits or deletes one (/habits/{habitId}). */
@Component({
    selector: "app-habit-form-page",
    imports: [FormField, FormRoot, RouterLink],
    templateUrl: "./habit-form-page.html",
    styleUrl: "./habit-form-page.scss",
})
export class HabitFormPage {
    private readonly api = inject(HabitApi);
    private readonly router = inject(Router);

    /** The id in the address, given by the router. Undefined for a new habit. */
    readonly habitId = input<string>();

    /** Chosen once: saving again after an error must not create a second habit. */
    private readonly newHabitId = crypto.randomUUID();

    protected readonly existing = this.api.habit(this.habitId);

    /** Empty for a new habit; filled with the habit once it is loaded. */
    protected readonly model = linkedSignal<HabitFormModel>(() =>
        this.existing.hasValue() ? toFormModel(this.existing.value()) : NEW_HABIT,
    );

    // The same rules as the backend's domain, checked here to answer at once.
    protected readonly habitForm = form(
        this.model,
        (habit) => {
            validate(habit.name, ({ value }) =>
                value().trim() === ""
                    ? { kind: "blank", message: "Give your habit a name." }
                    : undefined,
            );
            maxLength(habit.name, MAX_NAME_LENGTH, {
                message: `${MAX_NAME_LENGTH} characters at most.`,
            });
            // min() also sets the input's min attribute.
            min(habit.times, 1, { message: "Enter a whole number, 1 or more." });
            validate(habit.times, ({ value }) =>
                Number.isInteger(value())
                    ? undefined
                    : { kind: "wholeNumber", message: "Enter a whole number, 1 or more." },
            );
        },
        // Called by [formRoot] on submit, only when the form is valid.
        { submission: { action: () => this.save() } },
    );

    protected readonly error = signal<string | undefined>(undefined);
    protected readonly deleting = signal(false);

    protected async delete(): Promise<void> {
        const habitId = this.habitId();
        if (
            habitId === undefined ||
            !confirm(`Delete “${this.model().name}” and all its check-ins?`)
        ) {
            return;
        }
        this.error.set(undefined);
        this.deleting.set(true);
        try {
            await this.api.deleteHabit(habitId);
        } catch {
            this.error.set("The habit could not be deleted. Check your connection and try again.");
            return;
        } finally {
            this.deleting.set(false);
        }
        await this.router.navigateByUrl("/");
    }

    private async save(): Promise<void> {
        this.error.set(undefined);
        const { name, times, cadence } = this.model();
        try {
            await this.api.saveHabit(this.habitId() ?? this.newHabitId, {
                name: name.trim(),
                frequency: { times, cadence },
            });
        } catch {
            this.error.set("The habit could not be saved. Check your connection and try again.");
            return;
        }
        await this.router.navigateByUrl("/");
    }
}

function toFormModel({ name, frequency }: Habit): HabitFormModel {
    return { name, times: frequency.times, cadence: frequency.cadence };
}
