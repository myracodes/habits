import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addDays, type Day } from "./days.ts";
import { demoIds } from "./ids.ts";
import { checkInsOn, DEMO_CATEGORIES, DEMO_HABITS } from "./scenario.ts";
import { type Api, seed } from "./seed.ts";

const TODAY: Day = "2026-12-22";
const DEMO_USER = "2b7e1f0a-5c3d-4e8f-9a1b-6c4d2e8f0a1b";
const { categoryId, checkInId, habitId } = demoIds(DEMO_USER);
const PIANO = habitId("piano");

/** The API's behaviour that matters here: idempotent writes, and no new check-in on an archived habit. */
class FakeApi implements Api {
    readonly categories = new Map<string, unknown>();
    readonly habits = new Map<string, { body: unknown; archivedOn: Day | null }>();
    readonly checkIns = new Map<string, { habitId: string; date: Day }>();
    readonly pauses = new Map<string, { reason: string; start: Day; end: Day }>();
    readonly deleted: string[] = [];
    preferences: unknown;

    async get<T>(path: string): Promise<T> {
        const habit = this.habits.get(this.id(path, /^\/api\/habits\/([^/]+)$/));
        assert.ok(habit, `GET ${path}: 404`);
        return { archivedOn: habit.archivedOn } as T;
    }

    async put(path: string, body: unknown): Promise<void> {
        if (path === "/api/preferences") {
            this.preferences = body;
        } else if (path.startsWith("/api/categories/")) {
            this.categories.set(this.id(path, /^\/api\/categories\/([^/]+)$/), body);
        } else if (path.startsWith("/api/pauses/")) {
            const id = this.id(path, /^\/api\/pauses\/([^/]+)$/);
            this.pauses.set(id, body as { reason: string; start: Day; end: Day });
        } else if (path.endsWith("/archive")) {
            const habit = this.habits.get(this.id(path, /^\/api\/habits\/([^/]+)\/archive$/))!;
            habit.archivedOn ??= (body as { day: Day }).day;
        } else if (path.startsWith("/api/habits/")) {
            const id = this.id(path, /^\/api\/habits\/([^/]+)$/);
            this.habits.set(id, { body, archivedOn: this.habits.get(id)?.archivedOn ?? null });
        } else {
            const id = this.id(path, /^\/api\/check-ins\/([^/]+)$/);
            const checkIn = body as { habitId: string; date: Day };
            assert.ok(
                this.checkIns.has(id) || !this.habits.get(checkIn.habitId)?.archivedOn,
                `PUT ${path}: 409`,
            );
            this.checkIns.set(id, checkIn);
        }
    }

    async delete(path: string): Promise<void> {
        this.deleted.push(path);
        if (path.startsWith("/api/check-ins/")) {
            this.checkIns.delete(this.id(path, /^\/api\/check-ins\/([^/]+)$/));
            return;
        }
        const habit = this.habits.get(this.id(path, /^\/api\/habits\/([^/]+)\/archive$/));
        if (habit) {
            habit.archivedOn = null;
        }
    }

    checkInsOf(habitKey: string): Day[] {
        return [...this.checkIns.values()]
            .filter((checkIn) => checkIn.habitId === habitId(habitKey))
            .map((checkIn) => checkIn.date);
    }

    private id(path: string, pattern: RegExp): string {
        const match = pattern.exec(path);
        assert.ok(match, `unexpected request: ${path}`);
        return match[1]!;
    }
}

