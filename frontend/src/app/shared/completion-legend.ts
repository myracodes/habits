import { Component } from "@angular/core";
import { PAUSE_LETTERS, PAUSE_REASONS } from "../habits/habit-labels";

/** What the colours and the letters of the calendars mean. For the eyes: each day or period says its own count to screen readers. */
@Component({
    selector: "app-completion-legend",
    templateUrl: "./completion-legend.html",
    styleUrl: "./completion-legend.scss",
    host: { "aria-hidden": "true" },
})
export class CompletionLegend {
    protected readonly pauses = [
        { letter: PAUSE_LETTERS.HOLIDAY, name: PAUSE_REASONS.HOLIDAY },
        { letter: PAUSE_LETTERS.SICKNESS, name: PAUSE_REASONS.SICKNESS },
    ];
}
