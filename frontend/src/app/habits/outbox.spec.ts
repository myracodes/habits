import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { Change } from "./changes";
import { Category, CheckIn, Habit } from "./habit";
import { Outbox } from "./outbox";
import { pauseOver } from "./testing";

describe("Outbox", () => {
    const checkIn: CheckIn = {
        id: "7d1f4b2e-3a5c-4e6f-8a9b-0c1d2e3f4a5b",
        habitId: "0b9e2a3c-6f1d-4a8e-9c2b-1f2e3d4c5b6a",
        date: "2026-12-12",
    };
    const habit: Habit = {
        id: checkIn.habitId,
        name: "Drink water",
        frequency: { times: 3, cadence: "DAILY" },
    };
    const checkInChange: Change = { type: "checkIn", checkIn };
    const undoChange: Change = { type: "undoCheckIn", checkIn };
    const checkInUrl = `/api/check-ins/${checkIn.id}`;
    const NO_CONTENT = { status: 204, statusText: "No Content" };

    let localStore: LocalStore;
    let backend: HttpTestingController;

    beforeEach(() => {
        // The retry timer is faked: the tests move the time forward instead of waiting.
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: LocalStore, useClass: MemoryStore },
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

    /** Lets the outbox load and send, and moves the clock forward by that many milliseconds. */
    async function wait(milliseconds = 0): Promise<void> {
        await vi.advanceTimersByTimeAsync(milliseconds);
    }

    async function startOutbox(): Promise<Outbox> {
        const outbox = TestBed.inject(Outbox);
        await wait();
        return outbox;
    }

    describe("sending", () => {
        it("sends a check-in as a PUT on its id", async () => {
            const outbox = await startOutbox();

            outbox.add(checkInChange);
            await wait();

            const request = backend.expectOne({ method: "PUT", url: checkInUrl });
            expect(request.request.body).toEqual({ habitId: checkIn.habitId, date: checkIn.date });
        });

        it("sends an undo as a DELETE of the check-in", async () => {
            const outbox = await startOutbox();

            outbox.add(undoChange);
            await wait();

            backend.expectOne({ method: "DELETE", url: checkInUrl });
        });

        it("sends a habit as a PUT on its id", async () => {
            const outbox = await startOutbox();

            outbox.add({ type: "saveHabit", habit });
            await wait();

            const request = backend.expectOne({ method: "PUT", url: `/api/habits/${habit.id}` });
            expect(request.request.body).toEqual({
                name: habit.name,
                frequency: habit.frequency,
                categoryId: null,
            });
        });

        it("sends the category of a habit", async () => {
            const outbox = await startOutbox();
            const categoryId = crypto.randomUUID();

            outbox.add({ type: "saveHabit", habit: { ...habit, categoryId } });
            await wait();

            const request = backend.expectOne({ method: "PUT", url: `/api/habits/${habit.id}` });
            expect(request.request.body.categoryId).toBe(categoryId);
        });

        it("sends a category as a PUT on its id", async () => {
            const outbox = await startOutbox();
            const health: Category = {
                id: crypto.randomUUID(),
                name: "Health",
                colour: "MINT",
                position: 2,
            };

            outbox.add({ type: "saveCategory", category: health });
            await wait();

            const request = backend.expectOne({
                method: "PUT",
                url: `/api/categories/${health.id}`,
            });
            expect(request.request.body).toEqual({ name: "Health", colour: "MINT", position: 2 });
        });

        it("sends the preferences as a PUT, without an id: a user has one set of them", async () => {
            const outbox = await startOutbox();

            outbox.add({ type: "savePreferences", preferences: { badgesShown: false } });
            await wait();

            const request = backend.expectOne({ method: "PUT", url: "/api/preferences" });
            expect(request.request.body).toEqual({ badgesShown: false });
        });

        it("sends the deletion of a category as a DELETE", async () => {
            const outbox = await startOutbox();
            const categoryId = crypto.randomUUID();

            outbox.add({ type: "deleteCategory", categoryId });
            await wait();

            backend.expectOne({ method: "DELETE", url: `/api/categories/${categoryId}` });
        });

        it("sends a pause as a PUT on its id, and its deletion as a DELETE", async () => {
            const outbox = await startOutbox();
            const { id, ...days } = pauseOver("2026-12-20", "2026-12-28");

            outbox.add({ type: "savePause", pause: { id, ...days } });
            outbox.add({ type: "deletePause", pauseId: id });
            await wait();

            const request = backend.expectOne({ method: "PUT", url: `/api/pauses/${id}` });
            expect(request.request.body).toEqual({
                reason: "HOLIDAY",
                start: "2026-12-20",
                end: "2026-12-28",
            });
            request.flush({ id, ...days });
            await wait();
            backend.expectOne({ method: "DELETE", url: `/api/pauses/${id}` });
        });

        it("sends the deletion of a habit as a DELETE", async () => {
            const outbox = await startOutbox();

            outbox.add({ type: "deleteHabit", habitId: habit.id });
            await wait();

            backend.expectOne({ method: "DELETE", url: `/api/habits/${habit.id}` });
        });

        it("sends the changes one at a time, in the order they were made", async () => {
            const outbox = await startOutbox();

            outbox.add(checkInChange);
            outbox.add(undoChange);
            await wait();

            // The undo waits until the server has the check-in.
            const put = backend.expectOne({ method: "PUT", url: checkInUrl });
            backend.expectNone({ method: "DELETE", url: checkInUrl });

            put.flush(checkIn);
            await wait();
            backend.expectOne({ method: "DELETE", url: checkInUrl });
        });

        it("moves a change from pending to confirmed once the server has it", async () => {
            const outbox = await startOutbox();

            outbox.add(checkInChange);
            await wait();
            expect(outbox.pending()).toEqual([checkInChange]);
            expect(outbox.state()).toBe("sending");

            backend.expectOne(checkInUrl).flush(checkIn);
            await wait();
            expect(outbox.pending()).toEqual([]);
            expect(outbox.confirmed()).toEqual([checkInChange]);
            expect(outbox.state()).toBe("idle");
        });
    });

    describe("without network", () => {
        it("keeps the change and tries again later", async () => {
            const outbox = await startOutbox();
            outbox.add(checkInChange);
            await wait();

            backend.expectOne(checkInUrl).error(new ProgressEvent("error"));
            await wait();
            expect(outbox.pending()).toEqual([checkInChange]);
            expect(outbox.state()).toBe("waiting");

            await wait(2_000);
            backend.expectOne(checkInUrl).flush(checkIn);
            await wait();
            expect(outbox.pending()).toEqual([]);
        });

        it("stays waiting while it tries again, until the server answers", async () => {
            const outbox = await startOutbox();
            outbox.add(checkInChange);
            outbox.add(undoChange);
            await wait();
            backend.expectOne(checkInUrl).error(new ProgressEvent("error"));

            await wait(2_000);
            expect(outbox.state()).toBe("waiting");

            backend.expectOne(checkInUrl).flush(checkIn);
            await wait();
            expect(outbox.state()).toBe("sending");
            backend.expectOne(checkInUrl).flush(null, NO_CONTENT);
            await wait();
            expect(outbox.state()).toBe("idle");
        });

        it("waits longer after each failure", async () => {
            const outbox = await startOutbox();
            outbox.add(checkInChange);
            await wait();
            backend.expectOne(checkInUrl).error(new ProgressEvent("error"));

            await wait(2_000);
            backend.expectOne(checkInUrl).error(new ProgressEvent("error"));

            await wait(2_000);
            backend.expectNone(checkInUrl);
            await wait(2_000);
            backend.expectOne(checkInUrl);
        });

        it("tries again at once when the phone is back online", async () => {
            const outbox = await startOutbox();
            outbox.add(checkInChange);
            await wait();
            backend.expectOne(checkInUrl).error(new ProgressEvent("error"));
            await wait();

            window.dispatchEvent(new Event("online"));
            await wait();

            backend.expectOne(checkInUrl);
        });

        it.each([
            [401, "Unauthorized"],
            [500, "Internal Server Error"],
            [503, "Service Unavailable"],
            [408, "Request Timeout"],
            [429, "Too Many Requests"],
        ])("keeps the change when the server answers %i", async (status, statusText) => {
            const outbox = await startOutbox();
            outbox.add(checkInChange);
            await wait();

            backend.expectOne(checkInUrl).flush(null, { status, statusText });
            await wait();

            expect(outbox.pending()).toEqual([checkInChange]);
            expect(outbox.refused()).toBeUndefined();
        });
    });

    describe("when the server refuses a change", () => {
        it("drops it, tells why, and goes on with the next one", async () => {
            const outbox = await startOutbox();
            outbox.add(checkInChange);
            outbox.add(undoChange);
            await wait();

            backend.expectOne({ method: "PUT", url: checkInUrl }).flush(null, {
                status: 404,
                statusText: "Not Found",
            });
            await wait();

            expect(outbox.refused()).toEqual(checkInChange);
            expect(outbox.pending()).toEqual([undoChange]);
            expect(outbox.confirmed()).toEqual([]);
            backend.expectOne({ method: "DELETE", url: checkInUrl });
        });

        it("forgets the refusal once it has been shown", async () => {
            const outbox = await startOutbox();
            outbox.add(checkInChange);
            await wait();
            backend.expectOne(checkInUrl).flush(null, { status: 409, statusText: "Conflict" });
            await wait();

            outbox.forgetRefused();

            expect(outbox.refused()).toBeUndefined();
        });
    });

    describe("on the phone", () => {
        it("saves the changes not sent yet", async () => {
            const outbox = await startOutbox();

            outbox.add(checkInChange);
            await wait();
            expect(await localStore.get("outbox")).toEqual([checkInChange]);

            backend.expectOne(checkInUrl).flush(checkIn);
            await wait();
            expect(await localStore.get("outbox")).toEqual([]);
        });

        it("sends the changes left by the previous visit", async () => {
            await localStore.set("outbox", [checkInChange]);

            const outbox = await startOutbox();

            expect(outbox.pending()).toEqual([checkInChange]);
            backend.expectOne({ method: "PUT", url: checkInUrl });
        });

        it("puts the changes made while loading after those of the previous visit", async () => {
            await localStore.set("outbox", [checkInChange]);

            const outbox = TestBed.inject(Outbox);
            outbox.add(undoChange);
            await wait();

            expect(outbox.pending()).toEqual([checkInChange, undoChange]);
            expect(await localStore.get("outbox")).toEqual([checkInChange, undoChange]);
            backend.expectOne({ method: "PUT", url: checkInUrl }).flush(checkIn);
            await wait();
            backend.expectOne({ method: "DELETE", url: checkInUrl }).flush(null, NO_CONTENT);
        });
    });

    describe("forgetting, when the user signs out", () => {
        it("drops every change and stops trying", async () => {
            const outbox = await startOutbox();
            outbox.add(checkInChange);
            await wait();
            backend.expectOne(checkInUrl).error(new ProgressEvent("error"));
            await wait();

            outbox.forget();

            expect(outbox.pending()).toEqual([]);
            expect(outbox.state()).toBe("idle");
            await wait(60_000);
            backend.expectNone(checkInUrl);
        });

        it("starts again with short waits", async () => {
            const outbox = await startOutbox();
            outbox.add(checkInChange);
            await wait();
            backend.expectOne(checkInUrl).error(new ProgressEvent("error"));
            await wait(2_000);
            backend.expectOne(checkInUrl).error(new ProgressEvent("error"));

            outbox.forget();
            outbox.add(undoChange);
            await wait();
            backend
                .expectOne({ method: "DELETE", url: checkInUrl })
                .error(new ProgressEvent("error"));

            await wait(2_000);
            backend.expectOne({ method: "DELETE", url: checkInUrl });
        });

        it("ignores the answer to a change sent before, and sends the changes made after", async () => {
            const outbox = await startOutbox();
            outbox.add(checkInChange);
            await wait();
            const sentBefore = backend.expectOne({ method: "PUT", url: checkInUrl });

            outbox.forget();
            outbox.add(undoChange);
            sentBefore.flush(checkIn);
            await wait();

            expect(outbox.confirmed()).toEqual([]);
            expect(outbox.pending()).toEqual([undoChange]);
            backend.expectOne({ method: "DELETE", url: checkInUrl });
        });

        it("does not take back the changes of the previous visit once forgotten", async () => {
            await localStore.set("outbox", [checkInChange]);

            const outbox = TestBed.inject(Outbox);
            outbox.forget();
            await wait();

            expect(outbox.pending()).toEqual([]);
        });
    });
});
