import { Component, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { PauseIcon } from "../shared/pause-icon";
import { Preferences } from "./preferences";

/**
 * What is rarely changed, out of the today page: a list like the iPhone's Settings, each row
 * opening a page of its own, whose way back leads here, or holding a switch for a single choice.
 */
@Component({
    selector: "app-settings-page",
    imports: [PauseIcon, RouterLink],
    templateUrl: "./settings-page.html",
    styleUrl: "./settings-page.scss",
})
export class SettingsPage {
    protected readonly preferences = inject(Preferences);

    protected toggleBadges(): void {
        this.preferences.showBadges(!this.preferences.badgesShown());
    }
}
