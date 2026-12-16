import { dayOverview } from "../habits/day-overview";
import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { DayOverview, HabitProgress } from "../habits/habit";
import { dailyHabit, settle, TEST_DAY } from "../habits/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { TodayPage } from "./today-page";

describe("TodayPage", () => {
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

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

    async function renderPage(): Promise<ComponentFixture<TodayPage>> {
        const fixture = TestBed.createComponent(TodayPage);
        await update(fixture);
        return fixture;
    }

    /** Lets the promises run (answers, the phone's storage), then shows the result. */
    async function update(fixture: ComponentFixture<TodayPage>): Promise<void> {
        await settle();
        await fixture.whenStable();
    }

    async function answer(fixture: ComponentFixture<TodayPage>, overview: DayOverview) {
        backend.expectOne(`/api/days/${overview.date}`).flush(overview);
        await update(fixture);
    }

    function cannotReachServer(): void {
        backend.expectOne(`/api/days/${TEST_DAY}`).error(new ProgressEvent("error"));
    }

    async function renderPageWith(
        ...habits: HabitProgress[]
    ): Promise<ComponentFixture<TodayPage>> {
        const fixture = await renderPage();
        await answer(fixture, dayOverview(TEST_DAY, habits));
        return fixture;
    }

    function text(fixture: ComponentFixture<TodayPage>): string {
        return fixture.nativeElement.textContent;
    }

    function status(fixture: ComponentFixture<TodayPage>): string {
        return fixture.nativeElement.querySelector("header [role=status]").textContent.trim();
    }

    function click(fixture: ComponentFixture<TodayPage>, selector: string): void {
        fixture.nativeElement.querySelector(selector).click();
        fixture.detectChanges();
    }

    describe("showing the day", () => {
        it("shows the phone's current day as the title", async () => {
            const fixture = await renderPageWith();

            expect(fixture.nativeElement.querySelector("h1").textContent).toBe(
                "samedi 12 décembre",
            );
        });

        it("writes the first day of a month as French does", async () => {
            vi.setSystemTime(new Date(2027, 0, 1, 9, 0));
            const fixture = await renderPage();
            await answer(fixture, dayOverview("2027-01-01", []));

            expect(text(fixture)).toContain("vendredi 1er janvier");
        });

        it("shows each habit with its progress, in the order sent by the server", async () => {
            const fixture = await renderPageWith(
                dailyHabit("Drink water", 2, 3),
                dailyHabit("Stretch", 0, 1),
            );

            const items = fixture.nativeElement.querySelectorAll("li");
            expect(items.length).toBe(2);
            expect(items[0].textContent).toContain("Drink water");
            expect(items[0].textContent).toContain("2/3 aujourd'hui");
            expect(items[1].textContent).toContain("Stretch");
        });

        it("shows the user's level, points and badges above the habits", async () => {
            const fixture = await renderPageWith(
                dailyHabit("Drink water", 3, 3),
                dailyHabit("Piano", 1, 1),
            );

            const level = fixture.nativeElement.querySelector("app-level-card");
            expect(level.textContent).toContain("Niveau 1");
            expect(level.textContent).toContain("80 XP");
            // The first check-in of each habit.
            expect(level.textContent).toContain("2 badges");
        });

        it("offers to create the first habit when there is none", async () => {
            const fixture = await renderPageWith();

            expect(fixture.nativeElement.querySelector("app-level-card")).toBeNull();
            expect(text(fixture)).toContain("Aucune habitude pour l'instant.");
            const link = fixture.nativeElement.querySelector(".message a.button");
            expect(link.textContent).toContain("Créer ta première habitude");
            expect(link.getAttribute("href")).toBe("/habits/new");
        });

        it("says it is loading until the server answers", async () => {
            const fixture = await renderPage();

            expect(text(fixture)).toContain("Chargement…");
            backend.expectOne(`/api/days/${TEST_DAY}`);
        });

        it("offers to try again when the server cannot be reached", async () => {
            const fixture = await renderPage();
            cannotReachServer();
            await update(fixture);
            expect(text(fixture)).toContain("Le serveur est injoignable.");

            click(fixture, "button");
            await answer(fixture, dayOverview(TEST_DAY, [dailyHabit("Drink water", 0, 3)]));

            expect(text(fixture)).toContain("Drink water");
        });

        it("shows the habits saved on the phone at once, then the server's", async () => {
            await TestBed.inject(LocalStore).set(
                "overview",
                dayOverview(TEST_DAY, [dailyHabit("Drink water", 1, 3)]),
            );

            const fixture = await renderPage();
            expect(text(fixture)).toContain("1/3 aujourd'hui");

            await answer(fixture, dayOverview(TEST_DAY, [dailyHabit("Drink water", 2, 3)]));
            expect(text(fixture)).toContain("2/3 aujourd'hui");
        });

        it("says it shows the saved habits when the server cannot be reached", async () => {
            await TestBed.inject(LocalStore).set(
                "overview",
                dayOverview(TEST_DAY, [dailyHabit("Drink water", 1, 3)]),
            );
            const fixture = await renderPage();

            cannotReachServer();
            await update(fixture);

            expect(text(fixture)).toContain("1/3 aujourd'hui");
            expect(status(fixture)).toBe("Hors ligne · données enregistrées sur ce téléphone");
        });

        it("shows the new day when the app comes back on screen the next morning", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 3, 3));

            vi.setSystemTime(new Date(2026, 11, 13, 8, 0));
            document.dispatchEvent(new Event("visibilitychange"));
            await answer(fixture, dayOverview("2026-12-13", [dailyHabit("Drink water", 0, 3)]));

            expect(text(fixture)).toContain("dimanche 13 décembre");
            expect(text(fixture)).toContain("0/3 aujourd'hui");
        });

        it("reloads the day when the phone gets its network back", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            window.dispatchEvent(new Event("online"));
            await answer(fixture, dayOverview(TEST_DAY, [dailyHabit("Drink water", 2, 3)]));

            expect(text(fixture)).toContain("2/3 aujourd'hui");
        });

        it("reloads the day when the app comes back on screen the same day", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            vi.setSystemTime(new Date(2026, 11, 12, 18, 0));
            document.dispatchEvent(new Event("visibilitychange"));
            await answer(fixture, dayOverview(TEST_DAY, [dailyHabit("Drink water", 2, 3)]));

            expect(text(fixture)).toContain("2/3 aujourd'hui");
        });
    });

    describe("checking in", () => {
        it("shows the check-in and its points at once, before the server answers", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            click(fixture, "button.main");

            expect(text(fixture)).toContain("2/3 aujourd'hui");
            expect(fixture.nativeElement.querySelector(".points").textContent).toBe("20 XP");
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

        it("says it is saving until the server has the check-in", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            click(fixture, "button.main");
            expect(status(fixture)).toBe("Enregistrement…");

            await settle();
            backend.expectOne({ method: "PUT" }).flush({});
            await update(fixture);
            expect(status(fixture)).toBe("");
        });

        it("keeps the check-in and says it will be sent when the server cannot be reached", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            click(fixture, "button.main");
            await settle();
            backend.expectOne({ method: "PUT" }).error(new ProgressEvent("error"));
            await update(fixture);

            expect(text(fixture)).toContain("2/3 aujourd'hui");
            expect(status(fixture)).toBe("Hors ligne · 1 modification à envoyer");
        });

        it("takes the check-in back and says so when the server refuses it", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            click(fixture, "button.main");
            await settle();
            backend.expectOne({ method: "PUT" }).flush(null, {
                status: 404,
                statusText: "Not Found",
            });
            await update(fixture);

            expect(text(fixture)).toContain("1/3 aujourd'hui");
            expect(fixture.nativeElement.querySelector("[role=alert]").textContent).toContain(
                "Une modification n'a pas pu être enregistrée\u00a0: elle a été annulée.",
            );

            // Dismissing asks the server for the day again: the phone's data may be outdated.
            click(fixture, "[role=alert] button");
            await answer(fixture, dayOverview(TEST_DAY, []));
            expect(fixture.nativeElement.querySelector("[role=alert]")).toBeNull();
            expect(text(fixture)).toContain("Aucune habitude pour l'instant.");
        });
    });

    describe("undoing", () => {
        it("removes the last check-in at once and tells the server", async () => {
            const habit = dailyHabit("Drink water", 2, 3);
            const fixture = await renderPageWith(habit);

            click(fixture, "button.undo");

            expect(text(fixture)).toContain("1/3 aujourd'hui");
            await settle();
            const lastCheckIn = habit.progress.checkIns[1];
            backend.expectOne({ method: "DELETE", url: `/api/check-ins/${lastCheckIn.id}` });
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
                "OK",
            );
        });

        it("offers to create a habit, with a + named for screen readers", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            const link = fixture.nativeElement.querySelector("header a.new-habit");
            expect(link.getAttribute("href")).toBe("/habits/new");
            expect(link.textContent.trim()).toBe("+");
            expect(link.getAttribute("aria-label")).toBe("Nouvelle habitude");
        });
    });

    describe("signing out", () => {
        it("signs out at once when every change is sent", async () => {
            vi.spyOn(window, "confirm");
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            click(fixture, "footer button");
            await update(fixture);

            expect(window.confirm).not.toHaveBeenCalled();
            expect(TestBed.inject(Auth).signedIn()).toBe(false);
        });

        it("asks first when changes are not sent yet, and stays signed in if not confirmed", async () => {
            vi.spyOn(window, "confirm").mockReturnValue(false);
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));
            click(fixture, "button.main");
            await settle();
            backend.expectOne({ method: "PUT" }).error(new ProgressEvent("error"));

            click(fixture, "footer button");
            await update(fixture);

            expect(window.confirm).toHaveBeenCalledWith(
                "1 modification pas encore envoyée sera perdue. Se déconnecter quand même\u00a0?",
            );
            expect(TestBed.inject(Auth).signedIn()).toBe(true);
        });

        it("signs out when the loss of the changes is confirmed", async () => {
            vi.spyOn(window, "confirm").mockReturnValue(true);
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));
            click(fixture, "button.main");
            await settle();
            backend.expectOne({ method: "PUT" }).error(new ProgressEvent("error"));

            click(fixture, "footer button");
            await update(fixture);

            expect(TestBed.inject(Auth).signedIn()).toBe(false);
        });
    });
});
