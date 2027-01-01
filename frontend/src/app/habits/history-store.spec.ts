import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { dayOverview } from "./day-overview";
import { History, HabitProgress } from "./habit";
import { HabitStore } from "./habit-store";
import { HistoryStore } from "./history-store";
import { Period, periodBefore } from "./period";
import {
    dailyHabit,
    habitHistory,
    periodSummary,
    settle,
    TEST_DAY,
    TEST_WEEK,
    weekHistory,
} from "./testing";

describe("HistoryStore", () => {
    let localStore: LocalStore;
    let backend: HttpTestingController;
    let auth: FakeAuth;

    // Drink water, 3 times a day: 2 today on the phone, 1 when the server answered.
    const water = dailyHabit("Drink water", 2, 3);
    const serverWeek = weekHistory(
        habitHistory(water, { "2026-12-11": 3, [TEST_DAY]: 1 }, [
            periodSummary("2026-12-11", "2026-12-11", 3, 3),
            periodSummary(TEST_DAY, TEST_DAY, 1, 3),
            periodSummary("2026-12-13", "2026-12-13", 0, 3),
        ]),
    );

    beforeEach(() => {
        // Only the clock is faked: Saturday 12 December 2026, 9:00 on the phone.
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(2026, 11, 12, 9, 0));
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: LocalStore, useClass: MemoryStore },
                { provide: Auth, useClass: FakeAuth },
            ],
        });
        localStore = TestBed.inject(LocalStore);
        backend = TestBed.inject(HttpTestingController);
        auth = TestBed.inject(Auth) as FakeAuth;
    });

    afterEach(() => {
        // First: if verify() fails, the fake clock must not leak into the next tests.
        vi.useRealTimers();
        backend.verify(); // no unexpected request
    });

    /** Starts the stores, with these habits known for today. */
    async function startWith(...habits: HabitProgress[]): Promise<HistoryStore> {
        const habitStore = TestBed.inject(HabitStore);
        const refreshed = habitStore.refresh();
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, habits));
        await refreshed;
        const store = TestBed.inject(HistoryStore);
        await settle();
        return store;
    }

    function urlOf({ start, end }: Period): string {
        return `/api/history?from=${start}&to=${end}`;
    }

    async function refreshWith(store: HistoryStore, history: History): Promise<void> {
        const range = { start: history.from, end: history.to };
        const refreshed = store.refresh(range);
        await settle();
        backend.expectOne(urlOf(range)).flush(history);
        await refreshed;
    }

    function todayOf(store: HistoryStore): number | undefined {
        return store.historyDuring(TEST_WEEK)?.habits[0].days.find(({ date }) => date === TEST_DAY)
            ?.done;
    }

    it("knows nothing before the server's answer", async () => {
        const store = await startWith(water);

        expect(store.historyDuring(TEST_WEEK)).toBeUndefined();
        expect(store.stateOf(TEST_WEEK)).toBe("idle");
    });

    it("shows the server's answer, with today's check-ins as the phone knows them", async () => {
        const store = await startWith(water);

        await refreshWith(store, serverWeek);

        expect(store.historyDuring(TEST_WEEK)?.habits[0].days).toEqual([
            { date: "2026-12-11", done: 3 },
            { date: TEST_DAY, done: 2 },
        ]);
        expect(store.stateOf(TEST_WEEK)).toBe("done");
    });

    it("shows a check-in at once, before the server has it", async () => {
        const store = await startWith(water);
        await refreshWith(store, serverWeek);

        TestBed.inject(HabitStore).checkIn(water.id);

        expect(todayOf(store)).toBe(3);
        backend.expectOne({ method: "PUT" }).flush({});
    });

    it("says when the server cannot be reached", async () => {
        const store = await startWith(water);

        const refreshed = store.refresh(TEST_WEEK);
        await settle();
        backend.expectOne(urlOf(TEST_WEEK)).error(new ProgressEvent("error"));
        await refreshed;

        expect(store.stateOf(TEST_WEEK)).toBe("failed");
        expect(store.historyDuring(TEST_WEEK)).toBeUndefined();
    });

    it("keeps each range apart", async () => {
        const store = await startWith(water);
        const lastWeek = periodBefore("WEEKLY", TEST_WEEK);

        await refreshWith(store, serverWeek);

        expect(store.historyDuring(lastWeek)).toBeUndefined();
        expect(store.stateOf(lastWeek)).toBe("idle");
    });

    describe("on the phone", () => {
        it("shows the answer saved by the previous visit before the server answers", async () => {
            await localStore.set("history", [
                { key: "2026-12-07/2026-12-13", history: serverWeek },
            ]);
            const store = await startWith(water);

            const refreshed = store.refresh(TEST_WEEK);
            await settle();

            expect(todayOf(store)).toBe(2);
            backend.expectOne(urlOf(TEST_WEEK)).error(new ProgressEvent("error"));
            await refreshed;
            expect(todayOf(store)).toBe(2);
        });

        it("keeps the twelve latest answers, for the next visit", async () => {
            const store = await startWith(water);
            let week = TEST_WEEK;
            for (let count = 0; count < 13; count++) {
                await refreshWith(store, { ...serverWeek, from: week.start, to: week.end });
                week = periodBefore("WEEKLY", week);
            }

            const saved = await localStore.get<{ key: string }[]>("history");

            expect(saved).toHaveLength(12);
            expect(saved?.map(({ key }) => key)).not.toContain("2026-12-07/2026-12-13");
            expect(store.historyDuring(TEST_WEEK)).toBeUndefined();
        });
    });

    describe("once a habit is deleted", () => {
        const piano = dailyHabit("Piano", 1, 1);
        const week = weekHistory(
            ...serverWeek.habits,
            habitHistory(piano, { [TEST_DAY]: 1 }, [periodSummary(TEST_DAY, TEST_DAY, 1, 1)]),
        );

        it("forgets what it did, in memory and on the phone, and keeps the others", async () => {
            const store = await startWith(water, piano);
            await refreshWith(store, week);

            await store.forgetHabit(piano.id);

            const saved = await localStore.get<{ history: History }[]>("history");
            expect(saved?.[0].history.habits.map(({ name }) => name)).toEqual(["Drink water"]);
            expect(todayOf(store)).toBe(2);
        });

        it("forgets it in the answers of the previous visit too", async () => {
            await localStore.set("history", [{ key: "2026-12-07/2026-12-13", history: week }]);

            await TestBed.inject(HistoryStore).forgetHabit(piano.id);

            const saved = await localStore.get<{ history: History }[]>("history");
            expect(saved?.[0].history.habits.map(({ name }) => name)).toEqual(["Drink water"]);
        });
    });

    describe("signing out", () => {
        async function signOutAndBackIn(): Promise<void> {
            await auth.signOut();
            await settle();
            await auth.signIn(FakeAuth.email, FakeAuth.password);
            const refreshed = TestBed.inject(HabitStore).refresh();
            backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [water]));
            await refreshed;
        }

        it("forgets every answer", async () => {
            const store = await startWith(water);
            await refreshWith(store, serverWeek);

            await signOutAndBackIn();

            expect(store.historyDuring(TEST_WEEK)).toBeUndefined();
            expect(store.stateOf(TEST_WEEK)).toBe("idle");
            expect(await localStore.get("history")).toBeUndefined();
        });

        it("does not show the answers saved on the phone by the user who left", async () => {
            await localStore.set("history", [
                { key: "2026-12-07/2026-12-13", history: serverWeek },
            ]);
            await auth.signOut();

            const store = TestBed.inject(HistoryStore);
            TestBed.tick(); // runs the effects that forget
            await settle();
            await signOutAndBackIn();

            expect(store.historyDuring(TEST_WEEK)).toBeUndefined();
        });

        it("ignores an answer asked for before", async () => {
            const store = await startWith(water);
            const refreshed = store.refresh(TEST_WEEK);
            await settle();
            const request = backend.expectOne(urlOf(TEST_WEEK));

            await signOutAndBackIn();
            request.flush(serverWeek);
            await refreshed;

            expect(store.historyDuring(TEST_WEEK)).toBeUndefined();
        });
    });
});
