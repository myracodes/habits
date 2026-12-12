import { HttpClient, httpResource } from "@angular/common/http";
import { inject, Injectable, Signal } from "@angular/core";
import { firstValueFrom } from "rxjs";
import { CheckIn, DayOverview, Habit, SaveHabitRequest } from "./habit";

/**
 * Calls to the backend's habit API.
 * URLs are relative: in development, `ng serve` forwards `/api` to the backend (proxy.conf.json).
 *
 * Reads are resources: signals that follow their parameters. Like `inject()`, they must be created
 * while a component is being created, e.g. in a field. Writes return a promise: one answer, awaited.
 */
@Injectable({ providedIn: "root" })
export class HabitApi {
    private readonly http = inject(HttpClient);

    /** Every habit with its progress on a day. The request is sent again whenever the day changes. */
    dayOverview(day: Signal<string>) {
        return httpResource<DayOverview>(() => `/api/days/${day()}`);
    }

    /** One habit. Nothing is requested while the id is undefined, e.g. for a new habit. */
    habit(id: Signal<string | undefined>) {
        return httpResource<Habit>(() => {
            const habitId = id();
            return habitId === undefined ? undefined : `/api/habits/${habitId}`;
        });
    }

    saveHabit(id: string, request: SaveHabitRequest): Promise<Habit> {
        return firstValueFrom(this.http.put<Habit>(`/api/habits/${id}`, request));
    }

    deleteHabit(id: string): Promise<void> {
        return firstValueFrom(this.http.delete<void>(`/api/habits/${id}`));
    }

    checkIn({ id, habitId, date }: CheckIn): Promise<CheckIn> {
        return firstValueFrom(this.http.put<CheckIn>(`/api/check-ins/${id}`, { habitId, date }));
    }

    undoCheckIn(id: string): Promise<void> {
        return firstValueFrom(this.http.delete<void>(`/api/check-ins/${id}`));
    }
}
