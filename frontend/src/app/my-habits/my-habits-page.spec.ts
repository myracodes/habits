import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { dayOverview } from "../habits/day-overview";
import { Category, DayOverview, HabitProgress } from "../habits/habit";
import { dailyHabit, dueOn, inMonths, settle, TEST_DAY, yearlyHabit } from "../habits/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { MyHabitsPage } from "./my-habits-page";

describe("MyHabitsPage", () => {
    const health: Category = {
        id: crypto.randomUUID(),
        name: "Health",
        colour: "MINT",
        position: 0,
    };
    const leisure: Category = {
        id: crypto.randomUUID(),
        name: "Leisure",
        colour: "ROSE",
        position: 1,
    };
    const inCategory = (habit: HabitProgress, { id }: Category) => ({ ...habit, categoryId: id });

    let backend: HttpTestingController;

    beforeEach(() => {
        // TEST_DAY is a Saturday.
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
        vi.useRealTimers();
        backend.verify();
    });

    async function renderPage(): Promise<ComponentFixture<MyHabitsPage>> {
        const fixture = TestBed.createComponent(MyHabitsPage);
        await update(fixture);
        return fixture;
    }

    /** Opens the page, which asks for the day, and answers with this overview. */
    async function renderPageWith(overview: DayOverview): Promise<ComponentFixture<MyHabitsPage>> {
        const fixture = await renderPage();
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(overview);
        await update(fixture);
        return fixture;
    }

    async function update(fixture: ComponentFixture<MyHabitsPage>): Promise<void> {
        await settle();
        await fixture.whenStable();
    }

    function links(fixture: ComponentFixture<MyHabitsPage>): HTMLAnchorElement[] {
        return [...fixture.nativeElement.querySelectorAll("li a")];
    }

    /** What is shown, in its order: the titles of the groups and the names of the habits. */
    function content(fixture: ComponentFixture<MyHabitsPage>): string[] {
        return [...fixture.nativeElement.querySelectorAll("h2, .name")].map(
            (element: HTMLElement) => element.textContent!.trim(),
        );
    }

    it("opens the form of each habit", async () => {
        const water = dailyHabit("Drink water", 1, 3);
        const fixture = await renderPageWith(dayOverview(TEST_DAY, [water]));

        expect(fixture.nativeElement.querySelector("h1").textContent).toBe("Mes habitudes");
        expect(links(fixture).map((link) => link.getAttribute("href"))).toEqual([
            `/habits/${water.id}`,
        ]);
    });

    it("lists the habits of every day and every month, with what they ask for", async () => {
        const fixture = await renderPageWith(
            dayOverview(TEST_DAY, [
                dailyHabit("Drink water", 1, 3),
                inMonths(yearlyHabit("See the dentist", 1), 2, 4),
                dueOn(dailyHabit("Yoga", 0, 1), "MONDAY", "FRIDAY"),
            ]),
        );

        expect(
            links(fixture).map((link) => [
                link.querySelector(".name")!.textContent,
                link.querySelector(".frequency")!.textContent!.trim(),
            ]),
        ).toEqual([
            ["Drink water", "3 fois par jour"],
            ["See the dentist", "1 fois par an · entre février et avril"],
            ["Yoga", "1 fois par jour · lun., ven."],
        ]);
    });

    it("says the days in words to screen readers, instead of their short names", async () => {
        const fixture = await renderPageWith(
            dayOverview(TEST_DAY, [dueOn(dailyHabit("Yoga", 0, 1), "MONDAY", "FRIDAY")]),
        );

        const [yoga] = links(fixture);
        expect(yoga.querySelector(".frequency")!.getAttribute("aria-hidden")).toBe("true");
        expect(yoga.querySelector(".visually-hidden")!.textContent!.trim()).toBe(
            ", 1 fois par jour, lundi et vendredi",
        );
    });

    it("groups the habits under the names of their categories, those without one last", async () => {
        const fixture = await renderPageWith(
            dayOverview(
                TEST_DAY,
                [
                    dailyHabit("Read", 0, 1),
                    inCategory(dailyHabit("Piano", 0, 1), leisure),
                    inCategory(dailyHabit("Vitamins", 0, 1), health),
                ],
                [health, leisure],
            ),
        );

        expect(content(fixture)).toEqual([
            "Health",
            "Vitamins",
            "Leisure",
            "Piano",
            "Sans catégorie",
            "Read",
        ]);
        const groups = [...fixture.nativeElement.querySelectorAll(".group")];
        expect(groups.map((group: HTMLElement) => group.dataset["colour"])).toEqual([
            "MINT",
            "ROSE",
            undefined,
        ]);
    });

    it("is a single list without titles while no habit has a category", async () => {
        const fixture = await renderPageWith(
            dayOverview(TEST_DAY, [dailyHabit("Read", 0, 1)], [health]),
        );

        expect(content(fixture)).toEqual(["Read"]);
    });

    it("leaves out the archived habits, and offers to create one when none is left", async () => {
        const piano = { ...dailyHabit("Piano", 0, 1), archivedOn: "2026-12-10" };
        const fixture = await renderPageWith(dayOverview(TEST_DAY, [piano]));

        expect(fixture.nativeElement.textContent).not.toContain("Piano");
        expect(fixture.nativeElement.textContent).toContain(
            "Aucune habitude suivie pour l'instant.",
        );
        expect(fixture.nativeElement.querySelector("a.button").getAttribute("href")).toBe(
            "/habits/new",
        );
    });

    it("offers to try again when the server cannot be reached", async () => {
        const fixture = await renderPage();
        expect(fixture.nativeElement.textContent).toContain("Chargement…");
        backend.expectOne(`/api/days/${TEST_DAY}`).error(new ProgressEvent("error"));
        await update(fixture);
        expect(fixture.nativeElement.textContent).toContain("Le serveur est injoignable.");

        fixture.nativeElement.querySelector("[role=alert] button").click();
        backend
            .expectOne(`/api/days/${TEST_DAY}`)
            .flush(dayOverview(TEST_DAY, [dailyHabit("Read", 0, 1)]));
        await update(fixture);

        expect(content(fixture)).toEqual(["Read"]);
    });
});
