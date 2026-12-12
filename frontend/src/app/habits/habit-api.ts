import { httpResource } from "@angular/common/http";
import { Injectable, Signal } from "@angular/core";
import { DayOverview } from "./habit";

/**
 * Calls to the backend's habit API.
 * URLs are relative: in development, `ng serve` forwards `/api` to the backend (proxy.conf.json).
 */
@Injectable({ providedIn: "root" })
export class HabitApi {
    /**
     * Every habit with its progress on a day. The request is sent again whenever the day changes.
     * Like `inject()`, it must be called while a component is being created, e.g. in a field.
     */
    dayOverview(day: Signal<string>) {
        return httpResource<DayOverview>(() => `/api/days/${day()}`);
    }
}
