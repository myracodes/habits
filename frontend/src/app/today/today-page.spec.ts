import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { DayOverview, HabitProgress } from "../habits/habit";
import { TodayPage } from "./today-page";

describe("TodayPage", () => {
    let backend: HttpTestingController;

    beforeEach(() => {
        // Only the clock is faked: Saturday 12 December 2026, 9:00 on the phone.
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(2026, 11, 12, 9, 0));

        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting()],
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

    function habit(name: string, done: number, target: number): HabitProgress {
        return {
            id: crypto.randomUUID(),
            name,
            frequency: { times: target, cadence: "DAILY" },
            progress: {
                done,
                target,
                completed: done >= target,
                periodStart: "2026-12-12",
                periodEnd: "2026-12-12",
            },
        };
    }

    function text(fixture: ComponentFixture<TodayPage>): string {
        return fixture.nativeElement.textContent;
    }

    it("shows the phone's current day", async () => {
        const fixture = renderPage();
        await answer(fixture, { date: "2026-12-12", habits: [] });

        expect(text(fixture)).toContain("Saturday 12 December");
    });

    it("shows each habit with its progress, in the order sent by the server", async () => {
        const fixture = renderPage();
        await answer(fixture, {
            date: "2026-12-12",
            habits: [habit("Drink water", 2, 3), habit("Stretch", 0, 1)],
        });

        const items = fixture.nativeElement.querySelectorAll("li");
        expect(items.length).toBe(2);
        expect(items[0].textContent).toContain("Drink water");
        expect(items[0].textContent).toContain("2 of 3 today");
        expect(items[1].textContent).toContain("Stretch");
    });

    it("says when there is no habit yet", async () => {
        const fixture = renderPage();
        await answer(fixture, { date: "2026-12-12", habits: [] });

        expect(text(fixture)).toContain("No habits yet.");
    });

    it("says it is loading until the server answers", () => {
        const fixture = renderPage();
        fixture.detectChanges();

        expect(text(fixture)).toContain("Loading…");
        backend.expectOne("/api/days/2026-12-12");
    });

    it("offers to try again when the server cannot be reached", async () => {
        const fixture = renderPage();
        backend.expectOne("/api/days/2026-12-12").error(new ProgressEvent("error"));
        await fixture.whenStable();
        expect(text(fixture)).toContain("The server cannot be reached.");

        fixture.nativeElement.querySelector("button").click();
        TestBed.tick();
        await answer(fixture, { date: "2026-12-12", habits: [habit("Drink water", 0, 3)] });

        expect(text(fixture)).toContain("Drink water");
    });

    it("shows the new day when the app comes back on screen the next morning", async () => {
        const fixture = renderPage();
        await answer(fixture, { date: "2026-12-12", habits: [habit("Drink water", 3, 3)] });

        vi.setSystemTime(new Date(2026, 11, 13, 8, 0));
        document.dispatchEvent(new Event("visibilitychange"));
        TestBed.tick();
        await answer(fixture, { date: "2026-12-13", habits: [habit("Drink water", 0, 3)] });

        expect(text(fixture)).toContain("Sunday 13 December");
        expect(text(fixture)).toContain("0 of 3 today");
    });

    it("reloads the day when the app comes back on screen the same day", async () => {
        const fixture = renderPage();
        await answer(fixture, { date: "2026-12-12", habits: [habit("Drink water", 1, 3)] });

        vi.setSystemTime(new Date(2026, 11, 12, 18, 0));
        document.dispatchEvent(new Event("visibilitychange"));
        TestBed.tick();
        await answer(fixture, { date: "2026-12-12", habits: [habit("Drink water", 2, 3)] });

        expect(text(fixture)).toContain("2 of 3 today");
    });
});
