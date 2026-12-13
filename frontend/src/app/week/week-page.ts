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
import { weekDayLabel, weekSummaryLabel } from "../habits/habit-labels";
import { HabitStore } from "../habits/habit-store";
import { HistoryStore } from "../habits/history-store";
import { contains, periodAfter, periodBefore, periodContaining } from "../habits/period";
import { WeekDay, weekRows, WeekSummary } from "../habits/week";
import { ProgressRing } from "../shared/progress-ring";

/** Each habit over a week, Monday to Sunday: today's week first, then the weeks before. */
@Component({
    selector: "app-week-page",
    imports: [DatePipe, ProgressRing, RouterLink],
    templateUrl: "./week-page.html",
    styleUrl: "./week-page.scss",
})
export class WeekPage implements OnInit {
    protected readonly store = inject(HabitStore);
    private readonly histories = inject(HistoryStore);
    private readonly locale = inject(LOCALE_ID);

    protected readonly week = signal(periodContaining("WEEKLY", this.store.day()));
    protected readonly isThisWeek = computed(() => contains(this.week(), this.store.day()));
    protected readonly rows = computed(() => {
        const history = this.histories.historyDuring(this.week());
        return history && weekRows(history, this.week(), this.store.day());
    });
    protected readonly state = computed(() => this.histories.stateOf(this.week()));

    /** "7 – 13 December", "30 November – 6 December", with the year when it is not this one. */
    protected readonly title = computed(() => {
        const { start, end } = this.week();
        const year = (day: string) => day.slice(0, 4);
        const month = (day: string) => day.slice(0, 7);
        const endFormat = year(end) === year(this.store.day()) ? "d MMMM" : "d MMMM y";
        const startFormat =
            month(start) === month(end) ? "d" : year(start) === year(end) ? "d MMMM" : "d MMMM y";
        return `${this.format(start, startFormat)} – ${this.format(end, endFormat)}`;
    });

    constructor() {
        // Each week shown is asked to the server; meanwhile, its answer saved on the phone is shown.
        effect(() => {
            const week = this.week();
            untracked(() => void this.histories.refresh(week));
        });
    }

    ngOnInit(): void {
        // Opened from its address: the habits may not be known on the phone yet.
        if (this.store.overview() === undefined) {
            void this.store.refresh();
        }
    }

    protected previousWeek(): void {
        this.week.update((week) => periodBefore("WEEKLY", week));
    }

    protected nextWeek(): void {
        this.week.update((week) => periodAfter("WEEKLY", week));
    }

    protected tryAgain(): void {
        void this.histories.refresh(this.week());
        if (this.store.overview() === undefined) {
            void this.store.refresh();
        }
    }

    /** For screen readers: "Monday 7 December: 2 of 3". */
    protected dayLabel(cadence: Cadence, day: WeekDay): string {
        return `${this.format(day.date, "EEEE d MMMM")}: ${weekDayLabel(cadence, day)}`;
    }

    protected summaryLabel(cadence: Cadence, summary: WeekSummary): string {
        return weekSummaryLabel(cadence, summary);
    }

    private format(day: string, format: string): string {
        return formatDate(day, format, this.locale);
    }
}