describe("seed", () => {
    it("writes the categories and the habits, in their categories", async () => {
        const api = new FakeApi();

        await seed(api, DEMO_USER, TODAY, 7);

        assert.equal(api.categories.size, DEMO_CATEGORIES.length);
        assert.deepEqual(api.categories.get(categoryId("mind")), {
            name: "Esprit",
            colour: "PERIWINKLE",
            position: 1,
        });
        assert.equal(api.habits.size, DEMO_HABITS.length);
        assert.deepEqual(api.habits.get(habitId("meditate"))?.body, {
            name: "Méditer",
            frequency: { times: 1, cadence: "DAILY", days: DEMO_HABITS[1]!.frequency.days },
            categoryId: categoryId("mind"),
        });
        assert.equal(
            (api.habits.get(habitId("grandma"))?.body as { categoryId: unknown }).categoryId,
            null,
        );
    });

    it("checks in the followed habits on the days asked only", async () => {
        const api = new FakeApi();

        await seed(api, DEMO_USER, TODAY, 7);

        const days = [...api.checkIns.values()]
            .filter((checkIn) => checkIn.habitId !== PIANO)
            .map((checkIn) => checkIn.date);
        assert.ok(days.every((day) => day >= addDays(TODAY, -6) && day <= TODAY));
        assert.deepEqual(api.checkInsOf("meditate"), [
            "2026-12-16",
            "2026-12-17",
            "2026-12-18",
            "2026-12-19",
            "2026-12-20",
            "2026-12-21",
            "2026-12-22",
        ]);
    });

    it("sends the same check-ins on the next run, and only adds the new day", async () => {
        const api = new FakeApi();
        await seed(api, DEMO_USER, TODAY, 7);
        const first = new Set(api.checkIns.keys());

        await seed(api, DEMO_USER, TODAY, 7);
        assert.deepEqual(new Set(api.checkIns.keys()), first);

        await seed(api, DEMO_USER, addDays(TODAY, 1), 7);
        assert.ok([...first].every((id) => api.checkIns.has(id)));
        assert.ok(api.checkInsOf("meditate").includes(addDays(TODAY, 1)));
    });

    it("archives the piano two weeks ago, after its history, and keeps that day on later runs", async () => {
        const api = new FakeApi();

        await seed(api, DEMO_USER, TODAY, 7);
        await seed(api, DEMO_USER, addDays(TODAY, 30), 7);

        assert.equal(api.habits.get(PIANO)?.archivedOn, "2026-12-08");
        const days = api.checkInsOf("piano");
        assert.ok(days.length > 60);
        assert.ok(days.every((day) => day <= "2026-12-08"));
    });

    it("writes the pauses of the days asked, and those to come this year, once each", async () => {
        const api = new FakeApi();

        await seed(api, DEMO_USER, "2027-01-03", 7); // since 28 December
        await seed(api, DEMO_USER, "2027-01-04", 7);

        assert.deepEqual(
            [...api.pauses.values()],
            [
                { reason: "HOLIDAY", start: "2026-12-24", end: "2026-12-31" },
                { reason: "HOLIDAY", start: "2027-08-03", end: "2027-08-16" },
                { reason: "SICKNESS", start: "2027-11-17", end: "2027-11-18" },
                { reason: "HOLIDAY", start: "2027-12-24", end: "2027-12-31" },
            ],
        );
    });

    it("takes back what was sent for a day of pause that is now missed", async () => {
        const read = DEMO_HABITS.find(({ key }) => key === "read")!;
        const missed = ["2026-12-24", "2026-12-25", "2026-12-26"].find(
            (day) => checkInsOn(read, day, "2026-12-27") === 0,
        )!;
        const api = new FakeApi();
        const sentBefore = checkInId("read", missed, 1);
        api.checkIns.set(sentBefore, { habitId: habitId("read"), date: missed });

        await seed(api, DEMO_USER, "2026-12-27", 7);

        assert.ok(!api.checkIns.has(sentBefore));
        assert.ok(api.checkInsOf("meditate").includes(missed));
    });

    it("shows again the badges that a visitor hid", async () => {
        const api = new FakeApi();
        api.preferences = { badgesShown: false };

        await seed(api, DEMO_USER, TODAY, 7);

        assert.deepEqual(api.preferences, { badgesShown: true });
    });

    it("follows again a habit that a visitor archived", async () => {
        const api = new FakeApi();
        await seed(api, DEMO_USER, TODAY, 7);
        api.habits.get(habitId("read"))!.archivedOn = TODAY;

        await seed(api, DEMO_USER, addDays(TODAY, 1), 7);

        assert.equal(api.habits.get(habitId("read"))?.archivedOn, null);
        assert.ok(!api.deleted.includes(`/api/habits/${PIANO}/archive`));
    });
});
