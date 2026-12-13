import { NgTemplateOutlet } from "@angular/common";
import { Component, computed, DestroyRef, inject, input, output, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { HabitProgress } from "../habits/habit";
import { completedLabel, frequencyLabel, progressLabel, streakLabel } from "../habits/habit-labels";
import { completesPeriod } from "../habits/habit-progress";
import { ProgressRing } from "../shared/progress-ring";

/** A little longer than the confetti's animation (habit-card.scss), which then disappears. */
const CELEBRATION_MS = 1000;
const CONFETTI_PIECES = 12;

/**
 * One habit of the day, with its streak. A tap checks it in, "Undo" removes its last check-in.
 * The tap that completes the period is celebrated with confetti. While editing, the card is a
 * link to the habit's form instead.
 */
@Component({
    selector: "app-habit-card",
    imports: [NgTemplateOutlet, ProgressRing, RouterLink],
    templateUrl: "./habit-card.html",
    styleUrl: "./habit-card.scss",
    host: {
        class: "card",
        "[class.completed]": "habit().progress.completed",
        "[class.celebrating]": "celebrating()",
    },
})
export class HabitCard {
    readonly habit = input.required<HabitProgress>();
    readonly editing = input(false);

    readonly checkIn = output();
    readonly undo = output();

    protected readonly frequency = computed(() => frequencyLabel(this.habit().frequency));
    protected readonly progress = computed(() => progressLabel(this.habit()));
    protected readonly streak = computed(() => streakLabel(this.habit()));
    protected readonly completed = computed(() => completedLabel(this.habit()));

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
