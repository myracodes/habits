import { Component, computed, inject, OnInit } from "@angular/core";
import { RouterLink } from "@angular/router";
import { HabitStore } from "../habits/habit-store";
import { PauseIcon } from "../shared/pause-icon";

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
export class SettingsPage implements OnInit {
    private readonly store = inject(HabitStore);

    protected readonly badgesShown = computed(() => this.store.preferences().badgesShown);
    /** Until the preferences are known, a switch would show a choice that may not be the user's. */
    protected readonly known = computed(() => this.store.overview() !== undefined);

    ngOnInit(): void {
        // Opened from its address: the preferences may not be known on the phone yet.
        if (!this.known()) {
            void this.store.refresh();
        }
    }

    protected toggleBadges(): void {
        this.store.savePreferences({ badgesShown: !this.badgesShown() });
    }
}
