import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { dayOverview } from "../habits/day-overview";
import { HabitProgress, History } from "../habits/habit";
import { HabitStore } from "../habits/habit-store";
import { Period, wholeYear } from "../habits/period";
import {
    dailyHabit,
    habitHistory,
    monthlyHabit,
    periodSummary,
    settle,
    TEST_DAY,
    TEST_MONTH,
    TEST_YEAR,
    weeklyHabit,
    yearHistory,
} from "../habits/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { YearPage } from "./year-page";

describe("YearPage", () => {
    const LAST_YEAR = wholeYear(2025);

    // Two daily habits. Drink water, 3 times a day, followed since 9 December: done on the 9th
    // only, 2 of 3 today. Piano, once a day, followed since the 10th: done on the 10th and today.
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
    async function update(fixture: ComponentFixture<YearPage>): Promise<void> {
        await settle();
        await fixture.whenStable();
    }

    function urlOf({ start, end }: Period): string {
        return `/api/history?from=${start}&to=${end}`;
    }

    /** Opens the page, which asks for today's habits and for this year, and answers both. */
    async function renderPageWith(
        habits: HabitProgress[],
        history: History,
    ): Promise<ComponentFixture<YearPage>> {
        const fixture = TestBed.createComponent(YearPage);
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, habits));
        backend.expectOne(urlOf(TEST_YEAR)).flush(history);
        await update(fixture);
        return fixture;
    }

    function element(fixture: ComponentFixture<YearPage>): HTMLElement {
        return fixture.nativeElement;
    }

    /** The months of the calendar, from January. */
    function months(fixture: ComponentFixture<YearPage>): HTMLElement[] {
        return [...element(fixture).querySelectorAll<HTMLElement>(".months .month")];
    }

    /** The days of a month of the calendar, from the 1st. */
    function daysOf(month: HTMLElement): HTMLElement[] {
        return [...month.querySelectorAll<HTMLElement>(".day")];
    }

    function textOf(fixture: ComponentFixture<YearPage>, selector: string): string[] {
        return [...element(fixture).querySelectorAll(selector)].map((found) =>
            found.textContent!.trim(),
        );
    }

    async function click(fixture: ComponentFixture<YearPage>, label: string): Promise<void> {
        element(fixture).querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!.click();
        await update(fixture);
    }

    it("shows a small calendar per month, each day coloured by how much of the daily habits was done", async () => {
        const fixture = await renderPageWith([piano, water], yearHistory(serverPiano, serverWater));

        expect(element(fixture).querySelector("h1")?.textContent).toBe("Year");
        expect(textOf(fixture, ".month-name")).toEqual([
            "Jan",
            "Feb",
            "Mar",
            "Apr",
            "May",
            "Jun",
            "Jul",
            "Aug",
            "Sep",
            "Oct",
            "Nov",
            "Dec",
        ]);
        expect(element(fixture).querySelectorAll(".month .day")).toHaveLength(365);
        const december = daysOf(months(fixture)[11]);
        const levels = ["untracked", "all", "most", "none", "most", "future"];
        december
            .slice(7, 13)
            .forEach((day, index) => expect(day.classList).toContain(levels[index]));
        expect(element(fixture).querySelectorAll(".day.today")).toHaveLength(1);
        expect(december[11].classList).toContain("today");
    });

    it("tells screen readers how each month went, rather than each of its days", async () => {
        const fixture = await renderPageWith([piano, water], yearHistory(serverPiano, serverWater));

        const labels = textOf(fixture, ".month > .visually-hidden");
        expect(labels).toHaveLength(12);
        expect(labels[0]).toBe("January: no daily habit followed yet");
        expect(labels[11]).toBe("December: all daily habits done on 1 of 4 days");
        expect(months(fixture)[0].querySelector(".month-days")?.getAttribute("aria-hidden")).toBe(
            "true",
        );
    });

    it("puts the first day of each month under its weekday", async () => {
        const fixture = await renderPageWith([water], yearHistory(serverWater));

        // 1 January 2026 is a Thursday, 1 February a Sunday, 1 December a Tuesday.
        const firstColumns = months(fixture).map(
            (month) => month.querySelector(".month-days")!.className,
        );
        expect(firstColumns[0]).toContain("starts-on-4");
        expect(firstColumns[1]).toContain("starts-on-7");
        expect(firstColumns[11]).toContain("starts-on-2");
    });

    it("tells on how many days every daily habit was done over the year", async () => {
        // Drink water was also done on 20 November, before Piano was followed.
        const waterSinceNovember = habitHistory(water, { "2026-11-20": 3 }, [
            periodSummary("2026-11-20", "2026-11-20", 3, 3),
            ...serverWater.periods,
        ]);
        const fixture = await renderPageWith(
            [piano, water],
            yearHistory(serverPiano, waterSinceNovember),
        );

        expect(textOf(fixture, ".calendar .summary")).toEqual([
            "All daily habits done on 2 of 5 days",
        ]);
    });

    it("shows a check-in at once, before the server has it", async () => {
        const fixture = await renderPageWith([piano, water], yearHistory(serverPiano, serverWater));

        TestBed.inject(HabitStore).checkIn(water.id);
        await update(fixture);

        expect(daysOf(months(fixture)[11])[11].classList).toContain("all");
        expect(textOf(fixture, ".month > .visually-hidden")[11]).toBe(
            "December: all daily habits done on 2 of 4 days",
        );
        expect(textOf(fixture, ".calendar .summary")).toEqual([
            "All daily habits done on 2 of 4 days",
        ]);
        backend.expectOne({ method: "PUT" }).flush({});
    });

    it("shows weekly and monthly habits apart, a square per week or per month", async () => {
        const singing = weeklyHabit("Sing", 2, "2026-12-08", TEST_DAY);
        const calling = monthlyHabit("Call grandma", 4, "2026-12-05");
        const serverSinging = habitHistory(singing, { "2026-12-02": 1, "2026-12-04": 1 }, [
            periodSummary("2026-11-30", "2026-12-06", 2, 2),
            periodSummary("2026-12-07", "2026-12-13", 1, 2),
        ]);
        const serverCalling = habitHistory(calling, { "2026-11-02": 4, "2026-12-05": 1 }, [
            periodSummary("2026-11-01", "2026-11-30", 4, 4),
            periodSummary(TEST_MONTH.start, TEST_MONTH.end, 1, 4),
        ]);

        const fixture = await renderPageWith(
            [calling, singing],
            yearHistory(serverCalling, serverSinging),
        );

        // No calendar without a daily habit.
        expect(element(fixture).querySelector(".calendar")).toBeNull();
        expect(textOf(fixture, ".habit h2")).toEqual(["Call grandma", "Sing"]);
        expect(textOf(fixture, ".habit .summary")).toEqual(["1 of 2 months", "2 of 2 weeks"]);
        const [months, weeks] = [...element(fixture).querySelectorAll(".habit")].map((card) =>
            [...card.querySelectorAll(".period")].map((period) => ({
                label: period.querySelector(".visually-hidden")!.textContent!.trim(),
                level: period.querySelector(".square")!.className,
            })),
        );

        expect(months).toHaveLength(12);
        expect(months.slice(9).map(({ label }) => label)).toEqual([
            "October: not followed yet",
            "November: 4 of 4",
            "December: 1 of 4",
        ]);
        expect(months.slice(9).map(({ level }) => level)).toEqual([
            "square untracked",
            "square all",
            "square some",
        ]);
        expect(textOf(fixture, ".habit .period-name").join("")).toBe("JFMAMJJASOND");

        // A year has days in 53 weeks: the first one starts in December 2025.
        expect(weeks).toHaveLength(53);
        expect(weeks[0].label).toBe("Week of 29 December 2025: not followed yet");
        expect(weeks.slice(48).map(({ label }) => label)).toEqual([
            "Week of 30 November: 2 of 2",
            "Week of 7 December: 2 of 2",
            "Week of 14 December: to come",
            "Week of 21 December: to come",
            "Week of 28 December: to come",
        ]);
        expect(weeks.slice(47, 51).map(({ level }) => level)).toEqual([
            "square untracked",
            "square all",
            "square all",
            "square future",
        ]);
        const cards = element(fixture).querySelectorAll(".habit");
        expect(cards[0].classList).not.toContain("completed");
        expect(cards[1].classList).toContain("completed");
    });

    it("goes back to the years before, and forward to this year, not further", async () => {
        const fixture = await renderPageWith([water], yearHistory(serverWater));
        const title = () => element(fixture).querySelector(".range")?.textContent;
        const next = () =>
            element(fixture).querySelector<HTMLButtonElement>('button[aria-label="Next year"]')!;
        expect(title()).toBe("2026");
        expect(next().disabled).toBe(true);

        await click(fixture, "Previous year");
        backend
            .expectOne(urlOf(LAST_YEAR))
            .flush({ from: LAST_YEAR.start, to: LAST_YEAR.end, habits: [] });
        await update(fixture);

        expect(title()).toBe("2025");
        expect(textOf(fixture, ".month > .visually-hidden")[0]).toBe(
            "January: no daily habit followed yet",
        );
        // 1 January 2025 is a Wednesday.
        expect(months(fixture)[0].querySelector(".month-days")?.className).toContain("starts-on-3");
        expect(next().disabled).toBe(false);

        await click(fixture, "Next year");
        backend.expectOne(urlOf(TEST_YEAR)).flush(yearHistory(serverWater));
        await update(fixture);

        expect(title()).toBe("2026");
        expect(next().disabled).toBe(true);
    });

    it("keeps showing a year already seen when the server cannot be reached", async () => {
        const fixture = await renderPageWith([water], yearHistory(serverWater));
        await click(fixture, "Previous year");
        backend.expectOne(urlOf(LAST_YEAR)).error(new ProgressEvent("error"));
        await click(fixture, "Next year");
        backend.expectOne(urlOf(TEST_YEAR)).error(new ProgressEvent("error"));
        await update(fixture);

        expect(textOf(fixture, ".month > .visually-hidden")[11]).toBe(
            "December: all daily habits done on 1 of 4 days",
        );
        expect(element(fixture).querySelector("header [role=status]")?.textContent).toContain(
            "Offline · showing the data saved on this phone",
        );
    });

    it("says so when the server cannot be reached, and tries again", async () => {
        const fixture = TestBed.createComponent(YearPage);
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [water]));
        backend.expectOne(urlOf(TEST_YEAR)).error(new ProgressEvent("error"));
        await update(fixture);
        expect(element(fixture).textContent).toContain("The server cannot be reached.");
        // Nothing saved on the phone: there is no data to say it is offline about.
        expect(element(fixture).querySelector("header [role=status]")?.textContent?.trim()).toBe(
            "",
        );

        element(fixture).querySelector<HTMLButtonElement>(".message button")!.click();
        await update(fixture);
        backend.expectOne(urlOf(TEST_YEAR)).flush(yearHistory(serverWater));
        await update(fixture);

        expect(months(fixture)).toHaveLength(12);
    });

    it("offers to create the first habit when there is none", async () => {
        const fixture = await renderPageWith([], yearHistory());

        expect(element(fixture).textContent).toContain("No habits yet.");
    });
});
