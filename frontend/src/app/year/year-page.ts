import { DatePipe } from "@angular/common";
import { Component, computed, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import {
    CalendarDay,
    CalendarMonth,
    calendarMonths,
    CalendarSummary,
    calendarSummary,
    hasDailyHabits,
    levelOfDay,
    levelOfPeriod,
    PeriodCell,
    PeriodRow,
    periodRows,
    PeriodRowSummary,
} from "../habits/calendar";
import { Cadence } from "../habits/habit";
import {
    calendarMonthLabel,
    calendarSummaryLabel,
    PAUSE_LETTERS,
    periodCellLabel,
    periodRowSummaryLabel,
} from "../habits/habit-labels";
import { HabitStore } from "../habits/habit-store";
import { daysIn, periodContaining, wholeYear, yearOf } from "../habits/period";
import { CompletionLegend } from "../shared/completion-legend";
import { DashboardHeader } from "../shared/dashboard-header";
import { formatFrenchDate } from "../shared/locale";
import { dashboardHistory } from "../shared/dashboard-history";

/**
 * A year: a small calendar per month, each day coloured by how much of the daily habits was done,
 * then each weekly, monthly or yearly habit apart, a square per week, per month or for the year.
 */
@Component({
    selector: "app-year-page",
    imports: [CompletionLegend, DashboardHeader, DatePipe, RouterLink],
    templateUrl: "./year-page.html",
    styleUrl: "./year-page.scss",
})
export class YearPage {
    protected readonly store = inject(HabitStore);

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
        const today = this.store.day();
        const pauses = this.store.pauses();
        const months = calendarMonths(history, this.range(), today, pauses);
        const days = months.flatMap((month) => month.days);
        return {
            hasHabits: history.habits.length > 0,
            months: hasDailyHabits(history) ? months : undefined,
            summary: calendarSummary(days),
            rows: periodRows(history, this.range(), today, pauses),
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

    /** The classes that colour a day, a week, a month or a year. */
    protected levelOfDay(day: CalendarDay): string {
        return levelOfDay(day, this.store.day());
    }
    protected readonly levelOfPeriod = levelOfPeriod;
    protected readonly pauseLetters = PAUSE_LETTERS;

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

    /** For screen readers: "Semaine du 5 janvier : 1 sur 2", "janvier : 2 sur 4", "2026 : 1 sur 1". */
    protected periodLabel(cadence: Cadence, period: PeriodCell): string {
        return `${this.periodName(cadence, period)}\u00a0: ${periodCellLabel(period)}`;
    }

    private periodName(cadence: Cadence, { start }: PeriodCell): string {
        switch (cadence) {
            case "WEEKLY":
                // The first week may start in the year before: then its year is said too.
                return yearOf(start) === this.year()
                    ? `Semaine du ${this.format(start, "d MMMM")}`
                    : `Semaine du ${this.format(start, "d MMMM y")}`;
            case "YEARLY":
                return this.format(start, "y");
            default:
                return this.format(start, "MMMM");
        }
    }

    private format(day: string, format: string): string {
        return formatFrenchDate(day, format);
    }
}
