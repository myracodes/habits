import { Component, computed, input } from "@angular/core";
import { HabitProgress } from "../habits/habit";
import { frequencyLabel, progressLabel } from "../habits/habit-labels";
import { ProgressRing } from "../shared/progress-ring";

/** One habit of the day: its name, its frequency and its progress. */
@Component({
    selector: "app-habit-card",
    imports: [ProgressRing],
    templateUrl: "./habit-card.html",
    styleUrl: "./habit-card.scss",
    host: { "[class.completed]": "habit().progress.completed" },
})
export class HabitCard {
    readonly habit = input.required<HabitProgress>();

    protected readonly frequency = computed(() => frequencyLabel(this.habit().frequency));
    protected readonly progress = computed(() => progressLabel(this.habit()));
}
