import { DatePipe } from "@angular/common";
import { Component, computed, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Cadence } from "../habits/habit";
import {
    calendarDayLabel,
    calendarSummaryLabel,
    PAUSE_LETTERS,
    periodCellLabel,
    periodRowSummaryLabel,
} from "../habits/habit-labels";
import { HabitStore } from "../habits/habit-store";
import {
    CalendarDay,
    calendarDays,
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
import { contains, daysIn, periodAfter, periodBefore, periodContaining } from "../habits/period";
import { CompletionLegend } from "../shared/completion-legend";
import { DashboardHeader } from "../shared/dashboard-header";
import { formatFrenchDate } from "../shared/locale";
import { dashboardHistory } from "../shared/dashboard-history";
import { ProgressRing } from "../shared/progress-ring";

/**
 * A month: a calendar coloured by how much of the daily habits was done each day, then each
 * weekly, monthly or yearly habit apart, as one day does not tell whether their period succeeds.
 */
@Component({
    selector: "app-month-page",
    imports: [CompletionLegend, DashboardHeader, DatePipe, ProgressRing, RouterLink],
    templateUrl: "./month-page.html",
    styleUrl: "./month-page.scss",
})
export class MonthPage {
    protected readonly store = inject(HabitStore);

    protected readonly month = signal(periodContaining("MONTHLY", this.store.day()));
    protected readonly history = dashboardHistory(this.month);
    protected readonly isThisMonth = computed(() => contains(this.month(), this.store.day()));
    protected readonly title = computed(() => this.format(this.month().start, "MMMM y"));

    /** What the month shows. Undefined until the server's answer and the habits are known. */
    protected readonly view = computed(() => {
        const history = this.history.value();
        if (history === undefined) {
            return undefined;
        }
        const today = this.store.day();
        const pauses = this.store.pauses();
        const days = calendarDays(history, this.month(), today, pauses);
        return {
            hasHabits: history.habits.length > 0,
            days: hasDailyHabits(history) ? days : undefined,
            summary: calendarSummary(days),
            rows: periodRows(history, this.month(), today, pauses),
        };
    });

    /** The week of the first day, Monday to Sunday: the letters above the columns. */
    protected readonly weekdays = computed(() =>
        daysIn(periodContaining("WEEKLY", this.month().start)),
    );
    /** The column of the first day, from 1 (Monday) to 7 (Sunday). */
    protected readonly firstColumn = computed(
        () => this.weekdays().indexOf(this.month().start) + 1,
    );

    protected previousMonth(): void {
        this.month.update((month) => periodBefore("MONTHLY", month));
    }

    protected nextMonth(): void {
        this.month.update((month) => periodAfter("MONTHLY", month));
    }

    /** The classes that colour a day, a week, a month or a year. */
    protected levelOfDay(day: CalendarDay): string {
        return levelOfDay(day, this.store.day());
    }
    protected readonly levelOfPeriod = levelOfPeriod;
    protected readonly pauseLetters = PAUSE_LETTERS;

    /** For screen readers: "mardi 1 décembre : 2 habitudes quotidiennes faites sur 3". */
    protected dayLabel(day: CalendarDay): string {
        return `${this.format(day.date, "EEEE d MMMM")}\u00a0: ${calendarDayLabel(day)}`;
    }

    protected summaryLabel(summary: CalendarSummary): string {
        return calendarSummaryLabel(summary);
    }

    protected rowSummaryLabel(row: PeriodRow, summary: PeriodRowSummary): string {
        return periodRowSummaryLabel(row, summary);
    }

    /** Under a period: "30 nov." for a week, "décembre" for a month, "2026" for a year. */
    protected periodName(cadence: Cadence, { start }: PeriodCell): string {
        switch (cadence) {
            case "WEEKLY":
                return this.format(start, "d MMM");
            case "YEARLY":
                return this.format(start, "y");
            default:
                return this.format(start, "MMMM");
        }
    }

    /** For screen readers: "Semaine du 30 novembre : 1 sur 2", "décembre : 2 sur 4", "2026 : 1 sur 1". */
    protected periodLabel(cadence: Cadence, period: PeriodCell): string {
        const name =
            cadence === "WEEKLY"
                ? `Semaine du ${this.format(period.start, "d MMMM")}`
                : this.periodName(cadence, period);
        return `${name}\u00a0: ${periodCellLabel(period)}`;
    }

    private format(day: string, format: string): string {
        return formatFrenchDate(day, format);
    }
}
