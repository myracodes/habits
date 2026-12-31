import { dayOverview, moveToDay } from "./day-overview";
import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { Category, DayOverview, HabitProgress } from "./habit";
import { HabitStore } from "./habit-store";
import { dailyHabit, pauseOver, settle, TEST_DAY, weeklyHabit } from "./testing";

describe("HabitStore", () => {
    const dayUrl = `/api/days/${TEST_DAY}`;
    const NO_CONTENT = { status: 204, statusText: "No Content" };

    let localStore: LocalStore;
    let backend: HttpTestingController;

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
    });

    afterEach(() => {
        // First: if verify() fails, the fake clock must not leak into the next tests.
        vi.useRealTimers();
        backend.verify(); // no unexpected request
    });

    async function startStore(): Promise<HabitStore> {
        const store = TestBed.inject(HabitStore);
        await settle();
        return store;
    }

    function overviewOf(...habits: HabitProgress[]): DayOverview {
        return dayOverview(TEST_DAY, habits);
    }

    async function refreshWith(store: HabitStore, overview: DayOverview): Promise<void> {
        const refreshed = store.refresh();
        backend.expectOne(`/api/days/${overview.date}`).flush(overview);
        await refreshed;
    }

    function doneOf(store: HabitStore, habitId: string): number | undefined {
        return store.habit(habitId)?.progress.done;
    }

    describe("showing the habits", () => {
        it("knows nothing before the first answer", async () => {
            const store = await startStore();

            expect(store.overview()).toBeUndefined();
            expect(store.refreshState()).toBe("idle");
        });

        it("shows the server's answer", async () => {
            const store = await startStore();
            const overview = overviewOf(dailyHabit("Drink water", 1, 3));

            await refreshWith(store, overview);

            expect(store.overview()).toEqual(overview);
            expect(store.refreshState()).toBe("done");
        });

        it("says when the server cannot be reached", async () => {
            const store = await startStore();

            const refreshed = store.refresh();
            backend.expectOne(dayUrl).error(new ProgressEvent("error"));
            await refreshed;

            expect(store.refreshState()).toBe("failed");
        });

        it("asks for the day again once the outbox reaches the server", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 1, 3);
            await refreshWith(store, overviewOf(water));
            const refreshed = store.refresh();
            backend.expectOne(dayUrl).error(new ProgressEvent("error"));
            await refreshed;

            store.checkIn(water.id);
            await settle();
            backend.expectOne({ method: "PUT" }).flush({});
            await settle();
            TestBed.tick(); // runs the effects

            backend.expectOne(dayUrl).flush(overviewOf(water));
            await settle();
            expect(store.refreshState()).toBe("done");
        });

        it("keeps the most recent answer when two arrive in the wrong order", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 1, 3);

            const first = store.refresh();
            const second = store.refresh();
            const [older, newer] = backend.match(dayUrl);
            newer.flush(overviewOf(water));
            older.flush(overviewOf());
            await Promise.all([first, second]);

            expect(store.overview()).toEqual(overviewOf(water));
        });
    });

    describe("on the phone", () => {
        it("saves what the server has, for the next visit", async () => {
            const store = await startStore();
            const overview = overviewOf(dailyHabit("Drink water", 1, 3));

            await refreshWith(store, overview);
            TestBed.tick(); // runs the effect that saves it

            expect(await localStore.get("overview")).toEqual(overview);
        });

        it("shows what was saved by the previous visit before the server answers", async () => {
            const saved = overviewOf(dailyHabit("Drink water", 2, 3));
            await localStore.set("overview", saved);

            const store = await startStore();

            expect(store.overview()).toEqual(saved);
        });

        it("starts a new day from what was saved, when the server cannot be reached", async () => {
            await localStore.set("overview", overviewOf(dailyHabit("Drink water", 3, 3)));
            const store = await startStore();

            vi.setSystemTime(new Date(2026, 11, 13, 8, 0));
            const refreshed = store.refresh();
            backend.expectOne("/api/days/2026-12-13").error(new ProgressEvent("error"));
            await refreshed;

            expect(store.day()).toBe("2026-12-13");
            expect(store.overview()?.habits[0].progress.done).toBe(0);
        });

        it("shows a check-in of the new day on the habits saved the day before", async () => {
            const water = dailyHabit("Drink water", 3, 3);
            await localStore.set("overview", overviewOf(water));
            const store = await startStore();
            vi.setSystemTime(new Date(2026, 11, 13, 8, 0));
            const refreshed = store.refresh();
            backend.expectOne("/api/days/2026-12-13").error(new ProgressEvent("error"));
            await refreshed;

            store.checkIn(water.id);

            expect(doneOf(store, water.id)).toBe(1);
            await settle();
            backend.expectOne({ method: "PUT" });
        });
    });

    describe("streak", () => {
        it("goes on the next day with a check-in of the day before not sent yet", async () => {
            const water = dailyHabit("Drink water", 2, 3);
            await localStore.set("overview", overviewOf(water));
            const store = await startStore();
            store.checkIn(water.id);
            await settle();
            backend.expectOne({ method: "PUT" }); // no answer: the check-in is still waiting

            vi.setSystemTime(new Date(2026, 11, 13, 8, 0));
            const refreshed = store.refresh();
            backend.expectOne("/api/days/2026-12-13").error(new ProgressEvent("error"));
            await refreshed;

            expect(store.habit(water.id)).toMatchObject({ progress: { done: 0 }, streak: 1 });
        });
    });

    describe("changes", () => {
        it("shows a check-in at once, with the phone's day", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 1, 3);
            await refreshWith(store, overviewOf(water));

            store.checkIn(water.id);

            expect(doneOf(store, water.id)).toBe(2);
            expect(store.pendingCount()).toBe(1);
            await settle();
            const request = backend.expectOne({ method: "PUT" });
            expect(request.request.body).toEqual({ habitId: water.id, date: TEST_DAY });
        });

        it("removes today's last check-in on undo", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 2, 3);
            await refreshWith(store, overviewOf(water));

            store.undo(store.habit(water.id)!);

            expect(doneOf(store, water.id)).toBe(1);
            await settle();
            const lastCheckIn = water.progress.checkIns[1];
            backend.expectOne({ method: "DELETE", url: `/api/check-ins/${lastCheckIn.id}` });
        });

        it("removes a check-in of the day shown on undo, not a later one of its week", async () => {
            const store = await startStore();
            const sing = weeklyHabit("Sing", 3, "2026-12-10", TEST_DAY);
            await refreshWith(store, overviewOf(sing));
            store.showDay("2026-12-10");
            backend
                .expectOne("/api/days/2026-12-10")
                .flush(moveToDay(overviewOf(sing), "2026-12-10"));
            await settle();

            store.undo(store.shownOverview()!.habits[0]);
            await settle();

            const thursday = sing.progress.checkIns.find(({ date }) => date === "2026-12-10")!;
            backend.expectOne({ method: "DELETE", url: `/api/check-ins/${thursday.id}` });
        });

        it("archives a habit on the phone's day, and restores it", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 1, 3);
            await refreshWith(store, overviewOf(water));

            store.archiveHabit(water.id);

            expect(store.habit(water.id)?.archivedOn).toBe(TEST_DAY);
            await settle();
            const archive = backend.expectOne({
                method: "PUT",
                url: `/api/habits/${water.id}/archive`,
            });
            expect(archive.request.body).toEqual({ day: TEST_DAY });
            archive.flush({ ...water, archivedOn: TEST_DAY });
            await settle();

            store.restoreHabit(water.id);

            expect(store.habit(water.id)?.archivedOn).toBeNull();
            await settle();
            backend
                .expectOne({ method: "DELETE", url: `/api/habits/${water.id}/archive` })
                .flush(null, NO_CONTENT);
        });

        it("shows a new habit at once, and removes a deleted one", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 0, 3);
            await refreshWith(store, overviewOf(water));

            store.saveHabit({
                id: "a6c2e1f0-1b2d-4c3e-8f4a-5b6c7d8e9f00",
                name: "Read",
                frequency: { times: 1, cadence: "DAILY" },
            });
            store.deleteHabit(water.id);

            expect(store.overview()?.habits.map(({ name }) => name)).toEqual(["Read"]);
            await settle();
            backend.expectOne({ method: "PUT" });
        });

        it("gives the categories of the server's answer, and shows a change of them at once", async () => {
            const store = await startStore();
            const health: Category = {
                id: crypto.randomUUID(),
                name: "Health",
                colour: "MINT",
                position: 0,
            };
            const leisure: Category = {
                id: crypto.randomUUID(),
                name: "Leisure",
                colour: "ROSE",
                position: 1,
            };
            await refreshWith(store, dayOverview(TEST_DAY, [], [health, leisure]));

            store.saveCategory({ ...health, name: "Body" });
            store.deleteCategory(leisure.id);

            expect(store.categories().map(({ name }) => name)).toEqual(["Body"]);
            expect(store.category(health.id)?.name).toBe("Body");
            await settle();
            backend.expectOne({ method: "PUT", url: `/api/categories/${health.id}` }).flush(health);
            await settle();
            backend.expectOne({ method: "DELETE", url: `/api/categories/${leisure.id}` });
        });

        it("shows a change of the pauses at once, then asks the server for the streaks", async () => {
            const store = await startStore();
            const piano = dailyHabit("Piano", 0, 1);
            await refreshWith(store, overviewOf(piano));
            const sickDay = pauseOver("2026-12-11", "2026-12-11", "SICKNESS");

            store.savePause(sickDay);

            expect(store.pauses()).toEqual([sickDay]);
            expect(store.pause(sickDay.id)).toEqual(sickDay);
            await settle();
            backend.expectOne({ method: "PUT", url: `/api/pauses/${sickDay.id}` }).flush(sickDay);
            await settle();
            TestBed.tick(); // runs the effect that asks again
            // The day missed yesterday no longer breaks the streak: only the server can tell.
            const repaired = { ...piano, streak: 6 };
            backend.expectOne(dayUrl).flush(dayOverview(TEST_DAY, [repaired], [], [sickDay]));
            await settle();

            expect(store.habit(piano.id)?.streak).toBe(6);

            store.deletePause(sickDay.id);

            expect(store.pauses()).toEqual([]);
            await settle();
            backend
                .expectOne({ method: "DELETE", url: `/api/pauses/${sickDay.id}` })
                .flush(null, NO_CONTENT);
            await settle();
            TestBed.tick();
            backend.expectOne(dayUrl).flush(overviewOf(piano));
            await settle();

            expect(store.habit(piano.id)?.streak).toBe(0);
        });

        it("asks again when the server answered before it had the pause", async () => {
            const store = await startStore();
            const sickDay = pauseOver("2026-12-11", "2026-12-11", "SICKNESS");
            await refreshWith(store, overviewOf());

            store.savePause(sickDay);
            await settle();
            await refreshWith(store, overviewOf());
            backend.expectOne({ method: "PUT", url: `/api/pauses/${sickDay.id}` }).flush(sickDay);
            await settle();
            TestBed.tick();

            expect(store.pauses()).toEqual([sickDay]);
            backend.expectOne(dayUrl).flush(dayOverview(TEST_DAY, [], [], [sickDay]));
            await settle();
            TestBed.tick();

            // The answer has the pause: nothing more to ask.
            expect(store.pauses()).toEqual([sickDay]);
            backend.expectNone(dayUrl);
        });

        it("moves a category by saving each one whose place changes", async () => {
            const store = await startStore();
            const categories: Category[] = ["Health", "Leisure", "Home"].map((name, position) => ({
                id: crypto.randomUUID(),
                name,
                colour: "MINT",
                position,
            }));
            await refreshWith(store, dayOverview(TEST_DAY, [], categories));

            store.moveCategory(categories[2].id, -1);

            expect(store.categories().map(({ name }) => name)).toEqual([
                "Health",
                "Home",
                "Leisure",
            ]);
            await settle();
            backend.expectOne({ method: "PUT" }).flush({});
            await settle();
            backend.expectOne({ method: "PUT" });
        });

        it("keeps a change the server confirmed after it was asked for the day", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 1, 3);
            await refreshWith(store, overviewOf(water));
            store.checkIn(water.id);
            await settle();

            // The day is asked for, then the check-in is confirmed: the answer may not include it.
            const refreshed = store.refresh();
            backend.expectOne({ method: "PUT" }).flush({});
            await settle();
            backend.expectOne(dayUrl).flush(overviewOf(water));
            await refreshed;

            expect(store.pendingCount()).toBe(0);
            expect(doneOf(store, water.id)).toBe(2);
        });

        it("does not count twice a change that the server's answer includes", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 1, 3);
            await refreshWith(store, overviewOf(water));
            store.checkIn(water.id);
            await settle();
            const put = backend.expectOne({ method: "PUT" });
            put.flush({});
            await settle();

            const checkIn = {
                id: put.request.url.split("/").at(-1)!,
                habitId: water.id,
                date: TEST_DAY,
            };
            const withCheckIn: HabitProgress = {
                ...water,
                progress: {
                    ...water.progress,
                    done: 2,
                    checkIns: [...water.progress.checkIns, checkIn],
                },
            };
            await refreshWith(store, overviewOf(withCheckIn));

            expect(doneOf(store, water.id)).toBe(2);
        });

        it("takes back a change the server refuses, and says so", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 1, 3);
            await refreshWith(store, overviewOf(water));

            store.checkIn(water.id);
            await settle();
            backend.expectOne({ method: "PUT" }).flush(null, {
                status: 404,
                statusText: "Not Found",
            });
            await settle();

            expect(doneOf(store, water.id)).toBe(1);
            expect(store.refused()?.type).toBe("checkIn");
            store.forgetRefused();
            expect(store.refused()).toBeUndefined();
        });

        it("saves on the phone the changes the server confirmed", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 2, 3);
            await refreshWith(store, overviewOf(water));

            store.undo(store.habit(water.id)!);
            await settle();
            backend.expectOne({ method: "DELETE" }).flush(null, NO_CONTENT);
            await settle();
            TestBed.tick();

            const saved = await localStore.get<DayOverview>("overview");
            expect(saved?.habits[0].progress.done).toBe(1);
        });
    });

    describe("another day shown on Today", () => {
        const YESTERDAY = "2026-12-11";

        /** The habits as the server gives them for yesterday: no check-in. */
        function yesterdayOf(...habits: HabitProgress[]): DayOverview {
            return moveToDay(overviewOf(...habits), YESTERDAY);
        }

        async function showYesterday(store: HabitStore, overview: DayOverview): Promise<void> {
            store.showDay(YESTERDAY);
            backend.expectOne(`/api/days/${YESTERDAY}`).flush(overview);
            await settle();
        }

        it("shows today until another day is opened", async () => {
            const store = await startStore();
            const overview = overviewOf(dailyHabit("Drink water", 1, 3));
            await refreshWith(store, overview);

            expect(store.shownDay()).toBe(TEST_DAY);
            expect(store.shownOverview()).toEqual(overview);
        });

        it("asks the server for another day, and keeps today for the other pages", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 1, 3);
            await refreshWith(store, overviewOf(water));

            store.showDay(YESTERDAY);

            expect(store.shownDay()).toBe(YESTERDAY);
            expect(store.shownOverview()).toBeUndefined();
            expect(store.shownRefreshState()).toBe("loading");
            backend.expectOne(`/api/days/${YESTERDAY}`).flush(yesterdayOf(water));
            await settle();
            expect(store.shownOverview()?.date).toBe(YESTERDAY);
            expect(store.shownRefreshState()).toBe("done");
            expect(store.day()).toBe(TEST_DAY);
            expect(doneOf(store, water.id)).toBe(1);
        });

        it("checks a habit in on the day shown", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 1, 3);
            await refreshWith(store, overviewOf(water));
            await showYesterday(store, yesterdayOf(water));

            store.checkIn(water.id);

            expect(store.shownOverview()?.habits[0].progress.done).toBe(1);
            // Today's check-ins are another period.
            expect(doneOf(store, water.id)).toBe(1);
            await settle();
            const request = backend.expectOne({ method: "PUT" });
            expect(request.request.body).toEqual({ habitId: water.id, date: YESTERDAY });
        });

        it("says when another day cannot be loaded", async () => {
            const store = await startStore();

            store.showDay(YESTERDAY);
            backend.expectOne(`/api/days/${YESTERDAY}`).error(new ProgressEvent("error"));
            await settle();

            expect(store.shownRefreshState()).toBe("failed");
            expect(store.shownOverview()).toBeUndefined();
        });

        it("comes back to today, asked again: a check-in of another day can change its streaks", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 1, 3);
            await refreshWith(store, overviewOf(water));
            await showYesterday(store, yesterdayOf(water));

            store.showDay(TEST_DAY);

            expect(store.shownDay()).toBe(TEST_DAY);
            expect(store.shownOverview()?.date).toBe(TEST_DAY);
            backend.expectOne(dayUrl).flush(overviewOf({ ...water, streak: 4 }));
            await settle();
            expect(store.shownOverview()?.habits[0].streak).toBe(4);
        });

        it("shows a day opened before at once, while asking the server again", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 1, 3);
            await refreshWith(store, overviewOf(water));
            await showYesterday(store, yesterdayOf(water));
            store.showDay(TEST_DAY);
            backend.expectOne(dayUrl).flush(overviewOf(water));
            await settle();

            store.showDay(YESTERDAY);

            expect(store.shownOverview()?.date).toBe(YESTERDAY);
            backend.expectOne(`/api/days/${YESTERDAY}`).flush(yesterdayOf(water));
            await settle();
        });

        it("shows the last day opened when the answers arrive in the wrong order", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 1, 3);
            store.showDay(YESTERDAY);
            store.showDay("2026-12-10");
            const [late, last] = [
                backend.expectOne(`/api/days/${YESTERDAY}`),
                backend.expectOne("/api/days/2026-12-10"),
            ];

            last.flush(moveToDay(overviewOf(water), "2026-12-10"));
            late.flush(yesterdayOf(water));
            await settle();

            expect(store.shownDay()).toBe("2026-12-10");
            expect(store.shownOverview()?.date).toBe("2026-12-10");
        });

        it("asks again for the day shown when it refreshes", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 1, 3);
            await showYesterday(store, yesterdayOf(water));

            const refreshed = store.refresh();

            backend.expectOne(`/api/days/${YESTERDAY}`).flush(yesterdayOf(water));
            backend.expectOne(dayUrl).flush(overviewOf(water));
            await refreshed;
            expect(store.shownDay()).toBe(YESTERDAY);
        });

        it("shows the new day when the day shown becomes today, overnight", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 1, 3);
            store.showDay("2026-12-13");
            backend
                .expectOne("/api/days/2026-12-13")
                .flush(moveToDay(overviewOf(water), "2026-12-13"));
            await settle();
            vi.setSystemTime(new Date(2026, 11, 13, 9, 0));

            const refreshed = store.refresh();

            backend
                .expectOne("/api/days/2026-12-13")
                .flush(moveToDay(overviewOf(water), "2026-12-13"));
            await refreshed;
            expect(store.shownDay()).toBe("2026-12-13");
            expect(store.day()).toBe("2026-12-13");
        });

        it("forgets the other day when the user signs out", async () => {
            const store = await startStore();
            await showYesterday(store, yesterdayOf(dailyHabit("Drink water", 1, 3)));

            await TestBed.inject(Auth).signOut();
            TestBed.tick();
            await settle();

            expect(store.shownDay()).toBe(TEST_DAY);
            expect(store.shownOverview()).toBeUndefined();
        });

        it("ignores an answer for another day that arrives after the user signed out", async () => {
            const store = await startStore();
            store.showDay(YESTERDAY);
            const request = backend.expectOne(`/api/days/${YESTERDAY}`);

            await TestBed.inject(Auth).signOut();
            TestBed.tick();
            request.flush(yesterdayOf(dailyHabit("Drink water", 1, 3)));
            await settle();
            store.showDay(YESTERDAY);

            expect(store.shownOverview()).toBeUndefined();
            backend.expectOne(`/api/days/${YESTERDAY}`);
        });
    });

    describe("when the user signs out", () => {
        it("forgets the habits and the changes, on screen and on the phone", async () => {
            const store = await startStore();
            const water = dailyHabit("Drink water", 1, 3);
            await refreshWith(store, overviewOf(water));
            store.checkIn(water.id);
            await settle();
            backend.expectOne({ method: "PUT" }).error(new ProgressEvent("error"));
            await settle();
            TestBed.tick();

            await TestBed.inject(Auth).signOut();
            TestBed.tick(); // runs the effect that forgets
            await settle();

            expect(store.overview()).toBeUndefined();
            expect(store.pendingCount()).toBe(0);
            expect(await localStore.get("overview")).toBeUndefined();
            expect(await localStore.get("outbox")).toBeUndefined();
        });

        it("does not show the habits saved on the phone by the user who left", async () => {
            await localStore.set("overview", overviewOf(dailyHabit("Drink water", 1, 3)));
            await TestBed.inject(Auth).signOut();

            const store = TestBed.inject(HabitStore);
            TestBed.tick();
            await settle();

            expect(store.overview()).toBeUndefined();
        });

        it("ignores an answer that arrives after", async () => {
            const store = await startStore();
            const refreshed = store.refresh();
            const request = backend.expectOne(dayUrl);

            await TestBed.inject(Auth).signOut();
            TestBed.tick();
            request.flush(overviewOf(dailyHabit("Drink water", 1, 3)));
            await refreshed;

            expect(store.overview()).toBeUndefined();
        });
    });
});
