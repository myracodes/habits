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

    /** These parts of each tile, as one line. */
    function tiles(fixture: ComponentFixture<BadgesPage>, parts: string[]): string[] {
        return [...fixture.nativeElement.querySelectorAll(".tile")].map((tile: HTMLElement) =>
            parts.map((part) => tile.querySelector(part)!.textContent!.trim()).join(" "),
        );
    }

    /** Each tile as seen: its icon, its name and the mark in its corner. */
    function shownTiles(fixture: ComponentFixture<BadgesPage>): string[] {
        return tiles(fixture, [".icon", ".label", ".mark"]);
    }

    it("shows the user's level above the badges", async () => {
        const fixture = await renderPageWith(piano());

        expect(fixture.nativeElement.querySelector("h1").textContent).toBe("Niveau et badges");
        const level = fixture.nativeElement.querySelector("app-level-card");
        // Done today: 10 points for the check-in, 20 for the day completed.
        expect(level.textContent).toContain("Niveau 1");
        expect(level.textContent).toContain("30 XP");
    });

    it("shows the badges earned by each habit, then the next one of each kind", async () => {
        const fixture = await renderPageWith(piano());

        expect(fixture.nativeElement.querySelector("h2").textContent).toBe("Piano");
        expect(shownTiles(fixture)).toEqual([
            "🔥 7 jours d'affilée ✓",
            "🔥 30 jours d'affilée 12/30",
            "⭐ Première fois ✓",
            "⭐ 10 fois ✓",
            "⭐ 50 fois ✓",
            "⭐ 100 fois 62/100",
        ]);
    });

    it("tells screen readers what the marks mean", async () => {
        const fixture = await renderPageWith(piano());

        expect(tiles(fixture, [".label", ".visually-hidden"])).toEqual([
            "7 jours d'affilée Gagné",
            "30 jours d'affilée 12 sur 30",
            "Première fois Gagné",
            "10 fois Gagné",
            "50 fois Gagné",
            "100 fois 62 sur 100",
        ]);
        for (const hidden of fixture.nativeElement.querySelectorAll(".mark, .icon")) {
            expect(hidden.getAttribute("aria-hidden")).toBe("true");
        }
    });

    it("writes large numbers with a separator", async () => {
        const fixture = await renderPageWith({
            ...piano(),
            totalCheckIns: 623,
            badges: earnedBadges("DAILY", 20, 623),
        });

        // French groups the thousands with a narrow no-break space.
        expect(shownTiles(fixture).at(-1)).toBe("⭐ 1\u202f000 fois 623/1\u202f000");
    });

    it("tells how many badges were earned", async () => {
        const fixture = await renderPageWith(piano(), dailyHabit("Read", 1, 1));

        expect(fixture.nativeElement.querySelector(".summary").textContent).toContain(
            "5 badges gagnés",
        );
    });

    it("shows the earned badges differently from the ones to earn", async () => {
        const fixture = await renderPageWith(piano());

        const earned = fixture.nativeElement.querySelectorAll(".tile.earned");
        expect(earned.length).toBe(4);
    });

    it("offers to create the first habit when there is none", async () => {
        const fixture = await renderPageWith();

        expect(fixture.nativeElement.textContent).toContain("Aucune habitude pour l'instant.");
        expect(fixture.nativeElement.querySelector("app-level-card")).toBeNull();
    });

    it("does not ask the server when the habits are known on the phone", async () => {
        const store = TestBed.inject(HabitStore);
        const refreshed = store.refresh();
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [piano()]));
        await refreshed;

        const fixture = TestBed.createComponent(BadgesPage);
        await fixture.whenStable();

        expect(shownTiles(fixture)).toHaveLength(6);
    });

    it("says so when the server cannot be reached, and tries again", async () => {
        const fixture = TestBed.createComponent(BadgesPage);
        await settle();
        backend.expectOne(`/api/days/${TEST_DAY}`).error(new ProgressEvent("error"));
        await settle();
        await fixture.whenStable();
        expect(fixture.nativeElement.textContent).toContain("Le serveur est injoignable.");

        fixture.nativeElement.querySelector("button").click();
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [piano()]));
        await settle();
        await fixture.whenStable();

        expect(shownTiles(fixture)).toHaveLength(6);
    });

    it("links back to today", async () => {
        const fixture = await renderPageWith(piano());

        const back = fixture.nativeElement.querySelector("header a");
        expect(back.textContent).toBe("Retour");
        expect(back.getAttribute("href")).toBe("/");
    });
});
