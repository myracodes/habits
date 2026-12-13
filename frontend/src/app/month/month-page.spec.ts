import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { dayOverview } from "../habits/day-overview";
import { HabitProgress, History } from "../habits/habit";
import { HabitStore } from "../habits/habit-store";
import { Period, periodBefore } from "../habits/period";
import {
    dailyHabit,
    habitHistory,
    monthHistory,
    monthlyHabit,
    periodSummary,
    settle,
    TEST_DAY,
    TEST_MONTH,
    weeklyHabit,
} from "../habits/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { MonthPage } from "./month-page";

describe("MonthPage", () => {
    const LAST_MONTH = periodBefore("MONTHLY", TEST_MONTH);

    // Two daily habits. Drink water, 3 times a day, followed since the 9th: done on the 9th only,
    // 2 of 3 today. Piano, once a day, followed since the 10th: done on the 10th and today.
    const water = dailyHabit("Drink water", 2, 3);
    const piano = dailyHabit("Piano", 1, 1);
    const serverWater = habitHistory(water, { "2026-12-09": 3, "2026-12-11": 1, [TEST_DAY]: 2 }, [
        periodSummary("2026-12-09", "2026-12-09", 3, 3),
        periodSummary("2026-12-10", "2026-12-10", 0, 3),
        periodSummary("2026-12-11", "2026-12-11", 1, 3),
        periodSummary(TEST_DAY, TEST_DAY, 2, 3),
    ]);
    const serverPiano = habitHistory(piano, { "2026-12-10": 1, [TEST_DAY]: 1 }, [
        periodSummary("2026-12-10", "2026-12-10", 1, 1),
        periodSummary("2026-12-11", "2026-12-11", 0, 1),
        periodSummary(TEST_DAY, TEST_DAY, 1, 1),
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
    async function update(fixture: ComponentFixture<MonthPage>): Promise<void> {
        await settle();
        await fixture.whenStable();
    }

    function urlOf({ start, end }: Period): string {
        return `/api/history?from=${start}&to=${end}`;
    }

    /** Opens the page, which asks for today's habits and for this month, and answers both. */
    async function renderPageWith(
        habits: HabitProgress[],
        history: History,
    ): Promise<ComponentFixture<MonthPage>> {
        const fixture = TestBed.createComponent(MonthPage);
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, habits));
        backend.expectOne(urlOf(TEST_MONTH)).flush(history);
        await update(fixture);
        return fixture;
    }

    function element(fixture: ComponentFixture<MonthPage>): HTMLElement {
        return fixture.nativeElement;
    }

    /** The days of the calendar, from the 1st. */
    function days(fixture: ComponentFixture<MonthPage>): HTMLElement[] {
        return [...element(fixture).querySelectorAll<HTMLElement>(".calendar-days .day")];
    }

    /** What screen readers hear of each day, from the 1st. */
    function dayLabels(fixture: ComponentFixture<MonthPage>): string[] {
        return days(fixture).map((day) =>
            day.querySelector(".visually-hidden")!.textContent!.trim(),
        );
    }

    function textOf(fixture: ComponentFixture<MonthPage>, selector: string): string[] {
        return [...element(fixture).querySelectorAll(selector)].map((found) =>
            found.textContent!.trim(),
        );
    }

    async function click(fixture: ComponentFixture<MonthPage>, label: string): Promise<void> {
        element(fixture).querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!.click();
        await update(fixture);
    }

    it("colours each day by how much of the daily habits was done", async () => {
        const fixture = await renderPageWith(
            [piano, water],
            monthHistory(serverPiano, serverWater),
        );

        expect(element(fixture).querySelector("h1")?.textContent).toBe("Month");
        expect(days(fixture)).toHaveLength(31);
        expect(dayLabels(fixture).slice(7, 13)).toEqual([
            "Tuesday 8 December: no daily habit followed yet",
            "Wednesday 9 December: 1 of 1 daily habit done",
            "Thursday 10 December: 1 of 2 daily habits done",
            "Friday 11 December: 0 of 2 daily habits done",
            "Saturday 12 December: 1 of 2 daily habits done",
            "Sunday 13 December: to come",
        ]);
        const levels = ["untracked", "all", "most", "none", "most", "future"];
        days(fixture)
            .slice(7, 13)
            .forEach((day, index) => expect(day.classList).toContain(levels[index]));
    });

    it("puts the first day under its weekday: 1 December 2026 is a Tuesday", async () => {
        const fixture = await renderPageWith([water], monthHistory(serverWater));

        expect(textOf(fixture, ".weekdays span")).toEqual(["M", "T", "W", "T", "F", "S", "S"]);
        expect(element(fixture).querySelector(".calendar-days")?.classList).toContain(
            "starts-on-2",
        );
    });

    it("tells on how many days every daily habit was done", async () => {
        const fixture = await renderPageWith(
            [piano, water],
            monthHistory(serverPiano, serverWater),
        );

        expect(textOf(fixture, ".calendar .summary")).toEqual([
            "All daily habits done on 1 of 4 days",
        ]);
    });

    it("shows a check-in at once, before the server has it", async () => {
        const fixture = await renderPageWith(
            [piano, water],
            monthHistory(serverPiano, serverWater),
        );

        TestBed.inject(HabitStore).checkIn(water.id);
        await update(fixture);

        expect(dayLabels(fixture)[11]).toBe("Saturday 12 December: 2 of 2 daily habits done");
        expect(days(fixture)[11].classList).toContain("all");
        expect(textOf(fixture, ".calendar .summary")).toEqual([
            "All daily habits done on 2 of 4 days",
        ]);
        backend.expectOne({ method: "PUT" }).flush({});
    });

    it("shows weekly and monthly habits apart, week by week or over the month", async () => {
        const singing = weeklyHabit("Sing", 2, "2026-12-08", TEST_DAY);
        const calling = monthlyHabit("Call grandma", 4, "2026-12-05");
        const serverSinging = habitHistory(singing, { "2026-12-02": 1, "2026-12-04": 1 }, [
            periodSummary("2026-11-30", "2026-12-06", 2, 2),
            periodSummary("2026-12-07", "2026-12-13", 1, 2),
        ]);
        const serverCalling = habitHistory(calling, { "2026-12-05": 1 }, [
            periodSummary(TEST_MONTH.start, TEST_MONTH.end, 1, 4),
        ]);

        const fixture = await renderPageWith(
            [calling, singing],
            monthHistory(serverCalling, serverSinging),
        );

        // No calendar without a daily habit.
        expect(element(fixture).querySelector(".calendar")).toBeNull();
        expect(textOf(fixture, ".habit h2")).toEqual(["Call grandma", "Sing"]);
        expect(textOf(fixture, ".habit .summary")).toEqual(["1 of 4 times", "2 of 2 weeks"]);
        expect(textOf(fixture, ".habit .period .visually-hidden")).toEqual([
            "December: 1 of 4",
            "Week of 30 November: 2 of 2",
            "Week of 7 December: 2 of 2",
            "Week of 14 December: to come",
            "Week of 21 December: to come",
            "Week of 28 December: to come",
        ]);
        expect(textOf(fixture, ".habit .period-name")).toEqual([
            "December",
            "30 Nov",
            "7 Dec",
            "14 Dec",
            "21 Dec",
            "28 Dec",
        ]);
        // A ring for each period followed: the month, and the two weeks so far.
        expect(element(fixture).querySelectorAll(".period app-progress-ring")).toHaveLength(3);
        const cards = element(fixture).querySelectorAll(".habit");
        expect(cards[0].classList).not.toContain("completed");
        expect(cards[1].classList).toContain("completed");
    });

    it("goes back to the months before, and forward to this month, not further", async () => {
        const fixture = await renderPageWith([water], monthHistory(serverWater));
        const title = () => element(fixture).querySelector(".range")?.textContent;
        const next = () =>
            element(fixture).querySelector<HTMLButtonElement>('button[aria-label="Next month"]')!;
        expect(title()).toBe("December 2026");
        expect(next().disabled).toBe(true);

        await click(fixture, "Previous month");
        backend
            .expectOne(urlOf(LAST_MONTH))
            .flush({ from: LAST_MONTH.start, to: LAST_MONTH.end, habits: [] });
        await update(fixture);

        expect(title()).toBe("November 2026");
        expect(days(fixture)).toHaveLength(30);
        expect(dayLabels(fixture)[0]).toBe("Sunday 1 November: no daily habit followed yet");
        expect(element(fixture).querySelector(".calendar-days")?.classList).toContain(
            "starts-on-7",
        );
        expect(next().disabled).toBe(false);

        await click(fixture, "Next month");
        backend.expectOne(urlOf(TEST_MONTH)).flush(monthHistory(serverWater));
        await update(fixture);

        expect(title()).toBe("December 2026");
    });

    it("keeps showing a month already seen when the server cannot be reached", async () => {
        const fixture = await renderPageWith([water], monthHistory(serverWater));
        await click(fixture, "Previous month");
        backend.expectOne(urlOf(LAST_MONTH)).error(new ProgressEvent("error"));
        await click(fixture, "Next month");
        backend.expectOne(urlOf(TEST_MONTH)).error(new ProgressEvent("error"));
        await update(fixture);

        expect(dayLabels(fixture)[8]).toBe("Wednesday 9 December: 1 of 1 daily habit done");
        expect(element(fixture).querySelector("header [role=status]")?.textContent).toContain(
            "Offline · showing the data saved on this phone",
        );
    });

    it("says so when the server cannot be reached, and tries again", async () => {
        const fixture = TestBed.createComponent(MonthPage);
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [water]));
        backend.expectOne(urlOf(TEST_MONTH)).error(new ProgressEvent("error"));
        await update(fixture);
        expect(element(fixture).textContent).toContain("The server cannot be reached.");
        // Nothing saved on the phone: there is no data to say it is offline about.
        expect(element(fixture).querySelector("header [role=status]")?.textContent?.trim()).toBe(
            "",
        );

        element(fixture).querySelector<HTMLButtonElement>(".message button")!.click();
        await update(fixture);
        backend.expectOne(urlOf(TEST_MONTH)).flush(monthHistory(serverWater));
        await update(fixture);

        expect(days(fixture)).toHaveLength(31);
    });

    it("says so when the habits cannot be loaded, and asks for them again", async () => {
        const fixture = TestBed.createComponent(MonthPage);
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).error(new ProgressEvent("error"));
        backend.expectOne(urlOf(TEST_MONTH)).flush(monthHistory(serverWater));
        await update(fixture);
        expect(element(fixture).textContent).toContain("The server cannot be reached.");

        element(fixture).querySelector<HTMLButtonElement>(".message button")!.click();
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [water]));
        backend.expectOne(urlOf(TEST_MONTH)).flush(monthHistory(serverWater));
        await update(fixture);

        expect(days(fixture)).toHaveLength(31);
    });

    it("offers to create the first habit when there is none", async () => {
        const fixture = await renderPageWith([], monthHistory());

        expect(element(fixture).textContent).toContain("No habits yet.");
    });
});
