import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";
import { PageActions } from "../shared/page-actions";

/**
 * What is rarely changed, out of the today page: a list like the iPhone's Settings, each row
 * opening a page of its own, whose way back leads here.
 */
@Component({
    selector: "app-settings-page",
    imports: [RouterLink, PageActions],
    templateUrl: "./settings-page.html",
    styleUrl: "./settings-page.scss",
})
export class SettingsPage {}
