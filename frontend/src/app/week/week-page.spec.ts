import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { dayOverview } from "../habits/day-overview";
import { History, HabitProgress } from "../habits/habit";
import { HabitStore } from "../habits/habit-store";
import { Period, periodBefore } from "../habits/period";
import {
    dailyHabit,
    habitHistory,
    periodSummary,
    settle,
    TEST_DAY,
    TEST_WEEK,
    weekHistory,
    weeklyHabit,
} from "../habits/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { WeekPage } from "./week-page";

describe("WeekPage", () => {
    const LAST_WEEK = periodBefore("WEEKLY", TEST_WEEK);

    // Drink water, 3 times a day, followed since Wednesday: 3 on Wednesday, 1 on Friday, 2 today.
    const water = dailyHabit("Drink water", 2, 3);
    const waterWeek = habitHistory(water, { "2026-12-09": 3, "2026-12-11": 1, [TEST_DAY]: 2 }, [
        periodSummary("2026-12-09", "2026-12-09", 3, 3),
        periodSummary("2026-12-10", "2026-12-10", 0, 3),
        periodSummary("2026-12-11", "2026-12-11", 1, 3),
        periodSummary(TEST_DAY, TEST_DAY, 2, 3),
        periodSummary("2026-12-13", "2026-12-13", 0, 3),
    ]);

    let backend: HttpTestingController;

    beforeEach(() => {
        // Only the clock is faked: Saturday 12 December 2026, 9:00 on the phone.
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(2026, 11, 12, 9, 0));
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                provideRouter([]),
                { provide: LocalStore, useClass: MemoryStore },
                { provide: Auth, useClass: FakeAuth },
            ],
        });
        backend = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        // First: if verify() fails, the fake clock must not leak into the next tests.
        vi.useRealTimers();
        backend.verify(); // no unexpected request
    });

    /** Lets the promises run (answers, the phone's storage), then shows the result. */
    async function update(fixture: ComponentFixture<WeekPage>): Promise<void> {
        await settle();
        await fixture.whenStable();
    }

    function urlOf({ start, end }: Period): string {
        return `/api/history?from=${start}&to=${end}`;
    }

    /** Opens the page, which asks for today's habits and for this week, and answers both. */
    async function renderPageWith(
        habits: HabitProgress[],
        history: History,
    ): Promise<ComponentFixture<WeekPage>> {
        const fixture = TestBed.createComponent(WeekPage);
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, habits));
        backend.expectOne(urlOf(TEST_WEEK)).flush(history);
        await update(fixture);
        return fixture;
    }

    function element(fixture: ComponentFixture<WeekPage>): HTMLElement {
        return fixture.nativeElement;
    }

    /** What screen readers hear of each day of the first habit. */
    function days(fixture: ComponentFixture<WeekPage>): string[] {
        return [...element(fixture).querySelectorAll(".habit .day .visually-hidden")].map((day) =>
            day.textContent!.trim(),
        );
    }

    async function click(fixture: ComponentFixture<WeekPage>, label: string): Promise<void> {
        element(fixture).querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!.click();
        await update(fixture);
    }

    it("shows each habit's week, day by day", async () => {
        const fixture = await renderPageWith([water], weekHistory(waterWeek));

        expect(element(fixture).querySelector("h1")?.textContent).toBe("Week");
        expect(element(fixture).querySelector("h2")?.textContent).toBe("Drink water");
        expect(days(fixture)).toEqual([
            "Monday 7 December: not followed yet",
            "Tuesday 8 December: not followed yet",
            "Wednesday 9 December: 3 of 3",
            "Thursday 10 December: 0 of 3",
            "Friday 11 December: 1 of 3",
            "Saturday 12 December: 2 of 3",
            "Sunday 13 December: to come",
        ]);
        expect(element(fixture).querySelectorAll(".day app-progress-ring")).toHaveLength(4);
    });

    it("tells how many days were completed so far", async () => {
        const fixture = await renderPageWith([water], weekHistory(waterWeek));

        expect(element(fixture).querySelector(".summary")?.textContent).toBe("1 of 4 days");
        expect(element(fixture).querySelector(".habit")?.classList).not.toContain("completed");
    });

    it("shows a check-in at once, before the server has it", async () => {
        const fixture = await renderPageWith([water], weekHistory(waterWeek));

        TestBed.inject(HabitStore).checkIn(water.id);
        await update(fixture);

        expect(days(fixture)[5]).toBe("Saturday 12 December: 3 of 3");
        expect(element(fixture).querySelector(".summary")?.textContent).toBe("2 of 4 days");
        backend.expectOne({ method: "PUT" }).flush({});
    });

    it("shows the days of a weekly habit with check-ins, and how its week went", async () => {
        const singing = weeklyHabit("Sing", 2, "2026-12-08", TEST_DAY);
        const singingWeek = habitHistory(singing, { "2026-12-08": 1, [TEST_DAY]: 1 }, [
            periodSummary(TEST_WEEK.start, TEST_WEEK.end, 2, 2),
        ]);

        const fixture = await renderPageWith([singing], weekHistory(singingWeek));

        expect(days(fixture).slice(0, 3)).toEqual([
            "Monday 7 December: no check-in",
            "Tuesday 8 December: checked in once",
            "Wednesday 9 December: no check-in",
        ]);
        // A ring on the days with a check-in only: Tuesday and today.
        expect(element(fixture).querySelectorAll(".day app-progress-ring")).toHaveLength(2);
        expect(element(fixture).querySelector(".summary")?.textContent).toBe("2 of 2 times");
        expect(element(fixture).querySelector(".habit")?.classList).toContain("completed");
    });

    it("goes back to the weeks before, and forward to this week, not further", async () => {
        const fixture = await renderPageWith([water], weekHistory(waterWeek));
        const range = () => element(fixture).querySelector(".range")?.textContent;
        const next = () =>
            element(fixture).querySelector<HTMLButtonElement>('button[aria-label="Next week"]')!;
        expect(range()).toBe("7 – 13 December");
        expect(next().disabled).toBe(true);

        await click(fixture, "Previous week");
        backend
            .expectOne(urlOf(LAST_WEEK))
            .flush({ from: "2026-11-30", to: "2026-12-06", habits: [] });
        await update(fixture);

        expect(range()).toBe("30 November – 6 December");
        expect(days(fixture)[0]).toBe("Monday 30 November: not followed yet");
        expect(next().disabled).toBe(false);

        await click(fixture, "Next week");
        backend.expectOne(urlOf(TEST_WEEK)).flush(weekHistory(waterWeek));
        await update(fixture);

        expect(range()).toBe("7 – 13 December");
    });

    it("writes the year of a week in another year", async () => {
        // Tuesday 5 January 2027: going back to 2026.
        vi.setSystemTime(new Date(2027, 0, 5, 9, 0));
        const fixture = TestBed.createComponent(WeekPage);
        await update(fixture);
        backend.expectOne("/api/days/2027-01-05").flush(dayOverview("2027-01-05", []));
        const range = () => element(fixture).querySelector(".range")?.textContent;
        const answer = (start: string, end: string) =>
            backend.expectOne(urlOf({ start, end })).flush({ from: start, to: end, habits: [] });

        answer("2027-01-04", "2027-01-10");
        await update(fixture);
        expect(range()).toBe("4 – 10 January");

        await click(fixture, "Previous week");
        answer("2026-12-28", "2027-01-03");
        await update(fixture);
        expect(range()).toBe("28 December 2026 – 3 January");

        await click(fixture, "Previous week");
        answer("2026-12-21", "2026-12-27");
        await update(fixture);
        expect(range()).toBe("21 – 27 December 2026");
    });

    it("keeps showing a week already seen when the server cannot be reached", async () => {
        const fixture = await renderPageWith([water], weekHistory(waterWeek));
        await click(fixture, "Previous week");
        backend.expectOne(urlOf(LAST_WEEK)).error(new ProgressEvent("error"));
        await click(fixture, "Next week");
        backend.expectOne(urlOf(TEST_WEEK)).error(new ProgressEvent("error"));
        await update(fixture);

        expect(days(fixture)[2]).toBe("Wednesday 9 December: 3 of 3");
        expect(element(fixture).querySelector("header [role=status]")?.textContent).toContain(
            "Offline · showing the data saved on this phone",
        );
    });

    it("says so when the server cannot be reached, and tries again", async () => {
        const fixture = TestBed.createComponent(WeekPage);
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [water]));
        backend.expectOne(urlOf(TEST_WEEK)).error(new ProgressEvent("error"));
        await update(fixture);
        expect(element(fixture).textContent).toContain("The server cannot be reached.");
        // Nothing saved on the phone: there is no data to say it is offline about.
        expect(element(fixture).querySelector("header [role=status]")?.textContent?.trim()).toBe(
            "",
        );

        element(fixture).querySelector<HTMLButtonElement>(".message button")!.click();
        await update(fixture);
        backend.expectOne(urlOf(TEST_WEEK)).flush(weekHistory(waterWeek));
        await update(fixture);

        expect(days(fixture)).toHaveLength(7);
    });

    it("says so when the habits cannot be loaded, and asks for them again", async () => {
        const fixture = TestBed.createComponent(WeekPage);
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).error(new ProgressEvent("error"));
        backend.expectOne(urlOf(TEST_WEEK)).flush(weekHistory(waterWeek));
        await update(fixture);
        expect(element(fixture).textContent).toContain("The server cannot be reached.");

        element(fixture).querySelector<HTMLButtonElement>(".message button")!.click();
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [water]));
        backend.expectOne(urlOf(TEST_WEEK)).flush(weekHistory(waterWeek));
        await update(fixture);

        expect(days(fixture)).toHaveLength(7);
    });

    it("offers to create the first habit when there is none", async () => {
        const fixture = await renderPageWith([], weekHistory());

        expect(element(fixture).textContent).toContain("No habits yet.");
    });
});
