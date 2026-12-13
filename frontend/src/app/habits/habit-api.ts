import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { firstValueFrom } from "rxjs";
import { CheckIn, DayOverview, Habit, History, SaveHabitRequest } from "./habit";
import { Period } from "./period";

/**
 * Calls to the backend's habit API.
 * URLs are relative: in development, `ng serve` forwards `/api` to the backend (proxy.conf.json).
 * Each call returns a promise: one answer, awaited. The outbox and the store decide when to call.
 */
@Injectable({ providedIn: "root" })
export class HabitApi {
    private readonly http = inject(HttpClient);

    /** Every habit with its progress on a day, and the check-ins of its current period. */
    dayOverview(day: string): Promise<DayOverview> {
        return firstValueFrom(this.http.get<DayOverview>(`/api/days/${day}`));
    }

    /** What each habit did from the first day of the period to the last one, at most a year. */
    history({ start, end }: Period): Promise<History> {
        return firstValueFrom(
            this.http.get<History>("/api/history", { params: { from: start, to: end } }),
        );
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
