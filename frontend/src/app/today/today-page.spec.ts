import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { DayOverview, HabitProgress } from "../habits/habit";
import { dailyHabit, settle, TEST_DAY } from "../habits/testing";
import { TodayPage } from "./today-page";

describe("TodayPage", () => {
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

    let backend: HttpTestingController;

    beforeEach(() => {
        // Only the clock is faked: Saturday 12 December 2026, 9:00 on the phone.
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(2026, 11, 12, 9, 0));

        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
        });
        backend = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        backend.verify(); // no unexpected request
        vi.useRealTimers();
    });

    function renderPage(): ComponentFixture<TodayPage> {
        const fixture = TestBed.createComponent(TodayPage);
        TestBed.tick(); // runs the effects: the overview request is sent
        return fixture;
    }

    async function answer(fixture: ComponentFixture<TodayPage>, overview: DayOverview) {
        backend.expectOne(`/api/days/${overview.date}`).flush(overview);
        await fixture.whenStable();
    }

    async function renderPageWith(
        ...habits: HabitProgress[]
    ): Promise<ComponentFixture<TodayPage>> {
        const fixture = renderPage();
        await answer(fixture, { date: TEST_DAY, habits });
        return fixture;
    }

    function text(fixture: ComponentFixture<TodayPage>): string {
        return fixture.nativeElement.textContent;
    }

    function click(fixture: ComponentFixture<TodayPage>, selector: string): void {
        fixture.nativeElement.querySelector(selector).click();
        fixture.detectChanges();
    }

    describe("showing the day", () => {
        it("shows the phone's current day", async () => {
            const fixture = await renderPageWith();

            expect(text(fixture)).toContain("Saturday 12 December");
        });

        it("shows each habit with its progress, in the order sent by the server", async () => {
            const fixture = await renderPageWith(
                dailyHabit("Drink water", 2, 3),
                dailyHabit("Stretch", 0, 1),
            );

            const items = fixture.nativeElement.querySelectorAll("li");
            expect(items.length).toBe(2);
            expect(items[0].textContent).toContain("Drink water");
            expect(items[0].textContent).toContain("2 of 3 today");
            expect(items[1].textContent).toContain("Stretch");
        });

        it("offers to create the first habit when there is none", async () => {
            const fixture = await renderPageWith();

            expect(text(fixture)).toContain("No habits yet.");
            const link = fixture.nativeElement.querySelector("a.button");
            expect(link.textContent).toContain("Create your first habit");
            expect(link.getAttribute("href")).toBe("/habits/new");
        });

        it("says it is loading until the server answers", () => {
            const fixture = renderPage();
            fixture.detectChanges();

            expect(text(fixture)).toContain("Loading…");
            backend.expectOne(`/api/days/${TEST_DAY}`);
        });

        it("offers to try again when the server cannot be reached", async () => {
            const fixture = renderPage();
            backend.expectOne(`/api/days/${TEST_DAY}`).error(new ProgressEvent("error"));
            await fixture.whenStable();
            expect(text(fixture)).toContain("The server cannot be reached.");

            click(fixture, "button");
            TestBed.tick();
            await answer(fixture, { date: TEST_DAY, habits: [dailyHabit("Drink water", 0, 3)] });

            expect(text(fixture)).toContain("Drink water");
        });

        it("shows the new day when the app comes back on screen the next morning", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 3, 3));

            vi.setSystemTime(new Date(2026, 11, 13, 8, 0));
            document.dispatchEvent(new Event("visibilitychange"));
            TestBed.tick();
            await answer(fixture, {
                date: "2026-12-13",
                habits: [dailyHabit("Drink water", 0, 3)],
            });

            expect(text(fixture)).toContain("Sunday 13 December");
            expect(text(fixture)).toContain("0 of 3 today");
        });

        it("reloads the day when the app comes back on screen the same day", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            vi.setSystemTime(new Date(2026, 11, 12, 18, 0));
            document.dispatchEvent(new Event("visibilitychange"));
            TestBed.tick();
            await answer(fixture, { date: TEST_DAY, habits: [dailyHabit("Drink water", 2, 3)] });

            expect(text(fixture)).toContain("2 of 3 today");
        });
    });

    describe("checking in", () => {
        it("shows the check-in at once, before the server answers", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            click(fixture, "button.main");

            expect(text(fixture)).toContain("2 of 3 today");
            await settle();
            backend.expectOne({ method: "PUT" });
        });

        it("sends the check-in with an id made on the phone and the phone's day", async () => {
            const habit = dailyHabit("Drink water", 0, 3);
            const fixture = await renderPageWith(habit);

            click(fixture, "button.main");
            await settle();

            const request = backend.expectOne(
                ({ method, url }) => method === "PUT" && url.startsWith("/api/check-ins/"),
            );
            expect(request.request.url.split("/").at(-1)).toMatch(UUID);
            expect(request.request.body).toEqual({ habitId: habit.id, date: TEST_DAY });
        });

        it("takes the check-in back and says so when the server cannot be reached", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            click(fixture, "button.main");
            await settle();
            backend.expectOne({ method: "PUT" }).error(new ProgressEvent("error"));
            await settle();
            fixture.detectChanges();

            expect(text(fixture)).toContain("1 of 3 today");
            expect(fixture.nativeElement.querySelector("[role=alert]").textContent).toContain(
                "Your check-in of “Drink water” could not be saved.",
            );
        });
    });

    describe("undoing", () => {
        it("removes the last check-in at once and tells the server", async () => {
            const habit = dailyHabit("Drink water", 2, 3);
            const fixture = await renderPageWith(habit);

            click(fixture, "button.undo");

            expect(text(fixture)).toContain("1 of 3 today");
            await settle();
            const lastCheckIn = habit.progress.checkIns[1];
            backend.expectOne({ method: "DELETE", url: `/api/check-ins/${lastCheckIn.id}` });
        });

        it("puts the check-in back and says so when the server cannot be reached", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 2, 3));

            click(fixture, "button.undo");
            await settle();
            backend.expectOne({ method: "DELETE" }).error(new ProgressEvent("error"));
            await settle();
            fixture.detectChanges();

            expect(text(fixture)).toContain("2 of 3 today");
            expect(text(fixture)).toContain("The check-in of “Drink water” could not be undone.");
        });
    });

    describe("editing", () => {
        it("turns each habit into a link to its form", async () => {
            const habit = dailyHabit("Drink water", 1, 3);
            const fixture = await renderPageWith(habit);

            click(fixture, "header button");

            expect(fixture.nativeElement.querySelector("li a").getAttribute("href")).toBe(
                `/habits/${habit.id}`,
            );
            expect(fixture.nativeElement.querySelector("header button").textContent).toContain(
                "Done",
            );
        });

        it("offers to create a habit", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            const link = fixture.nativeElement.querySelector("a.new-habit");
            expect(link.getAttribute("href")).toBe("/habits/new");
        });
    });
});
