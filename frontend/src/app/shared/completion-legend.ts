import { Component, input } from "@angular/core";
import { PauseReason } from "../habits/habit";
import { PAUSE_REASONS } from "../habits/habit-labels";
import { PauseIcon } from "./pause-icon";

/** What the colours of the calendars mean. For the eyes: each day or period says its own count to screen readers. */
@Component({
    selector: "app-completion-legend",
    imports: [PauseIcon],
    templateUrl: "./completion-legend.html",
    styleUrl: "./completion-legend.scss",
    host: { "aria-hidden": "true" },
})
export class CompletionLegend {
    /** The pauses the calendar shows: their icons are only explained when there is one. */
    readonly pauses = input<readonly PauseReason[]>([]);

    protected readonly pauseReasons = PAUSE_REASONS;
}
