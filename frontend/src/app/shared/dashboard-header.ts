import { Component, input, output } from "@angular/core";

/** The top of a dashboard: its title, the range shown between the arrows that change it, and whether it is offline. */
@Component({
    selector: "app-dashboard-header",
    templateUrl: "./dashboard-header.html",
    styleUrl: "./dashboard-header.scss",
})
export class DashboardHeader {
    /** The page's title: "Week". */
    readonly heading = input.required<string>();
    /** What the arrows move by, for screen readers: "week" gives "Previous week" and "Next week". */
    readonly unit = input.required<string>();
    /** The range shown: "7 – 13 December". */
    readonly range = input.required<string>();
    /** The range shown is the current one: there is nothing after it yet. */
    readonly isCurrent = input.required<boolean>();
    /** The server could not be reached: what is shown was saved on the phone. */
    readonly offline = input.required<boolean>();

    readonly previous = output();
    readonly next = output();
}
