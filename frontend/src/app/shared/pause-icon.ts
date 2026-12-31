import { Component, input } from "@angular/core";
import { PauseReason } from "../habits/habit";

/** The icon of a pause: a palm tree for a holiday, a mask for a sick day. For the eyes: words say it to screen readers. */
@Component({
    selector: "app-pause-icon",
    templateUrl: "./pause-icon.html",
    host: { "aria-hidden": "true" },
})
export class PauseIcon {
    readonly reason = input.required<PauseReason>();
}
