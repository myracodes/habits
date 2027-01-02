/**
 * Writes the demo account's data through the API, as the app would: its preferences, categories,
 * habits and pauses, then the check-ins of the last days. Every write is idempotent, so running it
 * again only adds what is missing, and puts back what a visitor changed (a name, an undone check-in, an
 * archive, the badges hidden).
 */
import { addDays, type Day, daysFrom } from "./days.ts";
import { demoIds, type DemoIds } from "./ids.ts";
import {
    checkInsOn,
    DEMO_CATEGORIES,
    DEMO_HABITS,
    DEMO_PAUSES,
    type DemoHabit,
    isPaused,
} from "./scenario.ts";

/** The API, signed in as the demo user. Each call fails when the API refuses the request. */
export interface Api {
    get<T>(path: string): Promise<T>;
    put(path: string, body: unknown): Promise<void>;
    delete(path: string): Promise<void>;
}

/** The history kept for the archived habit, up to its archive. */
const ARCHIVED_HABIT_HISTORY_DAYS = 120;

/** Requests sent at the same time: faster than one by one, without crowding the small server. */
const PARALLEL_REQUESTS = 4;

export interface SeedReport {
    readonly checkIns: number;
}

/** Fills the `days` days up to `today`, today included, for the demo user whose id is `userId`. */
export async function seed(
    api: Api,
    userId: string,
    today: Day,
    days: number,
): Promise<SeedReport> {
    const ids = demoIds(userId);
    const { categoryId, habitId, pauseId } = ids;
    const firstDay = addDays(today, 1 - days);
    // The demo shows every feature: a visitor may have hidden the badges for the next ones.
    await api.put("/api/preferences", { badgesShown: true });
    for (const [position, category] of DEMO_CATEGORIES.entries()) {
        await api.put(`/api/categories/${categoryId(category.key)}`, {
            name: category.name,
            colour: category.colour,
            position,
        });
    }
    for (const habit of DEMO_HABITS) {
        await api.put(`/api/habits/${habitId(habit.key)}`, {
            name: habit.name,
            frequency: habit.frequency,
            categoryId: habit.category === undefined ? null : categoryId(habit.category),
        });
    }

    // Those of this year still to come too: the app shows them in advance.
    for (const year of new Set([firstDay, today].map((day) => day.slice(0, 4)))) {
        for (const { key, reason, from, to } of DEMO_PAUSES) {
            const pause = { reason, start: `${year}-${from}`, end: `${year}-${to}` };
            if (pause.end >= firstDay) {
                await api.put(`/api/pauses/${pauseId(key, year)}`, pause);
            }
        }
    }

    const followed = DEMO_HABITS.filter((habit) => habit.archivedDaysAgo === undefined);
    // A visitor may have archived one: it could not be checked in.
    for (const habit of followed) {
        await api.delete(`/api/habits/${habitId(habit.key)}/archive`);
    }
    const filledDays = daysFrom(firstDay, today);
    const checkIns = followed.flatMap((habit) => checkInsDuring(ids, habit, filledDays, today));
    // The account was filled before the demo had pauses: what they miss now may have been sent then.
    const missedOnPause = followed.flatMap((habit) =>
        missedDuring(ids, habit, filledDays.filter(isPaused), today),
    );

    // The archived habit gets its history once, before its archive: after it, no check-in is accepted.
    const archived = DEMO_HABITS.filter((habit) => habit.archivedDaysAgo !== undefined);
    const toArchive: { habit: DemoHabit; day: Day }[] = [];
    for (const habit of archived) {
        const saved = await api.get<{ archivedOn?: Day | null }>(
            `/api/habits/${habitId(habit.key)}`,
        );
        if (saved.archivedOn) {
            continue;
        }
        const archivedOn = addDays(today, -habit.archivedDaysAgo!);
        const history = daysFrom(addDays(archivedOn, 1 - ARCHIVED_HABIT_HISTORY_DAYS), archivedOn);
        checkIns.push(...checkInsDuring(ids, habit, history, today));
        toArchive.push({ habit, day: archivedOn });
    }

    await inParallel(missedOnPause, PARALLEL_REQUESTS, (checkInId) =>
        api.delete(`/api/check-ins/${checkInId}`),
    );
    await inParallel(checkIns, PARALLEL_REQUESTS, (checkIn) =>
        api.put(`/api/check-ins/${checkIn.id}`, { habitId: checkIn.habitId, date: checkIn.date }),
    );
    for (const { habit, day } of toArchive) {
        await api.put(`/api/habits/${habitId(habit.key)}/archive`, { day });
    }
    return { checkIns: checkIns.length };
}

interface CheckIn {
    readonly id: string;
    readonly habitId: string;
    readonly date: Day;
}

function checkInsDuring(
    { checkInId, habitId }: DemoIds,
    habit: DemoHabit,
    days: readonly Day[],
    today: Day,
): CheckIn[] {
    return days.flatMap((day) =>
        Array.from({ length: checkInsOn(habit, day, today) }, (_, index) => ({
            id: checkInId(habit.key, day, index + 1),
            habitId: habitId(habit.key),
            date: day,
        })),
    );
}

/** The ids the habit's missing check-ins would have on these days, up to its target. */
function missedDuring(
    { checkInId }: DemoIds,
    habit: DemoHabit,
    days: readonly Day[],
    today: Day,
): string[] {
    return days.flatMap((day) => {
        const done = checkInsOn(habit, day, today);
        return Array.from({ length: Math.max(habit.frequency.times - done, 0) }, (_, index) =>
            checkInId(habit.key, day, done + index + 1),
        );
    });
}

async function inParallel<T>(
    items: readonly T[],
    parallel: number,
    send: (item: T) => Promise<void>,
): Promise<void> {
    let next = 0;
    const worker = async () => {
        while (next < items.length) {
            await send(items[next++]!);
        }
    };
    await Promise.all(Array.from({ length: parallel }, worker));
}
