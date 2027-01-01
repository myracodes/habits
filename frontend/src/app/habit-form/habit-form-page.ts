import { Component, computed, inject, input, linkedSignal, OnInit } from "@angular/core";
import {
    form,
    FormField,
    FormRoot,
    hidden,
    maxLength,
    min,
    validate,
} from "@angular/forms/signals";
import { Router, RouterLink } from "@angular/router";
import { daysOf, EVERY_DAY } from "../habits/frequency";
import { Cadence, DayOfWeek, Habit, MonthRange } from "../habits/habit";
import {
    chosenDaysLabel,
    chosenMonthsLabel,
    DAY_NAMES,
    deletionQuestion,
} from "../habits/habit-labels";
import { HabitStore } from "../habits/habit-store";
import { HistoryStore } from "../habits/history-store";
import { monthsOf, WHOLE_YEAR } from "../habits/months";
import { monthName } from "../shared/locale";

/** What the form edits: a habit's fields, before they are saved. */
interface HabitFormModel {
    name: string;
    times: number;
    cadence: Cadence;
    /** The days a daily habit is due, from Monday to Sunday. */
    days: readonly DayOfWeek[];
    /** The months to do a yearly habit in, from "1" to "12": a select only gives text. */
    months: { first: string; last: string };
    /** The id of its category; empty for none, the value of a select's first option. */
    categoryId: string;
}

const NO_CATEGORY = "";
const NEW_HABIT: HabitFormModel = {
    name: "",
    times: 1,
    cadence: "DAILY",
    days: EVERY_DAY,
    months: toOptions(WHOLE_YEAR),
    categoryId: NO_CATEGORY,
};
/** The options of the months: their number, and their name. */
const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

/** The same limit as the backend (Habit.MAX_NAME_LENGTH). */
const MAX_NAME_LENGTH = 100;
const WHOLE_NUMBER = "Saisis un nombre entier, 1 ou plus.";

/** Creates a habit (/habits/new), or edits or deletes one (/habits/{habitId}). */
@Component({
    selector: "app-habit-form-page",
    imports: [FormField, FormRoot, RouterLink],
    templateUrl: "./habit-form-page.html",
    styleUrl: "./habit-form-page.scss",
})
export class HabitFormPage implements OnInit {
    protected readonly store = inject(HabitStore);
    private readonly historyStore = inject(HistoryStore);
    private readonly router = inject(Router);

    protected readonly weekDays = EVERY_DAY;
    protected readonly dayNames = DAY_NAMES;
    // Named here, once the French names are loaded (provideFrenchLocale).
    protected readonly months = MONTHS.map((month) => ({
        value: String(month),
        name: monthName(month),
    }));

    /** The id in the address, given by the router. Undefined for a new habit. */
    readonly habitId = input<string>();

    /** Chosen once: saving twice must not create two habits. */
    private readonly newHabitId = crypto.randomUUID();

    /** The habit being edited, as known on the phone. */
    protected readonly existing = computed(() => {
        const habitId = this.habitId();
        return habitId === undefined ? undefined : this.store.habit(habitId);
    });

    /**
     * The habit the form is filled with. It only changes when another habit is found, not when
     * new data arrive for the same habit: what is being typed is kept.
     */
    private readonly habitToEdit = computed(() => this.existing(), {
        equal: (first, second) => first?.id === second?.id,
    });

    /** Empty for a new habit; filled with the habit once it is known. */
    protected readonly model = linkedSignal<HabitFormModel>(() => {
        const habit = this.habitToEdit();
        return habit === undefined ? NEW_HABIT : toFormModel(habit);
    });

    /** The days chosen, in words under their buttons: "Tous les jours", "Le dimanche". */
    protected readonly chosenDays = computed(() => chosenDaysLabel(this.model().days));

    /** Under the months, what choosing them does. None while they are not in order: an error says it. */
    protected readonly chosenMonths = computed(() =>
        this.habitForm.months().valid()
            ? chosenMonthsLabel(toMonths(this.model().months))
            : undefined,
    );

    /** "loading" and "missing": the habit of the address is not known on the phone. */
    protected readonly view = computed(() => {
        if (this.habitId() === undefined || this.existing() !== undefined) {
            return "form";
        }
        return this.store.refreshState() === "loading" ? "loading" : "missing";
    });

