import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { dayOverview } from "../habits/day-overview";
import { HabitProgress, History, Pause } from "../habits/habit";
import { HabitStore } from "../habits/habit-store";
import { Period, periodBefore } from "../habits/period";
import {
    dailyHabit,
    dueOn,
    habitHistory,
    monthHistory,
    monthlyHabit,
    pauseOver,
    periodSummary,
    settle,
    TEST_DAY,
    TEST_MONTH,
    TEST_YEAR,
    weeklyHabit,
    yearlyHabit,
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
        pauses: Pause[] = [],
    ): Promise<ComponentFixture<MonthPage>> {
        const fixture = TestBed.createComponent(MonthPage);
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, habits, [], pauses));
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

        expect(element(fixture).querySelector("h1")?.textContent).toBe("Mois");
        expect(days(fixture)).toHaveLength(31);
        expect(dayLabels(fixture).slice(7, 13)).toEqual([
            "mardi 8 décembre\u00a0: aucune habitude quotidienne suivie pour l'instant",
            "mercredi 9 décembre\u00a0: 1 habitude quotidienne faite sur 1",
            "jeudi 10 décembre\u00a0: 1 habitude quotidienne faite sur 2",
            "vendredi 11 décembre\u00a0: 0 habitude quotidienne faite sur 2",
            "samedi 12 décembre\u00a0: 1 habitude quotidienne faite sur 2",
            "dimanche 13 décembre\u00a0: à venir",
        ]);
        const levels = ["untracked", "all", "most", "none", "most", "future"];
        days(fixture)
            .slice(7, 13)
            .forEach((day, index) => expect(day.classList).toContain(levels[index]));
    });

    it("tells the days no daily habit is due, and counts only the habits due each day", async () => {
        // TEST_DAY is a Saturday: Yoga is due, Vitamins is not.
        const vitamins = dueOn(dailyHabit("Vitamins", 0, 1), "SUNDAY");
        const yoga = dueOn(dailyHabit("Yoga", 1, 1), "SATURDAY", "SUNDAY");
        const serverVitamins = habitHistory(vitamins, { "2026-12-06": 1 }, [
            periodSummary("2026-12-06", "2026-12-06", 1, 1),
            periodSummary("2026-12-13", "2026-12-13", 0, 1),
        ]);
        const serverYoga = habitHistory(yoga, { [TEST_DAY]: 1 }, [
            periodSummary(TEST_DAY, TEST_DAY, 1, 1),
            periodSummary("2026-12-13", "2026-12-13", 0, 1),
        ]);

        const fixture = await renderPageWith(
            [vitamins, yoga],
            monthHistory(serverVitamins, serverYoga),
        );

        expect(dayLabels(fixture).slice(5, 13)).toEqual([
            "dimanche 6 décembre\u00a0: 1 habitude quotidienne faite sur 1",
            "lundi 7 décembre\u00a0: aucune habitude quotidienne prévue",
            "mardi 8 décembre\u00a0: aucune habitude quotidienne prévue",
            "mercredi 9 décembre\u00a0: aucune habitude quotidienne prévue",
            "jeudi 10 décembre\u00a0: aucune habitude quotidienne prévue",
            "vendredi 11 décembre\u00a0: aucune habitude quotidienne prévue",
            "samedi 12 décembre\u00a0: 1 habitude quotidienne faite sur 1",
            "dimanche 13 décembre\u00a0: à venir",
        ]);
        expect(textOf(fixture, ".calendar .summary")).toEqual([
            "Toutes les habitudes quotidiennes faites 2/2\u00a0jours",
        ]);
    });

    it("puts the first day under its weekday: 1 December 2026 is a Tuesday", async () => {
        const fixture = await renderPageWith([water], monthHistory(serverWater));

        expect(textOf(fixture, ".weekdays span")).toEqual(["L", "M", "M", "J", "V", "S", "D"]);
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
            "Toutes les habitudes quotidiennes faites 1/4\u00a0jours",
        ]);
    });

    it("shows a check-in at once, before the server has it", async () => {
        const fixture = await renderPageWith(
            [piano, water],
            monthHistory(serverPiano, serverWater),
        );

        TestBed.inject(HabitStore).checkIn(water.id);
        await update(fixture);

        expect(dayLabels(fixture)[11]).toBe(
            "samedi 12 décembre\u00a0: 2 habitudes quotidiennes faites sur 2",
        );
        expect(days(fixture)[11].classList).toContain("all");
        expect(textOf(fixture, ".calendar .summary")).toEqual([
            "Toutes les habitudes quotidiennes faites 2/4\u00a0jours",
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
        expect(textOf(fixture, ".habit .summary")).toEqual(["1/4\u00a0fois", "2/2\u00a0semaines"]);
        expect(textOf(fixture, ".habit .period .visually-hidden")).toEqual([
            "décembre\u00a0: 1 sur 4",
            "Semaine du 30 novembre\u00a0: 2 sur 2",
            "Semaine du 7 décembre\u00a0: 2 sur 2",
            "Semaine du 14 décembre\u00a0: à venir",
            "Semaine du 21 décembre\u00a0: à venir",
            "Semaine du 28 décembre\u00a0: à venir",
        ]);
        expect(textOf(fixture, ".habit .period-name")).toEqual([
            "décembre",
            "30 nov.",
            "7 déc.",
            "14 déc.",
            "21 déc.",
            "28 déc.",
        ]);
        // A ring for each period followed: the month, and the two weeks so far.
        expect(element(fixture).querySelectorAll(".period app-progress-ring")).toHaveLength(3);
        const cards = element(fixture).querySelectorAll(".habit");
        expect(cards[0].classList).not.toContain("completed");
        expect(cards[1].classList).toContain("completed");
    });

    it("shows the whole year of a yearly habit, with its ring even when a pause was taken", async () => {
        const dentist = yearlyHabit("See the dentist", 2, "2026-03-14");

        const fixture = await renderPageWith(
            [dentist],
            monthHistory(
                habitHistory(dentist, {}, [periodSummary(TEST_YEAR.start, TEST_YEAR.end, 1, 2)]),
            ),
            [pauseOver("2026-12-01", "2026-12-05")],
        );

        expect(textOf(fixture, ".habit .summary")).toEqual(["1/2\u00a0fois"]);
        expect(textOf(fixture, ".habit .period-name")).toEqual(["2026"]);
        expect(textOf(fixture, ".habit .period .visually-hidden")).toEqual(["2026\u00a0: 1 sur 2"]);
        expect(element(fixture).querySelectorAll(".period app-progress-ring")).toHaveLength(1);
    });

    it("shows the days of a pause as done, with its letter, and those to come with the letter only", async () => {
        const fixture = await renderPageWith(
            [piano, water],
            monthHistory(serverPiano, serverWater),
            [pauseOver("2026-12-11", "2026-12-13")],
        );

        const [before, missed, today, toCome, after] = days(fixture).slice(9, 14);
        const letter = (day: HTMLElement) => day.querySelector(".pause")?.textContent;
        expect(letter(before)).toBeUndefined();
        expect(letter(missed)).toBe("v");
        expect(missed.classList).toContain("all");
        expect(letter(today)).toBe("v");
        expect(today.classList).toContain("all");
        expect(letter(toCome)).toBe("v");
        expect(toCome.classList).toContain("future");
        expect(letter(after)).toBeUndefined();
        expect(dayLabels(fixture).slice(10, 13)).toEqual([
            "vendredi 11 décembre\u00a0: 0 habitude quotidienne faite sur 2, vacances",
            "samedi 12 décembre\u00a0: 1 habitude quotidienne faite sur 2, vacances",
            "dimanche 13 décembre\u00a0: à venir, vacances",
        ]);
        // The two days missed during the pause are not counted.
        expect(textOf(fixture, ".calendar .summary")).toEqual([
            "Toutes les habitudes quotidiennes faites 1/2\u00a0jours",
        ]);
    });

    it("explains the colours and the letters of the pauses, with or without a pause", async () => {
        const fixture = await renderPageWith([water], monthHistory(serverWater));

        expect(textOf(fixture, "app-completion-legend li")).toEqual([
            "Rien",
            "Un peu",
            "La moitié ou plus",
            "Tout",
            "vVacances",
            "mMaladie",
        ]);
    });

    it("shows the letter of a pause instead of the ring of a week missed, not of one completed", async () => {
        const singing = weeklyHabit("Sing", 2, "2026-12-08", TEST_DAY);
        const serverSinging = habitHistory(singing, { "2026-12-02": 1 }, [
            periodSummary("2026-11-30", "2026-12-06", 1, 2),
            periodSummary("2026-12-07", "2026-12-13", 2, 2),
        ]);

        const fixture = await renderPageWith([singing], monthHistory(serverSinging), [
            pauseOver("2026-12-05", "2026-12-14", "SICKNESS"),
        ]);

        const weeks = [...element(fixture).querySelectorAll(".period")];
        expect(
            weeks.map((week) => [
                week.querySelector(".paused")?.className ?? null,
                week.querySelector(".paused")?.textContent.trim() ?? null,
                week.querySelector("app-progress-ring") !== null,
            ]),
        ).toEqual([
            ["paused all", "m", false],
            [null, null, true],
            ["paused future", "m", false],
            [null, null, false],
            [null, null, false],
        ]);
        expect(textOf(fixture, ".period .visually-hidden").slice(0, 3)).toEqual([
            "Semaine du 30 novembre\u00a0: 1 sur 2, maladie",
            "Semaine du 7 décembre\u00a0: 2 sur 2, maladie",
            "Semaine du 14 décembre\u00a0: à venir, maladie",
        ]);
        expect(textOf(fixture, ".habit .summary")).toEqual(["1/1\u00a0semaine"]);
    });

    it("goes back to the months before, and forward to this month, not further", async () => {
        const fixture = await renderPageWith([water], monthHistory(serverWater));
        const title = () => element(fixture).querySelector(".range")?.textContent;
        const next = () =>
            element(fixture).querySelector<HTMLButtonElement>('button[aria-label="Mois suivant"]')!;
        expect(title()).toBe("décembre 2026");
        expect(next().disabled).toBe(true);

        await click(fixture, "Mois précédent");
        backend
            .expectOne(urlOf(LAST_MONTH))
            .flush({ from: LAST_MONTH.start, to: LAST_MONTH.end, habits: [] });
        await update(fixture);

        expect(title()).toBe("novembre 2026");
        expect(days(fixture)).toHaveLength(30);
        expect(dayLabels(fixture)[0]).toBe(
            "dimanche 1er novembre\u00a0: aucune habitude quotidienne suivie pour l'instant",
        );
        expect(element(fixture).querySelector(".calendar-days")?.classList).toContain(
            "starts-on-7",
        );
        expect(next().disabled).toBe(false);

        await click(fixture, "Mois suivant");
        backend.expectOne(urlOf(TEST_MONTH)).flush(monthHistory(serverWater));
        await update(fixture);

        expect(title()).toBe("décembre 2026");
    });

    it("keeps showing a month already seen when the server cannot be reached", async () => {
        const fixture = await renderPageWith([water], monthHistory(serverWater));
        await click(fixture, "Mois précédent");
        backend.expectOne(urlOf(LAST_MONTH)).error(new ProgressEvent("error"));
        await click(fixture, "Mois suivant");
        backend.expectOne(urlOf(TEST_MONTH)).error(new ProgressEvent("error"));
        await update(fixture);

        expect(dayLabels(fixture)[8]).toBe(
            "mercredi 9 décembre\u00a0: 1 habitude quotidienne faite sur 1",
        );
        expect(element(fixture).querySelector("header [role=status]")?.textContent).toContain(
            "Hors ligne · données enregistrées sur ce téléphone",
        );
    });

    it("says so when the server cannot be reached, and tries again", async () => {
        const fixture = TestBed.createComponent(MonthPage);
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [water]));
        backend.expectOne(urlOf(TEST_MONTH)).error(new ProgressEvent("error"));
        await update(fixture);
        expect(element(fixture).textContent).toContain("Le serveur est injoignable.");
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
        expect(element(fixture).textContent).toContain("Le serveur est injoignable.");

        element(fixture).querySelector<HTMLButtonElement>(".message button")!.click();
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [water]));
        backend.expectOne(urlOf(TEST_MONTH)).flush(monthHistory(serverWater));
        await update(fixture);

        expect(days(fixture)).toHaveLength(31);
    });

    it("offers to create the first habit when there is none", async () => {
        const fixture = await renderPageWith([], monthHistory());

        expect(element(fixture).textContent).toContain("Aucune habitude pour l'instant.");
    });
});
