import { NgTemplateOutlet } from "@angular/common";
import { Component, computed, DestroyRef, inject, input, output, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Category, HabitProgress } from "../habits/habit";
import {
    completedLabel,
    currentPeriodLabel,
    daysLabel,
    monthsLabel,
    progressLabel,
    spokenDaysLabel,
} from "../habits/habit-labels";
import { completesPeriod, isDoneOn, lastCheckInOn } from "../habits/habit-progress";
import { isLateOn } from "../habits/months";
import { ProgressRing } from "../shared/progress-ring";

/** A little longer than the confetti's animation (habit-row.scss), which then disappears. */
const CELEBRATION_MS = 1000;
const CONFETTI_PIECES = 12;

/**
 * One habit of the day shown, on one row of the list: its progress, its streak, and unless it is a
 * daily habit, the period it is about. Its ring's colour tells the period, its check the day: a
 * weekly habit checked in that day has its check before its week is complete. A tap checks it in on
 * that day, the arrow beside it removes its last check-in of that day. The tap that completes the
 * period is celebrated with confetti. While editing, the row is a link to the habit's form instead,
 * which says the days of a habit due on some days only, or the months of a yearly habit.
 */
@Component({
    selector: "app-habit-row",
    imports: [NgTemplateOutlet, ProgressRing, RouterLink],
    templateUrl: "./habit-row.html",
    styleUrl: "./habit-row.scss",
    host: {
        "[class.completed]": "habit().progress.completed",
        "[class.celebrating]": "celebrating()",
        // Draws the coloured edge of its category (habit-row.scss).
        "[attr.data-colour]": "category()?.colour",
    },
})
export class HabitRow {
    readonly habit = input.required<HabitProgress>();
    readonly category = input<Category>();
    /** The day shown on Today: its check-ins, and the days left in the week or the month. */
    readonly day = input.required<string>();
    /** The phone's day, to say "fait aujourd'hui" or "fait ce jour-là". */
    readonly today = input.required<string>();
    readonly editing = input(false);

    readonly checkIn = output();
    readonly undo = output();

    protected readonly period = computed(() => {
        const habit = this.habit();
        // While editing, every habit is listed, even if not due today: its days or months say why.
        const due = this.editing()
            ? (daysLabel(habit.frequency) ?? monthsLabel(habit.frequency))
            : undefined;
        return due ?? currentPeriodLabel(habit, this.day());
    });
    /** Its months are over, and it is not done: the row says it a little louder. */
    protected readonly late = computed(() => !this.editing() && isLateOn(this.habit(), this.day()));
    protected readonly editLabel = computed(() => {
        const { name, frequency } = this.habit();
        const due = spokenDaysLabel(frequency) ?? monthsLabel(frequency);
        return [`Modifier ${name}`, due, this.category()?.name]
            .filter((part) => part !== undefined)
            .join(", ");
    });
    protected readonly progress = computed(() =>
        [progressLabel(this.habit(), this.day(), this.today()), this.category()?.name]
            .filter((part) => part !== undefined)
            .join(", "),
    );
    protected readonly completed = computed(() => completedLabel(this.habit()));
    protected readonly doneThatDay = computed(() => isDoneOn(this.habit(), this.day()));
    protected readonly canUndo = computed(
        () => lastCheckInOn(this.habit(), this.day()) !== undefined,
    );

    protected readonly celebrating = signal(false);
    protected readonly confetti = Array.from({ length: CONFETTI_PIECES }, (_, index) => index);
    private celebrationEnd?: ReturnType<typeof setTimeout>;

    constructor() {
        inject(DestroyRef).onDestroy(() => clearTimeout(this.celebrationEnd));
    }

    protected tap(): void {
        // Only a tap is celebrated: data loaded from the server never throw confetti.
        if (completesPeriod(this.habit())) {
            this.celebrate();
        }
        this.checkIn.emit();
    }

    private celebrate(): void {
        clearTimeout(this.celebrationEnd);
        this.celebrating.set(true);
        this.celebrationEnd = setTimeout(() => this.celebrating.set(false), CELEBRATION_MS);
    }
}
