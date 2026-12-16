import { DatePipe, formatDate } from "@angular/common";
import { Component, computed, inject, LOCALE_ID, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import {
    CalendarDay,
    CalendarMonth,
    calendarMonths,
    CalendarSummary,
    calendarSummary,
    completionLevel,
    hasDailyHabits,
    PeriodCell,
    PeriodRow,
    periodRows,
    PeriodRowSummary,
} from "../habits/calendar";
import { Cadence } from "../habits/habit";
import {
    calendarMonthLabel,
    calendarSummaryLabel,
    periodCellLabel,
    periodRowSummaryLabel,
} from "../habits/habit-labels";
import { HabitStore } from "../habits/habit-store";
import { daysIn, periodContaining, wholeYear, yearOf } from "../habits/period";
import { CompletionLegend } from "../shared/completion-legend";
import { DashboardHeader } from "../shared/dashboard-header";
import { dashboardHistory } from "../shared/dashboard-history";

/**
 * A year: a small calendar per month, each day coloured by how much of the daily habits was done,
 * then each weekly or monthly habit apart, a square per week or per month.
 */
@Component({
    selector: "app-year-page",
    imports: [CompletionLegend, DashboardHeader, DatePipe, RouterLink],
    templateUrl: "./year-page.html",
    styleUrl: "./year-page.scss",
})
export class YearPage {
    protected readonly store = inject(HabitStore);
    private readonly locale = inject(LOCALE_ID);

    protected readonly year = signal(yearOf(this.store.day()));
    private readonly range = computed(() => wholeYear(this.year()));
    protected readonly history = dashboardHistory(this.range);
    protected readonly isThisYear = computed(() => this.year() === yearOf(this.store.day()));

    /** What the year shows. Undefined until the server's answer and the habits are known. */
    protected readonly view = computed(() => {
        const history = this.history.value();
        if (history === undefined) {
            return undefined;
        }
        const months = calendarMonths(history, this.range(), this.store.day());
        return {
            hasHabits: history.habits.length > 0,
            months: hasDailyHabits(history) ? months : undefined,
            summary: calendarSummary(months.flatMap(({ days }) => days)),
            rows: periodRows(history, this.range(), this.store.day()),
        };
    });

    protected previousYear(): void {
        this.year.update((year) => year - 1);
    }

    protected nextYear(): void {
        this.year.update((year) => year + 1);
    }

    /** The column of the month's first day, from 1 (Monday) to 7 (Sunday). */
    protected firstColumn({ start }: CalendarMonth): number {
        return daysIn(periodContaining("WEEKLY", start)).indexOf(start) + 1;
    }

    /** The class that colours a day: its level when followed, else future or untracked. */
    protected levelOfDay({ state, completed, followed }: CalendarDay): string {
        return state === "followed" ? completionLevel(completed, followed) : state;
    }

    /** The class that colours a week or a month: its level when followed, else future or untracked. */
    protected levelOfPeriod({ state, done, target }: PeriodCell): string {
        return state === "followed" ? completionLevel(done, target) : state;
    }

    /** For screen readers: "janvier : toutes les habitudes quotidiennes faites 20 jours sur 31". */
    protected monthLabel(month: CalendarMonth): string {
        return `${this.format(month.start, "MMMM")}\u00a0: ${calendarMonthLabel(month)}`;
    }

    protected summaryLabel(summary: CalendarSummary): string {
        return calendarSummaryLabel(summary);
    }

    protected rowSummaryLabel(row: PeriodRow, summary: PeriodRowSummary): string {
        return periodRowSummaryLabel(row, summary);
    }

    /** For screen readers: "Semaine du 5 janvier : 1 sur 2", "janvier : 2 sur 4". */
    protected periodLabel(cadence: Cadence, period: PeriodCell): string {
        // The first week may start in the year before: then its year is said too.
        const dayFormat = yearOf(period.start) === this.year() ? "d MMMM" : "d MMMM y";
        const name =
            cadence === "WEEKLY"
                ? `Semaine du ${this.format(period.start, dayFormat)}`
                : this.format(period.start, "MMMM");
        return `${name}\u00a0: ${periodCellLabel(period)}`;
    }

    private format(day: string, format: string): string {
        return formatDate(day, format, this.locale);
    }
}
