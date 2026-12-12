import { DatePipe, DOCUMENT } from "@angular/common";
import { Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { CheckIn, HabitProgress } from "../habits/habit";
import { HabitApi } from "../habits/habit-api";
import { lastCheckIn, withCheckIn, withoutCheckIn } from "../habits/habit-progress";
import { Change, Outbox } from "../habits/outbox";
import { toLocalIsoDate } from "../shared/local-date";
import { HabitCard } from "./habit-card";

type HabitUpdate = (habit: HabitProgress) => HabitProgress;

/** The home screen: today's habits with their progress, to check them in. */
@Component({
    selector: "app-today-page",
    imports: [DatePipe, HabitCard, RouterLink],
    templateUrl: "./today-page.html",
    styleUrl: "./today-page.scss",
    host: { "(document:visibilitychange)": "refreshIfVisible()" },
})
export class TodayPage {
    private readonly document = inject(DOCUMENT);
    private readonly outbox = inject(Outbox);

    protected readonly today = signal(toLocalIsoDate(new Date()));
    protected readonly overview = inject(HabitApi).dayOverview(this.today);
    protected readonly editing = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    protected checkIn(habit: HabitProgress): void {
        // The day of the tap on the phone, not the day the server receives it.
        const checkIn: CheckIn = {
            id: crypto.randomUUID(),
            habitId: habit.id,
            date: toLocalIsoDate(new Date()),
        };
        this.applyChange(
            habit.id,
            { type: "checkIn", checkIn },
            {
                apply: (shown) => withCheckIn(shown, checkIn),
                revert: (shown) => withoutCheckIn(shown, checkIn.id),
                errorMessage: `Your check-in of “${habit.name}” could not be saved.`,
            },
        );
    }

    protected undo(habit: HabitProgress): void {
        const checkIn = lastCheckIn(habit);
        if (checkIn === undefined) {
            return;
        }
        this.applyChange(
            habit.id,
            { type: "undoCheckIn", checkIn },
            {
                apply: (shown) => withoutCheckIn(shown, checkIn.id),
                revert: (shown) => withCheckIn(shown, checkIn),
                errorMessage: `The check-in of “${habit.name}” could not be undone.`,
            },
        );
    }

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

    /**
     * Optimistic update: the change is shown at once, then sent to the server.
     * If the server refuses it or cannot be reached, the change is taken back.
     */
    private async applyChange(
        habitId: string,
        change: Change,
        {
            apply,
            revert,
            errorMessage,
        }: { apply: HabitUpdate; revert: HabitUpdate; errorMessage: string },
    ): Promise<void> {
        this.error.set(undefined);
        this.updateHabit(habitId, apply);
        try {
            await this.outbox.send(change);
        } catch {
            this.updateHabit(habitId, revert);
            this.error.set(`${errorMessage} Check your connection and try again.`);
        }
    }

    private updateHabit(habitId: string, update: HabitUpdate): void {
        if (!this.overview.hasValue()) {
            return;
        }
        // A resource's value is a writable signal: setting it shows local data until the next load.
        this.overview.value.update((overview) => ({
            ...overview,
            habits: overview.habits.map((habit) => (habit.id === habitId ? update(habit) : habit)),
        }));
    }
}
