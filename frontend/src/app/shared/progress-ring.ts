import { Component, computed, input } from "@angular/core";

/**
 * A ring that fills up with the progress, green once the target is reached, with a check mark: by
 * default with the green, or when the page says, e.g. on Today, for a weekly habit done that day.
 * Decorative: the progress must also be written as text next to it.
 */
@Component({
    selector: "app-progress-ring",
    templateUrl: "./progress-ring.html",
    styleUrl: "./progress-ring.scss",
    host: { "aria-hidden": "true" },
})
export class ProgressRing {
    readonly done = input.required<number>();
    readonly target = input.required<number>();
    /** Whether to draw the check; by default, once the target is reached. */
    readonly checked = input<boolean>();

    /** Filled part of the ring, in percent. Going over the target fills the ring, no more. */
    protected readonly filled = computed(() => Math.min(this.done() / this.target(), 1) * 100);
    protected readonly completed = computed(() => this.done() >= this.target());
    protected readonly showsCheck = computed(() => this.checked() ?? this.completed());
}
