import { booleanAttribute, Component, input } from "@angular/core";
import { PauseReason } from "../habits/habit";

/** The icon of a pause: a palm tree for a holiday, a mask for a sick day. For the eyes: words say it to screen readers. */
@Component({
    selector: "app-pause-icon",
    templateUrl: "./pause-icon.html",
    styleUrl: "./pause-icon.scss",
    host: { "aria-hidden": "true", "[class.small]": "small()" },
})
export class PauseIcon {
    readonly reason = input.required<PauseReason>();

    /** A simpler drawing, still clear in the squares of the year, 10px wide. */
    readonly small = input(false, { transform: booleanAttribute });
}
