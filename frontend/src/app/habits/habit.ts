// JSON shapes of the habit API, as sent by the backend's DTOs (adapter/in/web).
// Dates are ISO days: "2026-12-12".

export type Cadence = "DAILY" | "WEEKLY" | "MONTHLY";

/** How often a habit should be done, e.g. 3 times a day: { times: 3, cadence: "DAILY" }. */
export interface Frequency {
    readonly times: number;
    readonly cadence: Cadence;
}

/** Check-ins of a habit over the period that contains the requested day. */
export interface Progress {
    readonly done: number;
    readonly target: number;
    readonly completed: boolean;
    readonly periodStart: string;
    readonly periodEnd: string;
}

/** A habit with its progress: one line of the "Today" screen. */
export interface HabitProgress {
    readonly id: string;
    readonly name: string;
    readonly frequency: Frequency;
    readonly progress: Progress;
}

/** Answer of GET /api/days/{date}: every habit with its progress, sorted by name. */
export interface DayOverview {
    readonly date: string;
    readonly habits: readonly HabitProgress[];
}
