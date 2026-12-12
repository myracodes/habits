import { DatePipe, DOCUMENT } from "@angular/common";
import { Component, inject, signal } from "@angular/core";
import { HabitApi } from "../habits/habit-api";
import { toLocalIsoDate } from "../shared/local-date";
import { HabitCard } from "./habit-card";

/** The home screen: today's habits with their progress. */
@Component({
    selector: "app-today-page",
    imports: [DatePipe, HabitCard],
    templateUrl: "./today-page.html",
    styleUrl: "./today-page.scss",
    host: { "(document:visibilitychange)": "refreshIfVisible()" },
})
export class TodayPage {
    private readonly document = inject(DOCUMENT);

    protected readonly today = signal(toLocalIsoDate(new Date()));
    protected readonly overview = inject(HabitApi).dayOverview(this.today);

    /**
     * On the phone, the app can stay open in the background for days.
     * When it comes back on screen, show the current day with fresh data.
     */
    protected refreshIfVisible(): void {
        if (this.document.visibilityState !== "visible") {
            return;
        }
        const today = toLocalIsoDate(new Date());
        if (today === this.today()) {
            this.overview.reload();
        } else {
            // The overview depends on this signal: it asks for the new day by itself.
            this.today.set(today);
        }
    }
}