    // The same rules as the backend's domain, checked here to answer at once.
    protected readonly habitForm = form(
        this.model,
        (habit) => {
            validate(habit.name, ({ value }) =>
                value().trim() === ""
                    ? { kind: "blank", message: "Donne un nom à ton habitude." }
                    : undefined,
            );
            maxLength(habit.name, MAX_NAME_LENGTH, {
                message: `${MAX_NAME_LENGTH} caractères au maximum.`,
            });
            // min() also sets the input's min attribute.
            min(habit.times, 1, { message: WHOLE_NUMBER });
            validate(habit.times, ({ value }) =>
                Number.isInteger(value())
                    ? undefined
                    : { kind: "wholeNumber", message: WHOLE_NUMBER },
            );
            // Only a daily habit has days of its own. A hidden field is not validated.
            hidden(habit.days, { when: ({ valueOf }) => valueOf(habit.cadence) !== "DAILY" });
            validate(habit.days, ({ value }) =>
                value().length === 0
                    ? { kind: "noDay", message: "Choisis au moins un jour." }
                    : undefined,
            );
            // Only a yearly habit has months of its own.
            hidden(habit.months, { when: ({ valueOf }) => valueOf(habit.cadence) !== "YEARLY" });
            validate(habit.months.last, ({ value, valueOf }) =>
                Number(value()) < Number(valueOf(habit.months.first))
                    ? { kind: "beforeFirst", message: "Il est avant le premier mois." }
                    : undefined,
            );
        },
        // Called by [formRoot] on submit, only when the form is valid.
        { submission: { action: () => this.save() } },
    );

    ngOnInit(): void {
        // Opened from its address (e.g. a bookmark): the habits may not be known on the phone yet.
        if (this.view() !== "form") {
            void this.store.refresh();
        }
    }

    /** Ticks or unticks a day, keeping the days from Monday to Sunday. */
    protected toggleDay(day: DayOfWeek): void {
        const days = this.habitForm.days();
        days.value.update((chosen) =>
            EVERY_DAY.filter((each) =>
                each === day ? !chosen.includes(day) : chosen.includes(each),
            ),
        );
        // Says at once that no day is left, without waiting for the form to be sent.
        days.markAsTouched();
    }

    /** A first month chosen after the last one takes it along: one field less to change. */
    protected moveLastMonth(): void {
        const { first, last } = toMonths(this.model().months);
        if (first > last) {
            this.habitForm.months.last().value.set(String(first));
        }
    }

    /** No question asked: an archived habit is restored from the archives page, its history intact. */
    protected async archive(): Promise<void> {
        const habitId = this.habitId();
        if (habitId === undefined) {
            return;
        }
        await this.router.navigateByUrl("/");
        this.store.archiveHabit(habitId);
    }

    /** Unlike an archived habit, a deleted one leaves no trace: it asks first. */
    protected async delete(): Promise<void> {
        const habit = this.existing();
        if (habit === undefined || !confirm(deletionQuestion(habit.name))) {
            return;
        }
        // Leaves the page first: without its habit, it would say it could not be loaded for a moment.
        await this.router.navigateByUrl("/");
        this.store.deleteHabit(habit.id);
        void this.historyStore.forgetHabit(habit.id);
    }

    /** Saved on the phone and shown at once; the outbox sends it to the server. */
    private async save(): Promise<void> {
        const { name, times, cadence, days, months, categoryId } = this.model();
        this.store.saveHabit({
            id: this.habitId() ?? this.newHabitId,
            name: name.trim(),
            frequency: {
                times,
                cadence,
                // Only a daily habit has days of its own, and a yearly one months of its own: those
                // chosen before no longer apply to another.
                days: cadence === "DAILY" ? days : EVERY_DAY,
                months: cadence === "YEARLY" ? toMonths(months) : WHOLE_YEAR,
            },
            // Deleted meanwhile, e.g. on another device: the server would refuse it.
            categoryId: this.store.category(categoryId) === undefined ? null : categoryId,
        });
        await this.router.navigateByUrl("/");
    }
}

function toOptions({ first, last }: MonthRange): HabitFormModel["months"] {
    return { first: String(first), last: String(last) };
}

function toMonths({ first, last }: HabitFormModel["months"]): MonthRange {
    return { first: Number(first), last: Number(last) };
}

function toFormModel({ name, frequency, categoryId }: Habit): HabitFormModel {
    return {
        name,
        times: frequency.times,
        cadence: frequency.cadence,
        days: daysOf(frequency),
        months: toOptions(monthsOf(frequency)),
        categoryId: categoryId ?? NO_CATEGORY,
    };
}
