import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { firstValueFrom } from "rxjs";
import { API_URL } from "../shared/api-url";
import {
    ArchiveHabitRequest,
    Category,
    CheckIn,
    DayOverview,
    Habit,
    History,
    Pause,
    Preferences,
    SaveCategoryRequest,
    SaveHabitRequest,
    SavePauseRequest,
} from "./habit";
import { Period } from "./period";

/**
 * Calls to the backend's habit API.
 * The API's address depends on the build (see API_URL).
 * Each call returns a promise: one answer, awaited. The outbox and the store decide when to call.
 */
@Injectable({ providedIn: "root" })
export class HabitApi {
    private readonly http = inject(HttpClient);
    private readonly api = inject(API_URL);

    /** Every habit with its progress on a day, and the check-ins of its current period. */
    dayOverview(day: string): Promise<DayOverview> {
        return firstValueFrom(this.http.get<DayOverview>(this.url(`days/${day}`)));
    }

    /** What each habit did from the first day of the period to the last one, at most a year. */
    history({ start, end }: Period): Promise<History> {
        return firstValueFrom(
            this.http.get<History>(this.url("history"), { params: { from: start, to: end } }),
        );
    }

    saveHabit(id: string, request: SaveHabitRequest): Promise<Habit> {
        return firstValueFrom(this.http.put<Habit>(this.url(`habits/${id}`), request));
    }

    deleteHabit(id: string): Promise<void> {
        return firstValueFrom(this.http.delete<void>(this.url(`habits/${id}`)));
    }

    archiveHabit(id: string, request: ArchiveHabitRequest): Promise<Habit> {
        return firstValueFrom(this.http.put<Habit>(this.url(`habits/${id}/archive`), request));
    }

    restoreHabit(id: string): Promise<void> {
        return firstValueFrom(this.http.delete<void>(this.url(`habits/${id}/archive`)));
    }

    checkIn({ id, habitId, date }: CheckIn): Promise<CheckIn> {
        return firstValueFrom(
            this.http.put<CheckIn>(this.url(`check-ins/${id}`), { habitId, date }),
        );
    }

    undoCheckIn(id: string): Promise<void> {
        return firstValueFrom(this.http.delete<void>(this.url(`check-ins/${id}`)));
    }

    saveCategory(id: string, request: SaveCategoryRequest): Promise<Category> {
        return firstValueFrom(this.http.put<Category>(this.url(`categories/${id}`), request));
    }

    deleteCategory(id: string): Promise<void> {
        return firstValueFrom(this.http.delete<void>(this.url(`categories/${id}`)));
    }

    savePause(id: string, request: SavePauseRequest): Promise<Pause> {
        return firstValueFrom(this.http.put<Pause>(this.url(`pauses/${id}`), request));
    }

    deletePause(id: string): Promise<void> {
        return firstValueFrom(this.http.delete<void>(this.url(`pauses/${id}`)));
    }

    savePreferences(preferences: Preferences): Promise<Preferences> {
        return firstValueFrom(this.http.put<Preferences>(this.url("preferences"), preferences));
    }

    /** Deletes the signed-in user's account and all their data, for good. */
    deleteAccount(): Promise<void> {
        return firstValueFrom(this.http.delete<void>(this.url("account")));
    }

    private url(path: string): string {
        return `${this.api}/api/${path}`;
    }
}
