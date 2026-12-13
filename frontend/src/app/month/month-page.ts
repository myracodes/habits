import { DatePipe, formatDate } from "@angular/common";
import {
    Component,
    computed,
    effect,
    inject,
    LOCALE_ID,
    OnInit,
    signal,
    untracked,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { Cadence } from "../habits/habit";
import {
    calendarDayLabel,
    calendarSummaryLabel,
    periodCellLabel,
    periodRowSummaryLabel,
} from "../habits/habit-labels";
import { HabitStore } from "../habits/habit-store";
import { HistoryStore } from "../habits/history-store";
import {
    CalendarDay,
    calendarDays,
    CalendarSummary,
    calendarSummary,
    completionLevel,
    PeriodCell,
    PeriodRow,
    periodRows,
    PeriodRowSummary,
} from "../habits/month";
import { contains, daysIn, periodAfter, periodBefore, periodContaining } from "../habits/period";
import { ProgressRing } from "../shared/progress-ring";

/**
 * A month: a calendar coloured by how much of the daily habits was done each day, then each
 * weekly or monthly habit apart, as one day does not tell whether their week or month succeeds.
 */
@Component({
    selector: "app-month-page",
    imports: [DatePipe, ProgressRing, RouterLink],
    templateUrl: "./month-page.html",
    styleUrl: "./month-page.scss",
})
export class MonthPage implements OnInit {
    protected readonly store = inject(HabitStore);
    private readonly histories = inject(HistoryStore);
    private readonly locale = inject(LOCALE_ID);

    protected readonly month = signal(periodContaining("MONTHLY", this.store.day()));
    protected readonly isThisMonth = computed(() => contains(this.month(), this.store.day()));
    protected readonly state = computed(() => this.histories.stateOf(this.month()));
    protected readonly title = computed(() => this.format(this.month().start, "MMMM y"));

    /** What the month shows. Undefined until the server's answer and the habits are known. */
    protected readonly view = computed(() => {
        const history = this.histories.historyDuring(this.month());
        if (history === undefined) {
            return undefined;
        }
        const days = calendarDays(history, this.month(), this.store.day());
        const hasDailyHabits = history.habits.some(
            ({ frequency }) => frequency.cadence === "DAILY",
        );
        return {
            hasHabits: history.habits.length > 0,
            // No calendar without a daily habit: it would only show empty days.
            days: hasDailyHabits ? days : undefined,
            summary: calendarSummary(days),
            rows: periodRows(history, this.month(), this.store.day()),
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

    constructor() {
        // Each month shown is asked to the server; meanwhile, its answer saved on the phone is shown.
        effect(() => {
            const month = this.month();
            untracked(() => void this.histories.refresh(month));
        });
    }

    ngOnInit(): void {
        // Opened from its address: the habits may not be known on the phone yet.
        if (this.store.overview() === undefined) {
            void this.store.refresh();
        }
    }

    protected previousMonth(): void {
        this.month.update((month) => periodBefore("MONTHLY", month));
    }

    protected nextMonth(): void {
        this.month.update((month) => periodAfter("MONTHLY", month));
    }

    protected tryAgain(): void {
        void this.histories.refresh(this.month());
        if (this.store.overview() === undefined) {
            void this.store.refresh();
        }
    }

    /** The class that colours the day: its level when followed, else future or untracked. */
    protected levelOf(day: CalendarDay): string {
        return day.state === "followed" ? completionLevel(day) : day.state;
    }

    /** For screen readers: "Tuesday 1 December: 2 of 3 daily habits done". */
    protected dayLabel(day: CalendarDay): string {
        return `${this.format(day.date, "EEEE d MMMM")}: ${calendarDayLabel(day)}`;
    }

    protected summaryLabel(summary: CalendarSummary): string {
        return calendarSummaryLabel(summary);
    }

    protected rowSummaryLabel(row: PeriodRow, summary: PeriodRowSummary): string {
        return periodRowSummaryLabel(row, summary);
    }

    /** Under a period: "30 Nov" for a week, "December" for a month. */
    protected periodName(cadence: Cadence, { start }: PeriodCell): string {
        return this.format(start, cadence === "WEEKLY" ? "d MMM" : "MMMM");
    }

    /** For screen readers: "Week of 30 November: 1 of 2", "December: 2 of 4". */
    protected periodLabel(cadence: Cadence, period: PeriodCell): string {
        const name =
            cadence === "WEEKLY"
                ? `Week of ${this.format(period.start, "d MMMM")}`
                : this.format(period.start, "MMMM");
        return `${name}: ${periodCellLabel(period)}`;
    }

    private format(day: string, format: string): string {
        return formatDate(day, format, this.locale);
    }
}
