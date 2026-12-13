import { NgTemplateOutlet } from "@angular/common";
import { Component, computed, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import { HabitProgress } from "../habits/habit";
import { frequencyLabel, progressLabel, streakLabel } from "../habits/habit-labels";
import { ProgressRing } from "../shared/progress-ring";

/**
 * One habit of the day, with its streak. A tap checks it in, "Undo" removes its last check-in.
 * While editing, the card is a link to the habit's form instead.
 */
@Component({
    selector: "app-habit-card",
    imports: [NgTemplateOutlet, ProgressRing, RouterLink],
    templateUrl: "./habit-card.html",
    styleUrl: "./habit-card.scss",
    host: { class: "card", "[class.completed]": "habit().progress.completed" },
})
export class HabitCard {
    readonly habit = input.required<HabitProgress>();
    readonly editing = input(false);

    readonly checkIn = output();
    readonly undo = output();

    protected readonly frequency = computed(() => frequencyLabel(this.habit().frequency));
    protected readonly progress = computed(() => progressLabel(this.habit()));
    protected readonly streak = computed(() => streakLabel(this.habit()));
}
