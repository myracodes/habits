import { dayOverview } from "../habits/day-overview";
import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { DayOfWeek, DayOverview, HabitProgress } from "../habits/habit";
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

            expect(fixture.nativeElement.querySelector("h1").textContent).toBe("samedi 12 déc.");
        });

        it("writes the first day of a month as French does", async () => {
            vi.setSystemTime(new Date(2027, 0, 1, 9, 0));
            const fixture = await renderPage();
            await answer(fixture, dayOverview("2027-01-01", []));

            expect(text(fixture)).toContain("vendredi 1er janv.");
        });

        it("shows each habit with its progress, in the order sent by the server", async () => {
            const fixture = await renderPageWith(
                dailyHabit("Drink water", 2, 3),
                dailyHabit("Stretch", 0, 1),
            );

            const items = fixture.nativeElement.querySelectorAll("li");
            expect(items.length).toBe(2);
            expect(items[0].textContent).toContain("Drink water");
            expect(items[0].textContent).toContain("2/3");
            expect(items[1].textContent).toContain("Stretch");
        });

        it("opens the level and the badges with a button named for screen readers", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 3, 3));

            const trophy = fixture.nativeElement.querySelector("header a.level");
            expect(trophy.getAttribute("href")).toBe("/badges");
            expect(trophy.getAttribute("aria-label")).toBe("Niveau et badges");
        });

        it("opens the account, even without habits", async () => {
            const fixture = await renderPageWith();

            const link = fixture.nativeElement.querySelector("header a.account");
            expect(link.getAttribute("href")).toBe("/account");
            expect(link.getAttribute("aria-label")).toBe("Compte");
        });

        it("offers to create the first habit when there is none", async () => {
            const fixture = await renderPageWith();

            expect(fixture.nativeElement.querySelector("header a.level")).toBeNull();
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
            expect(text(fixture)).toContain("1/3");

            await answer(fixture, dayOverview(TEST_DAY, [dailyHabit("Drink water", 2, 3)]));
            expect(text(fixture)).toContain("2/3");
        });

        it("says it shows the saved habits when the server cannot be reached", async () => {
            await TestBed.inject(LocalStore).set(
                "overview",
                dayOverview(TEST_DAY, [dailyHabit("Drink water", 1, 3)]),
            );
            const fixture = await renderPage();

            cannotReachServer();
            await update(fixture);

            expect(text(fixture)).toContain("1/3");
            expect(status(fixture)).toBe("Hors ligne · données enregistrées sur ce téléphone");
        });

        it("shows the new day when the app comes back on screen the next morning", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 3, 3));

            vi.setSystemTime(new Date(2026, 11, 13, 8, 0));
            document.dispatchEvent(new Event("visibilitychange"));
            await answer(fixture, dayOverview("2026-12-13", [dailyHabit("Drink water", 0, 3)]));

            expect(text(fixture)).toContain("dimanche 13 déc.");
            expect(text(fixture)).toContain("0/3");
        });

        it("reloads the day when the phone gets its network back", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            window.dispatchEvent(new Event("online"));
            await answer(fixture, dayOverview(TEST_DAY, [dailyHabit("Drink water", 2, 3)]));

            expect(text(fixture)).toContain("2/3");
        });

        it("reloads the day when the app comes back on screen the same day", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            vi.setSystemTime(new Date(2026, 11, 12, 18, 0));
            document.dispatchEvent(new Event("visibilitychange"));
            await answer(fixture, dayOverview(TEST_DAY, [dailyHabit("Drink water", 2, 3)]));

            expect(text(fixture)).toContain("2/3");
        });
    });

    describe("checking in", () => {
        it("shows the check-in at once, before the server answers", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            click(fixture, "button.main");

            expect(text(fixture)).toContain("2/3");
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

            expect(text(fixture)).toContain("2/3");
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

            expect(text(fixture)).toContain("1/3");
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

            expect(text(fixture)).toContain("1/3");
            await settle();
            const lastCheckIn = habit.progress.checkIns[1];
            backend.expectOne({ method: "DELETE", url: `/api/check-ins/${lastCheckIn.id}` });
        });
    });

    describe("habits due on some days only", () => {
        function dueOn(habit: HabitProgress, ...days: DayOfWeek[]): HabitProgress {
            return { ...habit, frequency: { ...habit.frequency, days } };
        }

        function names(fixture: ComponentFixture<TodayPage>): string[] {
            return [...fixture.nativeElement.querySelectorAll("li .name")].map(
                (name: HTMLElement) => name.textContent!,
            );
        }

        // TEST_DAY is a Saturday.
        const habits = () => [
            dueOn(dailyHabit("Vitamins", 0, 1), "SUNDAY"),
            dueOn(dailyHabit("Yoga", 0, 1), "SATURDAY", "SUNDAY"),
            dailyHabit("Piano", 0, 1),
        ];

        it("shows only the habits due today", async () => {
            const fixture = await renderPageWith(...habits());

            expect(names(fixture)).toEqual(["Yoga", "Piano"]);
        });

        it("shows every habit while editing, with the days of those due on some days only", async () => {
            const fixture = await renderPageWith(...habits());

            click(fixture, "header button.edit");
            await update(fixture);

            expect(names(fixture)).toEqual(["Vitamins", "Yoga", "Piano"]);
            const rows = fixture.nativeElement.querySelectorAll("li");
            expect(rows[0].querySelector(".period").textContent).toBe("le dimanche");
            expect(rows[1].querySelector(".period").textContent).toBe("sam., dim.");
            expect(rows[2].querySelector(".period")).toBeNull();
            expect(rows[1].querySelector("a").getAttribute("aria-label")).toBe(
                "Modifier Yoga, samedi et dimanche",
            );
        });

        it("says when nothing is planned today, and still offers to edit the habits", async () => {
            const fixture = await renderPageWith(dueOn(dailyHabit("Vitamins", 0, 1), "SUNDAY"));

            expect(text(fixture)).toContain("Rien de prévu aujourd'hui.");
            expect(text(fixture)).not.toContain("Créer ta première habitude");
            expect(fixture.nativeElement.querySelector("header button.edit")).not.toBeNull();
        });
    });

    describe("editing", () => {
        it("turns each habit into a link to its form", async () => {
            const habit = dailyHabit("Drink water", 1, 3);
            const fixture = await renderPageWith(habit);

            const pencil = fixture.nativeElement.querySelector("header button.edit");
            expect(pencil.getAttribute("aria-label")).toBe("Modifier les habitudes");
            click(fixture, "header button.edit");

            expect(fixture.nativeElement.querySelector("li a").getAttribute("href")).toBe(
                `/habits/${habit.id}`,
            );
            expect(pencil.getAttribute("aria-label")).toBe("Terminer");
        });

        it("offers to create a habit, with a button named for screen readers", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            const link = fixture.nativeElement.querySelector("header a.new-habit");
            expect(link.getAttribute("href")).toBe("/habits/new");
            expect(link.getAttribute("aria-label")).toBe("Nouvelle habitude");
        });
    });
});
