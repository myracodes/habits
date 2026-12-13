import { Component } from "@angular/core";

/** What the colours of the calendars mean. For the eyes: each day or period says its own count to screen readers. */
@Component({
    selector: "app-completion-legend",
    templateUrl: "./completion-legend.html",
    styleUrl: "./completion-legend.scss",
    host: { "aria-hidden": "true" },
})
export class CompletionLegend {}
