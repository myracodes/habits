import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { dayOverview } from "../habits/day-overview";
import { HabitProgress } from "../habits/habit";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { dailyHabit, settle, TEST_DAY } from "../habits/testing";
import { earnedBadges } from "../habits/badges";
import { HabitStore } from "../habits/habit-store";
import { BadgesPage } from "./badges-page";

describe("BadgesPage", () => {
    let backend: HttpTestingController;

    beforeEach(() => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(2026, 11, 12, 9, 0));
        TestBed.configureTestingModule({
            providers: [
                provideRouter([]),
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: LocalStore, useClass: MemoryStore },
                { provide: Auth, useClass: FakeAuth },
            ],
        });
        backend = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        // First: if verify() fails, the fake clock must not leak into the next tests.
        vi.useRealTimers();
        backend.verify();
    });

    /** Opens the page, which asks for the day, and answers with these habits. */
    async function renderPageWith(
        ...habits: HabitProgress[]
    ): Promise<ComponentFixture<BadgesPage>> {
        const fixture = TestBed.createComponent(BadgesPage);
        await settle();
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, habits));
        await settle();
        await fixture.whenStable();
        return fixture;
    }

    /** Piano every day: 12 days in a row, 20 at best, 62 check-ins. */
    function piano(): HabitProgress {
        const habit = dailyHabit("Piano", 1, 1);
        return {
            ...habit,
            streak: 12,
            bestStreak: 20,
            totalCheckIns: 62,
            badges: earnedBadges("DAILY", 20, 62),
        };
    }

    /** Each tile as one line: its icon, label and status. */
    function tiles(fixture: ComponentFixture<BadgesPage>): string[] {
        return [...fixture.nativeElement.querySelectorAll(".tile")].map((tile: HTMLElement) =>
            [...tile.querySelectorAll("span")].map((part) => part.textContent!.trim()).join(" "),
        );
    }

    it("shows the badges earned by each habit, then the next one of each kind", async () => {
        const fixture = await renderPageWith(piano());

        expect(fixture.nativeElement.querySelector("h2").textContent).toBe("Piano");
        expect(tiles(fixture)).toEqual([
            "🔥 7 days in a row Earned",
            "🔥 30 days in a row 12 of 30",
            "⭐ First check-in Earned",
            "⭐ 10 times Earned",
            "⭐ 50 times Earned",
            "⭐ 100 times 62 of 100",
        ]);
    });

    it("tells how many badges were earned", async () => {
        const fixture = await renderPageWith(piano(), dailyHabit("Read", 1, 1));

        expect(fixture.nativeElement.querySelector(".summary").textContent).toContain(
            "5 badges earned",
        );
    });

    it("shows the earned badges differently from the ones to earn", async () => {
        const fixture = await renderPageWith(piano());

        const earned = fixture.nativeElement.querySelectorAll(".tile.earned");
        expect(earned.length).toBe(4);
    });

    it("offers to create the first habit when there is none", async () => {
        const fixture = await renderPageWith();

        expect(fixture.nativeElement.textContent).toContain("No habits yet.");
    });

    it("does not ask the server when the habits are known on the phone", async () => {
        const store = TestBed.inject(HabitStore);
        const refreshed = store.refresh();
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [piano()]));
        await refreshed;

        const fixture = TestBed.createComponent(BadgesPage);
        await fixture.whenStable();

        expect(tiles(fixture)).toHaveLength(6);
    });

    it("says so when the server cannot be reached, and tries again", async () => {
        const fixture = TestBed.createComponent(BadgesPage);
        await settle();
        backend.expectOne(`/api/days/${TEST_DAY}`).error(new ProgressEvent("error"));
        await settle();
        await fixture.whenStable();
        expect(fixture.nativeElement.textContent).toContain("The server cannot be reached.");

        fixture.nativeElement.querySelector("button").click();
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [piano()]));
        await settle();
        await fixture.whenStable();

        expect(tiles(fixture)).toHaveLength(6);
    });

    it("links back to today", async () => {
        const fixture = await renderPageWith(piano());

        const back = fixture.nativeElement.querySelector("header a");
        expect(back.textContent).toBe("Back");
        expect(back.getAttribute("href")).toBe("/");
    });
});
