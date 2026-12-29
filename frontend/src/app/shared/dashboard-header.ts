import { Component, input, output } from "@angular/core";
import { PageActions } from "./page-actions";

/** The top of a dashboard: its title, the range shown between the arrows that change it, and whether it is offline. */
@Component({
    selector: "app-dashboard-header",
    imports: [PageActions],
    templateUrl: "./dashboard-header.html",
    styleUrl: "./dashboard-header.scss",
})
export class DashboardHeader {
    /** The page's title: "Semaine". */
    readonly heading = input.required<string>();
    /**
     * What the arrows do, for screen readers: "Semaine précédente", "Mois précédent". Whole
     * labels, as their words agree with the period in French.
     */
    readonly previousLabel = input.required<string>();
    readonly nextLabel = input.required<string>();
    /** The range shown: "7 – 13 décembre". */
    readonly range = input.required<string>();
    /** The range shown is the current one: there is nothing after it yet. */
    readonly isCurrent = input.required<boolean>();
    /** The server could not be reached: what is shown was saved on the phone. */
    readonly offline = input.required<boolean>();

    readonly previous = output();
    readonly next = output();
}
