import { DecimalPipe } from "@angular/common";
import { Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Experience } from "../habits/habit";

/** On one line: the user's level, how far the next one is, their points and badges. Opens the badges. */
@Component({
    selector: "app-level-card",
    imports: [DecimalPipe, RouterLink],
    templateUrl: "./level-card.html",
    styleUrl: "./level-card.scss",
    host: { class: "card" },
})
export class LevelCard {
    readonly experience = input.required<Experience>();
    readonly badges = input.required<number>();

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
    protected readonly badgesLabel = computed(() =>
        this.badges() === 1 ? "1 badge" : `${this.badges()} badges`,
    );
}
