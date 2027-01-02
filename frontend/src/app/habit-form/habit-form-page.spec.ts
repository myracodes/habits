import { dayOverview } from "../habits/day-overview";
import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { Category, DayOverview, HabitProgress } from "../habits/habit";
import { EVERY_DAY } from "../habits/frequency";
import { HabitStore } from "../habits/habit-store";
import {
    dailyHabit,
    habitHistory,
    inMonths,
    settle,
    TEST_DAY,
    weekHistory,
    yearlyHabit,
} from "../habits/testing";
import { WHOLE_YEAR } from "../habits/months";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { HabitFormPage } from "./habit-form-page";

describe("HabitFormPage", () => {
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    const dayUrl = `/api/days/${TEST_DAY}`;

    let backend: HttpTestingController;
    let router: Router;

    let water: HabitProgress;

    beforeEach(() => {
        // Only the clock is faked: Saturday 12 December 2026, 9:00 on the phone.
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(2026, 11, 12, 9, 0));
        water = dailyHabit("Drink water", 1, 3);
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

    async function renderNewHabitForm(): Promise<ComponentFixture<HabitFormPage>> {
        const fixture = TestBed.createComponent(HabitFormPage);
        await fixture.whenStable();
        return fixture;
    }

    /** The form of a habit opened from its address: the phone knows no habit yet. */
    async function openFormOf(habitId: string): Promise<ComponentFixture<HabitFormPage>> {
        const fixture = TestBed.createComponent(HabitFormPage);
        fixture.componentRef.setInput("habitId", habitId);
        await update(fixture);
        return fixture;
    }

    async function renderFormOf(habit: HabitProgress): Promise<ComponentFixture<HabitFormPage>> {
        const fixture = await openFormOf(habit.id);
        await answer(fixture, dayOverview(TEST_DAY, [habit]));
        return fixture;
    }

    async function answer(fixture: ComponentFixture<HabitFormPage>, overview: DayOverview) {
        backend.expectOne(dayUrl).flush(overview);
        await update(fixture);
    }

    async function update(fixture: ComponentFixture<HabitFormPage>): Promise<void> {
        await settle();
        await fixture.whenStable();
    }

    function field<T extends HTMLElement>(
        fixture: ComponentFixture<HabitFormPage>,
        selector: string,
    ): T {
        return fixture.nativeElement.querySelector(selector);
    }

    function type(fixture: ComponentFixture<HabitFormPage>, selector: string, value: string): void {
        const input = field<HTMLInputElement | HTMLSelectElement>(fixture, selector);
        input.value = value;
        // Like a browser: "input" while the value changes, "change" once it is chosen.
        input.dispatchEvent(new Event("input"));
        input.dispatchEvent(new Event("change"));
    }

    async function submit(fixture: ComponentFixture<HabitFormPage>): Promise<void> {
        field<HTMLFormElement>(fixture, "form").dispatchEvent(
            new Event("submit", { cancelable: true }),
        );
        await settle();
        fixture.detectChanges();
    }

    /** The day buttons: their letter, their name for screen readers, and whether they are ticked. */
    function days(fixture: ComponentFixture<HabitFormPage>) {
        return [...fixture.nativeElement.querySelectorAll("label.day")].map((day: HTMLElement) => ({
            letter: day.querySelector("[aria-hidden=true]")!.textContent,
            name: day.querySelector(".visually-hidden:not(input)")!.textContent,
            checked: day.querySelector("input")!.checked,
        }));
    }

    /** Taps the buttons of these days. */
    async function untick(fixture: ComponentFixture<HabitFormPage>, ...names: string[]) {
        for (const day of fixture.nativeElement.querySelectorAll("label.day")) {
            if (names.includes(day.querySelector(".visually-hidden:not(input)").textContent)) {
                day.querySelector("input").click();
            }
        }
        await fixture.whenStable();
    }

    function chosenDays(fixture: ComponentFixture<HabitFormPage>): string | undefined {
        return field(fixture, ".chosen")?.textContent?.trim();
    }

    function text(fixture: ComponentFixture<HabitFormPage>): string {
        return fixture.nativeElement.textContent;
    }

    describe("creating a habit", () => {
        it("can be left without saving, from under the save button", async () => {
            const fixture = await renderNewHabitForm();

            const actions = [...fixture.nativeElement.querySelectorAll(".actions > *")];
            expect(actions.map((action) => action.textContent.trim())).toEqual([
                "Enregistrer",
                "Annuler",
            ]);
            expect(actions[1].getAttribute("href")).toBe("/");
        });

        it("starts empty, once a day", async () => {
            const fixture = await renderNewHabitForm();

            expect(text(fixture)).toContain("Nouvelle habitude");
            expect(field<HTMLInputElement>(fixture, "#habit-name").value).toBe("");
            expect(field<HTMLInputElement>(fixture, ".times").value).toBe("1");
            expect(field<HTMLSelectElement>(fixture, "select").value).toBe("DAILY");
            expect(text(fixture)).not.toContain("Supprimer l'habitude");
            expect(text(fixture)).not.toContain("Archiver l'habitude");
        });

        it("names the fields with a placeholder on screen, and in words for screen readers", async () => {
            const fixture = await renderNewHabitForm();
            const element: HTMLElement = fixture.nativeElement;

            expect(element.querySelector("form h1")?.textContent?.trim()).toBe("Nouvelle habitude");
            expect(field(fixture, "#habit-name").getAttribute("placeholder")).toBe(
                "Nom de l'habitude",
            );
            expect(element.querySelector("label[for=habit-name]")?.textContent).toBe("Nom");
            expect(element.querySelector("fieldset > legend")?.textContent).toBe("Fréquence");
        });

        it("saves the habit with an id made on the phone, then goes back to today", async () => {
            const fixture = await renderNewHabitForm();
            type(fixture, "#habit-name", "  Sing  ");
            type(fixture, ".times", "2");
            type(fixture, "select", "WEEKLY");

            await submit(fixture);

            // Back to today at once: the outbox sends the habit, even if the server is far.
            expect(router.navigateByUrl).toHaveBeenCalledWith("/");
            const request = backend.expectOne(
                ({ method, url }) => method === "PUT" && url.startsWith("/api/habits/"),
            );
            expect(request.request.url.split("/").at(-1)).toMatch(UUID);
            expect(request.request.body).toEqual({
                name: "Sing",
                frequency: { times: 2, cadence: "WEEKLY", days: EVERY_DAY, months: WHOLE_YEAR },
                categoryId: null,
            });
        });

        it("explains what is wrong instead of sending an invalid habit", async () => {
            const fixture = await renderNewHabitForm();
            type(fixture, "#habit-name", "   ");
            type(fixture, ".times", "0");

            await submit(fixture);

            expect(text(fixture)).toContain("Donne un nom à ton habitude.");
            expect(text(fixture)).toContain("Saisis un nombre entier, 1 ou plus.");
            expect(field(fixture, "#habit-name").getAttribute("aria-invalid")).toBe("true");
            backend.expectNone(() => true);
        });

        it("offers the days of the week, every day ticked, named in words for screen readers", async () => {
            const fixture = await renderNewHabitForm();

            expect(days(fixture).map(({ letter }) => letter)).toEqual([
                "L",
                "M",
                "M",
                "J",
                "V",
                "S",
                "D",
            ]);
            expect(days(fixture).map(({ name }) => name)).toEqual([
                "lundi",
                "mardi",
                "mercredi",
                "jeudi",
                "vendredi",
                "samedi",
                "dimanche",
            ]);
            expect(days(fixture).every(({ checked }) => checked)).toBe(true);
        });

        it("saves the days chosen for a daily habit", async () => {
            const fixture = await renderNewHabitForm();
            type(fixture, "#habit-name", "Vitamins");
            await untick(fixture, "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi");

            await submit(fixture);

            const request = backend.expectOne({ method: "PUT" });
            expect(request.request.body.frequency).toEqual({
                times: 1,
                cadence: "DAILY",
                days: ["SUNDAY"],
                months: WHOLE_YEAR,
            });
        });

        it("says the days chosen in words, under their buttons", async () => {
            const fixture = await renderNewHabitForm();
            expect(chosenDays(fixture)).toBe("Tous les jours");

            await untick(fixture, "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi");

            expect(chosenDays(fixture)).toBe("Le dimanche");
        });

        it("asks for one day at least", async () => {
            const fixture = await renderNewHabitForm();
            type(fixture, "#habit-name", "Vitamins");
            await untick(fixture, ...days(fixture).map(({ name }) => name));

            expect(text(fixture)).toContain("Choisis au moins un jour.");
            await submit(fixture);
            backend.expectNone(() => true);
        });

        it("has no days for a weekly habit, which is due every day", async () => {
            const fixture = await renderNewHabitForm();
            type(fixture, "#habit-name", "Sing");
            await untick(fixture, "dimanche");
            type(fixture, "select", "WEEKLY");
            fixture.detectChanges();

            expect(days(fixture)).toEqual([]);
            await submit(fixture);
            const request = backend.expectOne({ method: "PUT" });
            expect(request.request.body.frequency.days).toEqual(EVERY_DAY);
        });

        it("offers a day, a week, a month or a year, and saves a yearly habit", async () => {
            const fixture = await renderNewHabitForm();
            const cadences = [...field(fixture, "select").querySelectorAll("option")];
            expect(cadences.map(({ textContent }) => textContent)).toEqual([
                "jour",
                "semaine",
                "mois",
                "an",
            ]);
            type(fixture, "#habit-name", "See the dentist");
            type(fixture, "select", "YEARLY");

            await submit(fixture);

            const request = backend.expectOne({ method: "PUT" });
            expect(request.request.body.frequency).toEqual({
                times: 1,
                cadence: "YEARLY",
                days: EVERY_DAY,
                months: WHOLE_YEAR,
            });
        });

        it("rejects a name longer than 100 characters", async () => {
            const fixture = await renderNewHabitForm();
            type(fixture, "#habit-name", "a".repeat(101));

            await submit(fixture);

            expect(text(fixture)).toContain("100 caractères au maximum.");
        });
    });

    describe("editing a habit", () => {
        it("fills the form with the habit", async () => {
            const fixture = await renderFormOf(water);

            expect(text(fixture)).toContain("Modifier l'habitude");
            expect(field<HTMLInputElement>(fixture, "#habit-name").value).toBe("Drink water");
            expect(field<HTMLInputElement>(fixture, ".times").value).toBe("3");
            expect(field<HTMLSelectElement>(fixture, "select").value).toBe("DAILY");
        });

        it("can be left without saving, back to the habits", async () => {
            const fixture = await renderFormOf(water);

            expect(field(fixture, ".actions a").textContent).toBe("Annuler");
            expect(field(fixture, ".actions a").getAttribute("href")).toBe("/habits");
        });

        it("ticks the days the habit is due", async () => {
            const fixture = await renderFormOf({
                ...water,
                frequency: { ...water.frequency, days: ["SATURDAY", "SUNDAY"] },
            });

            expect(
                days(fixture)
                    .filter(({ checked }) => checked)
                    .map(({ name }) => name),
            ).toEqual(["samedi", "dimanche"]);
        });

        it("saves the changes on the same habit, then goes back to the habits", async () => {
            const fixture = await renderFormOf(water);
            type(fixture, ".times", "8");

            await submit(fixture);

            const request = backend.expectOne({ method: "PUT", url: `/api/habits/${water.id}` });
            expect(request.request.body).toEqual({
                name: "Drink water",
                frequency: { times: 8, cadence: "DAILY", days: EVERY_DAY, months: WHOLE_YEAR },
                categoryId: null,
            });
            expect(router.navigateByUrl).toHaveBeenCalledWith("/habits");
        });

        it("deletes the habit once confirmed, then goes back to the habits", async () => {
            vi.spyOn(window, "confirm").mockReturnValue(true);
            const fixture = await renderFormOf(water);

            field<HTMLButtonElement>(fixture, "button.danger").click();
            await settle();

            expect(window.confirm).toHaveBeenCalledWith(
                "Supprimer «\u00a0Drink water\u00a0» pour toujours\u00a0? Son historique, ses points et ses badges seront effacés.",
            );
            expect(router.navigateByUrl).toHaveBeenCalledWith("/habits");
            backend.expectOne({ method: "DELETE", url: `/api/habits/${water.id}` });
        });

        it("forgets what a deleted habit did in the dashboards saved on the phone", async () => {
            vi.spyOn(window, "confirm").mockReturnValue(true);
            const localStore = TestBed.inject(LocalStore);
            await localStore.set("history", [
                { key: "week", history: weekHistory(habitHistory(water, { [TEST_DAY]: 1 }, [])) },
            ]);
            const fixture = await renderFormOf(water);

            field<HTMLButtonElement>(fixture, "button.danger").click();
            await settle();

            expect(JSON.stringify(await localStore.get("history"))).not.toContain("Drink water");
            backend.expectOne({ method: "DELETE", url: `/api/habits/${water.id}` });
        });

        it("archives the habit on the phone's day without asking, then goes back to the habits", async () => {
            vi.spyOn(window, "confirm");
            const fixture = await renderFormOf(water);

            [...fixture.nativeElement.querySelectorAll("button.text-button")]
                .find((button: HTMLElement) => button.textContent!.includes("Archiver"))
                .click();
            await settle();

            expect(window.confirm).not.toHaveBeenCalled();
            expect(router.navigateByUrl).toHaveBeenCalledWith("/habits");
            const request = backend.expectOne({
                method: "PUT",
                url: `/api/habits/${water.id}/archive`,
            });
            expect(request.request.body).toEqual({ day: TEST_DAY });
        });

        it("keeps the habit when the deletion is not confirmed", async () => {
            vi.spyOn(window, "confirm").mockReturnValue(false);
            const fixture = await renderFormOf(water);

            field<HTMLButtonElement>(fixture, "button.danger").click();
            await settle();

            backend.expectNone({ method: "DELETE" });
            expect(router.navigateByUrl).not.toHaveBeenCalled();
        });

        it("does not ask the server when the habit is known on the phone", async () => {
            const store = TestBed.inject(HabitStore);
            const refreshed = store.refresh();
            backend.expectOne(dayUrl).flush(dayOverview(TEST_DAY, [water]));
            await refreshed;

            const fixture = await openFormOf(water.id);

            expect(field<HTMLInputElement>(fixture, "#habit-name").value).toBe("Drink water");
        });

        it("keeps what is being typed when new data arrive", async () => {
            const fixture = await renderFormOf(water);
            type(fixture, "#habit-name", "Drink more water");

            const refreshed = TestBed.inject(HabitStore).refresh();
            await answer(fixture, dayOverview(TEST_DAY, [{ ...water, name: "Water" }]));
            await refreshed;

            expect(field<HTMLInputElement>(fixture, "#habit-name").value).toBe("Drink more water");
        });

        it("says so when the habit cannot be loaded", async () => {
            const fixture = await openFormOf(water.id);
            expect(text(fixture)).toContain("Chargement…");

            backend.expectOne(dayUrl).error(new ProgressEvent("error"));
            await update(fixture);

            expect(text(fixture)).toContain("Cette habitude n'a pas pu être chargée.");
            expect(fixture.nativeElement.querySelector("form")).toBeNull();
        });

        it("says so when the habit does not exist", async () => {
            const fixture = await openFormOf(water.id);

            await answer(fixture, dayOverview(TEST_DAY, []));

            expect(text(fixture)).toContain("Cette habitude n'a pas pu être chargée.");
        });
    });

    describe("the months of a yearly habit", () => {
        function months(fixture: ComponentFixture<HabitFormPage>) {
            return [".first-month", ".last-month"].map(
                (selector) => field<HTMLSelectElement>(fixture, selector)?.value,
            );
        }

        function savedFrequency() {
            return backend.expectOne({ method: "PUT" }).request.body.frequency;
        }

        /** The form of a new yearly habit, "See the dentist". */
        async function renderYearlyForm(): Promise<ComponentFixture<HabitFormPage>> {
            const fixture = await renderNewHabitForm();
            type(fixture, "#habit-name", "See the dentist");
            type(fixture, "select", "YEARLY");
            fixture.detectChanges();
            return fixture;
        }

        it("are the whole year at first, named in French", async () => {
            const fixture = await renderYearlyForm();

            expect(months(fixture)).toEqual(["1", "12"]);
            expect(chosenDays(fixture)).toBe("Toute l'année");
            const names = [...field<HTMLSelectElement>(fixture, ".first-month").options].map(
                ({ text }) => text,
            );
            expect(names).toHaveLength(12);
            expect(names[1]).toBe("février");
            expect(names[7]).toBe("août");
        });

        it("are saved, and say when the habit will be shown", async () => {
            const fixture = await renderYearlyForm();
            type(fixture, ".first-month", "2");
            type(fixture, ".last-month", "4");
            fixture.detectChanges();

            expect(chosenDays(fixture)).toBe("Affichée dès février, cachée une fois faite.");
            await submit(fixture);
            expect(savedFrequency()).toEqual({
                times: 1,
                cadence: "YEARLY",
                days: EVERY_DAY,
                months: { first: 2, last: 4 },
            });
        });

        it("are only asked for a yearly habit, and forgotten for another one", async () => {
            const fixture = await renderYearlyForm();
            type(fixture, ".first-month", "2");
            type(fixture, "select", "MONTHLY");
            fixture.detectChanges();

            expect(months(fixture)).toEqual([undefined, undefined]);
            await submit(fixture);
            expect(savedFrequency().months).toEqual(WHOLE_YEAR);
        });

        it("are those of the habit when it is edited", async () => {
            const dentist = inMonths(yearlyHabit("See the dentist", 1), 2, 4);

            expect(months(await renderFormOf(dentist))).toEqual(["2", "4"]);
        });

        it("move the last one along when the first one is chosen after it", async () => {
            const fixture = await renderFormOf(inMonths(yearlyHabit("See the dentist", 1), 2, 4));
            type(fixture, ".first-month", "9");
            fixture.detectChanges();

            expect(months(fixture)).toEqual(["9", "9"]);
        });

        it("must be in order: no habit goes from one year to the next", async () => {
            const fixture = await renderFormOf(inMonths(yearlyHabit("See the dentist", 1), 2, 4));
            type(fixture, ".last-month", "1");
            fixture.detectChanges();

            expect(text(fixture)).toContain("Il est avant le premier mois.");
            expect(field(fixture, ".last-month").getAttribute("aria-invalid")).toBe("true");
            expect(chosenDays(fixture)).toBeUndefined();
            await submit(fixture);
            backend.expectNone({ method: "PUT" });
        });
    });

    describe("its category", () => {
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

        /** The categories known on the phone, before the form opens. */
        async function knowCategories(habits: HabitProgress[]): Promise<void> {
            const refreshed = TestBed.inject(HabitStore).refresh();
            backend.expectOne(dayUrl).flush(dayOverview(TEST_DAY, habits, [health, leisure]));
            await refreshed;
        }

        function categoryPicker(fixture: ComponentFixture<HabitFormPage>) {
            return fixture.nativeElement.querySelector(
                "#habit-category",
            ) as HTMLSelectElement | null;
        }

        function savedCategory(habitId?: string): string | null {
            const request = backend.expectOne(
                ({ method, url }) =>
                    method === "PUT" && url.startsWith(`/api/habits/${habitId ?? ""}`),
            );
            return request.request.body.categoryId;
        }

        it("can be created while the user has no category", async () => {
            const fixture = await renderFormOf(water);

            expect([...categoryPicker(fixture)!.options].map(({ text }) => text)).toEqual([
                "Sans catégorie",
                "Nouvelle catégorie…",
            ]);
            expect(field(fixture, "#category-name")).toBeNull();
        });

        it("is chosen among the categories, in their order, or none", async () => {
            await knowCategories([]);
            const fixture = await renderNewHabitForm();

            const picker = categoryPicker(fixture)!;
            expect([...picker.options].map(({ text }) => text)).toEqual([
                "Sans catégorie",
                "Health",
                "Leisure",
                "Nouvelle catégorie…",
            ]);
            expect(picker.value).toBe("");
            expect(
                fixture.nativeElement.querySelector("label[for=habit-category]").textContent,
            ).toBe("Catégorie");
        });

        it("puts a new habit in the category chosen", async () => {
            await knowCategories([]);
            const fixture = await renderNewHabitForm();
            type(fixture, "#habit-name", "Sing");
            type(fixture, "#habit-category", leisure.id);

            await submit(fixture);

            expect(savedCategory()).toBe(leisure.id);
        });

        it("shows the category of the habit, and keeps it when something else changes", async () => {
            await knowCategories([{ ...water, categoryId: health.id }]);
            const fixture = await openFormOf(water.id);
            expect(categoryPicker(fixture)!.value).toBe(health.id);
            type(fixture, ".times", "8");

            await submit(fixture);

            expect(savedCategory(water.id)).toBe(health.id);
        });

        it("takes the habit out of its category", async () => {
            await knowCategories([{ ...water, categoryId: health.id }]);
            const fixture = await openFormOf(water.id);
            type(fixture, "#habit-category", "");

            await submit(fixture);

            expect(savedCategory(water.id)).toBeNull();
        });

        it("forgets a category deleted while the form is open", async () => {
            await knowCategories([{ ...water, categoryId: health.id }]);
            const fixture = await openFormOf(water.id);
            TestBed.inject(HabitStore).deleteCategory(health.id);
            backend
                .expectOne({ method: "DELETE", url: `/api/categories/${health.id}` })
                .flush(null);
            await update(fixture);

            await submit(fixture);

            expect(savedCategory(water.id)).toBeNull();
        });

        describe("when it is a new one", () => {
            /** The form of a new habit, "Sing", with "Nouvelle catégorie…" chosen. */
            async function renderWithNewCategory(): Promise<ComponentFixture<HabitFormPage>> {
                const fixture = await renderNewHabitForm();
                type(fixture, "#habit-name", "Sing");
                type(fixture, "#habit-category", "new");
                await fixture.whenStable();
                return fixture;
            }

            function savedRequest() {
                return backend.expectOne(({ method }) => method === "PUT");
            }

            it("asks for its name and its colour, one not taken yet at first", async () => {
                await knowCategories([]);
                const fixture = await renderWithNewCategory();

                expect(field(fixture, "#category-name").getAttribute("placeholder")).toBe(
                    "Nom de la catégorie",
                );
                // MINT and ROSE are taken: the first of the others.
                expect(field(fixture, "label.colour:has(input:checked)").dataset["colour"]).toBe(
                    "LEMON",
                );
                const legends = [...fixture.nativeElement.querySelectorAll("legend")];
                expect(legends.map(({ textContent }) => textContent)).toContain(
                    "Nouvelle catégorie",
                );
            });

            it("is created before the habit, which is put in it", async () => {
                await knowCategories([]);
                const fixture = await renderWithNewCategory();
                type(fixture, "#category-name", "  Home ");
                field(fixture, "label.colour[data-colour=SKY] input").click();

                await submit(fixture);

                // One at a time: the server knows the category when the habit arrives.
                const category = savedRequest();
                const categoryId = category.request.url.split("/").at(-1);
                expect(category.request.url).toBe(`/api/categories/${categoryId}`);
                expect(categoryId).toMatch(UUID);
                expect(category.request.body).toEqual({ name: "Home", colour: "SKY", position: 2 });
                category.flush(null);
                await settle();
                const habit = savedRequest();
                expect(habit.request.url).toMatch(/^\/api\/habits\//);
                expect(habit.request.body.categoryId).toBe(categoryId);
                expect(router.navigateByUrl).toHaveBeenCalledWith("/");
            });

            it("needs a name: nothing is saved without it", async () => {
                await knowCategories([]);
                const fixture = await renderWithNewCategory();

                await submit(fixture);

                expect(text(fixture)).toContain("Donne un nom à ta catégorie.");
                expect(router.navigateByUrl).not.toHaveBeenCalled();
                backend.expectNone(() => true);
            });

            it("is not created when another option is chosen in the end", async () => {
                await knowCategories([]);
                const fixture = await renderWithNewCategory();
                type(fixture, "#category-name", "Home");
                type(fixture, "#habit-category", leisure.id);
                await fixture.whenStable();
                expect(field(fixture, "#category-name")).toBeNull();

                await submit(fixture);

                expect(savedCategory()).toBe(leisure.id);
            });

            it("keeps what is being typed when new data arrive", async () => {
                await knowCategories([]);
                const fixture = await renderWithNewCategory();
                type(fixture, "#category-name", "Home");
                // Shown before the data arrive: otherwise, the field would have nothing to lose.
                await fixture.whenStable();

                await knowCategories([]);
                await update(fixture);

                expect(field<HTMLInputElement>(fixture, "#habit-name").value).toBe("Sing");
                expect(field<HTMLInputElement>(fixture, "#category-name").value).toBe("Home");
            });
        });
    });
});
