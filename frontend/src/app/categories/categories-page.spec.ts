import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { dayOverview } from "../habits/day-overview";
import { Category, DayOverview } from "../habits/habit";
import { dailyHabit, settle, TEST_DAY } from "../habits/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { CategoriesPage } from "./categories-page";

describe("CategoriesPage", () => {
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
    const home: Category = { id: crypto.randomUUID(), name: "Home", colour: "SKY", position: 2 };

    let backend: HttpTestingController;

    beforeEach(() => {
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

    /** Opens the page, which asks for the day, and answers with this overview. */
    async function renderPageWith(
        overview: DayOverview,
    ): Promise<ComponentFixture<CategoriesPage>> {
        const fixture = TestBed.createComponent(CategoriesPage);
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(overview);
        await update(fixture);
        return fixture;
    }

    async function update(fixture: ComponentFixture<CategoriesPage>): Promise<void> {
        await settle();
        await fixture.whenStable();
    }

    /** Each category as shown: its name and the number of its habits. */
    function rows(fixture: ComponentFixture<CategoriesPage>): string[][] {
        return [...fixture.nativeElement.querySelectorAll(".category")].map((row: HTMLElement) => [
            row.querySelector(".name")!.textContent!.trim(),
            row.querySelector(".count")!.textContent!.trim(),
        ]);
    }

    function button(fixture: ComponentFixture<CategoriesPage>, label: string): HTMLButtonElement {
        return fixture.nativeElement.querySelector(`button[aria-label="${label}"]`);
    }

    it("lists the categories in their order, with the number of their habits", async () => {
        const vitamins = { ...dailyHabit("Vitamins", 0, 1), categoryId: health.id };
        const water = { ...dailyHabit("Drink water", 0, 3), categoryId: health.id };
        const piano = { ...dailyHabit("Piano", 0, 1), categoryId: leisure.id };

        const fixture = await renderPageWith(
            dayOverview(TEST_DAY, [water, piano, vitamins], [health, leisure, home]),
        );

        expect(fixture.nativeElement.querySelector("h1").textContent).toBe("Catégories");
        expect(rows(fixture)).toEqual([
            ["Health", "2 habitudes"],
            ["Leisure", "1 habitude"],
            ["Home", "0 habitude"],
        ]);
    });

    it("opens a category, or a new one", async () => {
        const fixture = await renderPageWith(dayOverview(TEST_DAY, [], [health]));

        expect(fixture.nativeElement.querySelector(".category a").getAttribute("href")).toBe(
            `/settings/categories/${health.id}`,
        );
        expect(fixture.nativeElement.querySelector("a.primary").getAttribute("href")).toBe(
            "/settings/categories/new",
        );
    });

    it("links back to the settings", async () => {
        const fixture = await renderPageWith(dayOverview(TEST_DAY, []));

        const back = fixture.nativeElement.querySelector("header a");
        expect(back.textContent).toBe("Retour");
        expect(back.getAttribute("href")).toBe("/settings");
    });

    it("moves a category up or down, but not beyond the ends", async () => {
        const fixture = await renderPageWith(dayOverview(TEST_DAY, [], [health, leisure, home]));

        expect(button(fixture, "Monter Health").disabled).toBe(true);
        expect(button(fixture, "Descendre Home").disabled).toBe(true);

        button(fixture, "Monter Home").click();
        await update(fixture);

        expect(rows(fixture).map(([name]) => name)).toEqual(["Health", "Home", "Leisure"]);
        backend.expectOne({ method: "PUT", url: `/api/categories/${home.id}` }).flush(home);
        await update(fixture);
        backend.expectOne({ method: "PUT", url: `/api/categories/${leisure.id}` });
    });

    it("says what a category is for, when there is none yet", async () => {
        const fixture = await renderPageWith(dayOverview(TEST_DAY, []));

        expect(rows(fixture)).toEqual([]);
        expect(fixture.nativeElement.textContent).toContain(
            "Une catégorie regroupe des habitudes, par exemple Santé ou Loisirs.",
        );
    });

    it("says so when the server cannot be reached, and tries again", async () => {
        const fixture = TestBed.createComponent(CategoriesPage);
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).error(new ProgressEvent("error"));
        await update(fixture);

        expect(fixture.nativeElement.textContent).toContain("Le serveur est injoignable.");

        fixture.nativeElement.querySelector(".note button").click();
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [], [health]));
        await update(fixture);

        expect(rows(fixture)).toEqual([["Health", "0 habitude"]]);
    });
});
