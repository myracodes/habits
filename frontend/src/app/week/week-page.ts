import { DatePipe, formatDate } from "@angular/common";
import { Component, computed, inject, LOCALE_ID, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Cadence } from "../habits/habit";
import { weekDayLabel, weekSummaryLabel } from "../habits/habit-labels";
import { HabitStore } from "../habits/habit-store";
import { contains, periodAfter, periodBefore, periodContaining } from "../habits/period";
import { WeekDay, weekRows, WeekSummary } from "../habits/week";
import { DashboardHeader } from "../shared/dashboard-header";
import { dashboardHistory } from "../shared/dashboard-history";
import { ProgressRing } from "../shared/progress-ring";

/** Each habit over a week, Monday to Sunday: today's week first, then the weeks before. */
@Component({
    selector: "app-week-page",
    imports: [DashboardHeader, DatePipe, ProgressRing, RouterLink],
    templateUrl: "./week-page.html",
    styleUrl: "./week-page.scss",
})
export class WeekPage {
    protected readonly store = inject(HabitStore);
    private readonly locale = inject(LOCALE_ID);

    protected readonly week = signal(periodContaining("WEEKLY", this.store.day()));
    protected readonly history = dashboardHistory(this.week);
    protected readonly isThisWeek = computed(() => contains(this.week(), this.store.day()));
    protected readonly rows = computed(() => {
        const history = this.history.value();
        return history && weekRows(history, this.week(), this.store.day());
    });

    /** "7 – 13 décembre", "30 novembre – 6 décembre", with the year when it is not this one. */
    protected readonly title = computed(() => {
        const { start, end } = this.week();
        const year = (day: string) => day.slice(0, 4);
        const month = (day: string) => day.slice(0, 7);
        const endFormat = year(end) === year(this.store.day()) ? "d MMMM" : "d MMMM y";
        const startFormat =
            month(start) === month(end) ? "d" : year(start) === year(end) ? "d MMMM" : "d MMMM y";
        return `${this.format(start, startFormat)} – ${this.format(end, endFormat)}`;
    });

    protected previousWeek(): void {
        this.week.update((week) => periodBefore("WEEKLY", week));
    }

    protected nextWeek(): void {
        this.week.update((week) => periodAfter("WEEKLY", week));
    }

    /** For screen readers: "lundi 7 décembre : 2 sur 3". */
    protected dayLabel(cadence: Cadence, day: WeekDay): string {
        return `${this.format(day.date, "EEEE d MMMM")}\u00a0: ${weekDayLabel(cadence, day)}`;
    }

    protected summaryLabel(cadence: Cadence, summary: WeekSummary): string {
        return weekSummaryLabel(cadence, summary);
    }

    private format(day: string, format: string): string {
        return formatDate(day, format, this.locale);
    }
}
