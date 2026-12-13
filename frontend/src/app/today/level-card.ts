import { DecimalPipe } from "@angular/common";
import { Component, computed, input } from "@angular/core";
import { Experience } from "../habits/habit";

/** The user's level, their experience points, and how far the next level is. */
@Component({
    selector: "app-level-card",
    imports: [DecimalPipe],
    templateUrl: "./level-card.html",
    styleUrl: "./level-card.scss",
    host: { class: "card" },
})
export class LevelCard {
    readonly experience = input.required<Experience>();

    protected readonly nextLevel = computed(() => this.experience().level + 1);
    protected readonly earnedInLevel = computed(
        () => this.experience().points - this.experience().levelStart,
    );
    protected readonly neededInLevel = computed(
        () => this.experience().nextLevelStart - this.experience().levelStart,
    );
    protected readonly toNextLevel = computed(
        () => this.experience().nextLevelStart - this.experience().points,
    );
}
