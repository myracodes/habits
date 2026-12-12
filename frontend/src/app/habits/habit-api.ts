import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { firstValueFrom } from "rxjs";
import { CheckIn, DayOverview, Habit, SaveHabitRequest } from "./habit";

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
