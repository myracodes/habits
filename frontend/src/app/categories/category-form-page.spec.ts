import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { dayOverview } from "../habits/day-overview";
import { Category } from "../habits/habit";
import { HabitStore } from "../habits/habit-store";
import { settle, TEST_DAY } from "../habits/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { CategoryFormPage } from "./category-form-page";

describe("CategoryFormPage", () => {
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    const health: Category = {
        id: crypto.randomUUID(),
        name: "Health",
        colour: "LEMON",
        position: 0,
    };
    const leisure: Category = {
        id: crypto.randomUUID(),
        name: "Leisure",
        colour: "PEACH",
        position: 4,
    };

    let backend: HttpTestingController;
    let router: Router;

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
        router = TestBed.inject(Router);
        vi.spyOn(router, "navigateByUrl").mockResolvedValue(true);
    });

    afterEach(() => {
        // First: if verify() fails, the fake clock and the spies must not leak into the next tests.
        vi.useRealTimers();
        vi.restoreAllMocks();
        backend.verify();
    });

    /** The phone knows these categories: the server answered with them. */
    async function knowing(...categories: Category[]): Promise<void> {
        const store = TestBed.inject(HabitStore);
        const refreshed = store.refresh();
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [], categories));
        await refreshed;
    }

    async function renderForm(categoryId?: string): Promise<ComponentFixture<CategoryFormPage>> {
        const fixture = TestBed.createComponent(CategoryFormPage);
        if (categoryId !== undefined) {
            fixture.componentRef.setInput("categoryId", categoryId);
        }
        await update(fixture);
        return fixture;
    }

    async function update(fixture: ComponentFixture<CategoryFormPage>): Promise<void> {
        await settle();
        await fixture.whenStable();
    }

    function element<T extends HTMLElement>(
        fixture: ComponentFixture<CategoryFormPage>,
        selector: string,
    ): T {
        return fixture.nativeElement.querySelector(selector);
    }

    function type(fixture: ComponentFixture<CategoryFormPage>, value: string): void {
        const input = element<HTMLInputElement>(fixture, "#category-name");
        input.value = value;
        input.dispatchEvent(new Event("input"));
    }

    /** The swatches: their colour name for screen readers, and whether it is the chosen one. */
    function colours(fixture: ComponentFixture<CategoryFormPage>) {
        return [...fixture.nativeElement.querySelectorAll("label.colour")].map(
            (colour: HTMLElement) => ({
                name: colour.textContent!.trim(),
                checked: colour.querySelector("input")!.checked,
            }),
        );
    }

    function chosenColour(fixture: ComponentFixture<CategoryFormPage>): string | undefined {
        return colours(fixture).find(({ checked }) => checked)?.name;
    }

    async function choose(
        fixture: ComponentFixture<CategoryFormPage>,
        name: string,
    ): Promise<void> {
        for (const colour of fixture.nativeElement.querySelectorAll("label.colour")) {
            if (colour.textContent.trim() === name) {
                colour.querySelector("input").click();
            }
        }
        await fixture.whenStable();
    }

    async function submit(fixture: ComponentFixture<CategoryFormPage>): Promise<void> {
        element(fixture, "form").dispatchEvent(new Event("submit", { cancelable: true }));
        await settle();
        fixture.detectChanges();
    }

    describe("creating a category", () => {
        it("can be left without saving, back to the categories, from under the save button", async () => {
            const fixture = await renderForm();

            const actions = [...fixture.nativeElement.querySelectorAll(".actions > *")];
            expect(actions.map((action) => action.textContent.trim())).toEqual([
                "Enregistrer",
                "Annuler",
            ]);
            expect(actions[1].getAttribute("href")).toBe("/settings/categories");
        });

        it("offers the eight colours, the first one not taken yet chosen", async () => {
            await knowing(health, leisure);
            const fixture = await renderForm();

            expect(element(fixture, "h1").textContent!.trim()).toBe("Nouvelle catégorie");
            expect(colours(fixture).map(({ name }) => name)).toEqual([
                "jaune",
                "pêche",
                "rose",
                "orchidée",
                "pervenche",
                "bleu",
                "ciel",
                "menthe",
            ]);
            expect(chosenColour(fixture)).toBe("rose");
        });

        it("saves the category after the others, then goes back to the categories", async () => {
            await knowing(health, leisure);
            const fixture = await renderForm();

            type(fixture, "  Home ");
            await choose(fixture, "ciel");
            await submit(fixture);

            expect(router.navigateByUrl).toHaveBeenCalledWith("/settings/categories");
            const request = backend.expectOne({ method: "PUT" });
            expect(request.request.url).toMatch(/^\/api\/categories\//);
            expect(request.request.url.split("/").at(-1)).toMatch(UUID);
            expect(request.request.body).toEqual({ name: "Home", colour: "SKY", position: 5 });
        });

        it("keeps what is being typed when new data arrive", async () => {
            await knowing(health);
            const fixture = await renderForm();
            type(fixture, "Home");
            // Shown before the data arrive: otherwise, the field would have nothing to lose.
            await fixture.whenStable();

            await knowing(health, leisure);
            await update(fixture);

            expect(element<HTMLInputElement>(fixture, "#category-name").value).toBe("Home");
        });

        it("asks for a name instead of sending a blank one", async () => {
            const fixture = await renderForm();

            type(fixture, "   ");
            await submit(fixture);

            expect(element(fixture, ".field-error").textContent).toBe(
                "Donne un nom à ta catégorie.",
            );
            expect(router.navigateByUrl).not.toHaveBeenCalled();
            backend.expectNone({ method: "PUT" });
        });

        it("refuses a name longer than the server accepts", async () => {
            const fixture = await renderForm();

            type(fixture, "a".repeat(51));
            await submit(fixture);

            expect(element(fixture, ".field-error").textContent).toBe("50 caractères au maximum.");
            backend.expectNone({ method: "PUT" });
        });
    });

    describe("editing a category", () => {
        it("is filled with the category, and saves it in the same place", async () => {
            await knowing(health, leisure);
            const fixture = await renderForm(leisure.id);

            expect(element(fixture, "h1").textContent!.trim()).toBe("Modifier la catégorie");
            expect(element<HTMLInputElement>(fixture, "#category-name").value).toBe("Leisure");
            expect(chosenColour(fixture)).toBe("pêche");

            type(fixture, "Fun");
            await choose(fixture, "menthe");
            await submit(fixture);

            const request = backend.expectOne({
                method: "PUT",
                url: `/api/categories/${leisure.id}`,
            });
            expect(request.request.body).toEqual({ name: "Fun", colour: "MINT", position: 4 });
        });

        it("asks the server when the category is not known on the phone yet", async () => {
            const fixture = await renderForm(health.id);

            backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [], [health]));
            await update(fixture);

            expect(element<HTMLInputElement>(fixture, "#category-name").value).toBe("Health");
        });

        it("says so when the category does not exist", async () => {
            const fixture = await renderForm(crypto.randomUUID());

            backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, []));
            await update(fixture);

            expect(fixture.nativeElement.textContent).toContain(
                "Cette catégorie n'a pas pu être chargée.",
            );
        });

        it("deletes the category once confirmed, then goes back to the categories", async () => {
            vi.spyOn(window, "confirm").mockReturnValue(true);
            await knowing(health);
            const fixture = await renderForm(health.id);

            element<HTMLButtonElement>(fixture, "button.danger").click();
            await settle();

            expect(window.confirm).toHaveBeenCalledWith(
                "Supprimer «\u00a0Health\u00a0»\u00a0? Ses habitudes restent, sans catégorie.",
            );
            expect(router.navigateByUrl).toHaveBeenCalledWith("/settings/categories");
            backend.expectOne({ method: "DELETE", url: `/api/categories/${health.id}` });
        });

        it("keeps the category when the deletion is not confirmed", async () => {
            vi.spyOn(window, "confirm").mockReturnValue(false);
            await knowing(health);
            const fixture = await renderForm(health.id);

            element<HTMLButtonElement>(fixture, "button.danger").click();
            await settle();

            backend.expectNone({ method: "DELETE" });
            expect(router.navigateByUrl).not.toHaveBeenCalled();
        });
    });
});
