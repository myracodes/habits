import { Component } from "@angular/core";
import { RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";

/**
 * The pages reached from the tab bar, shown above it: like a layout route in React Router.
 * Pages opened from them (a habit's form, the badges) cover the whole screen instead.
 */
@Component({
    selector: "app-tabs-layout",
    imports: [RouterLink, RouterLinkActive, RouterOutlet],
    templateUrl: "./tabs-layout.html",
    styleUrl: "./tabs-layout.scss",
})
export class TabsLayout {}
