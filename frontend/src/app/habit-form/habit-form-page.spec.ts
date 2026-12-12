import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { Habit } from "../habits/habit";
import { settle } from "../habits/testing";
import { HabitFormPage } from "./habit-form-page";

describe("HabitFormPage", () => {
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    const water: Habit = {
        id: "0b9e2a3c-6f1d-4a8e-9c2b-1f2e3d4c5b6a",
        name: "Drink water",
        frequency: { times: 3, cadence: "DAILY" },
    };

    let backend: HttpTestingController;
    let router: Router;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
        });
        backend = TestBed.inject(HttpTestingController);
        router = TestBed.inject(Router);
        vi.spyOn(router, "navigateByUrl").mockResolvedValue(true);
    });

    afterEach(() => {
        backend.verify();
        vi.restoreAllMocks();
    });

    async function renderNewHabitForm(): Promise<ComponentFixture<HabitFormPage>> {
        const fixture = TestBed.createComponent(HabitFormPage);
        await fixture.whenStable();
        return fixture;
    }

    async function renderFormOf(habit: Habit): Promise<ComponentFixture<HabitFormPage>> {
        const fixture = TestBed.createComponent(HabitFormPage);
        fixture.componentRef.setInput("habitId", habit.id);
        TestBed.tick();
        backend.expectOne({ method: "GET", url: `/api/habits/${habit.id}` }).flush(habit);
        await fixture.whenStable();
        return fixture;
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

    function text(fixture: ComponentFixture<HabitFormPage>): string {
        return fixture.nativeElement.textContent;
    }

    describe("creating a habit", () => {
        it("starts empty, once a day", async () => {
            const fixture = await renderNewHabitForm();

            expect(text(fixture)).toContain("New habit");
            expect(field<HTMLInputElement>(fixture, "#habit-name").value).toBe("");
            expect(field<HTMLInputElement>(fixture, ".times").value).toBe("1");
            expect(field<HTMLSelectElement>(fixture, "select").value).toBe("DAILY");
            expect(text(fixture)).not.toContain("Delete habit");
        });

        it("saves the habit with an id made on the phone, then goes back to today", async () => {
            const fixture = await renderNewHabitForm();
            type(fixture, "#habit-name", "  Sing  ");
            type(fixture, ".times", "2");
            type(fixture, "select", "WEEKLY");

            await submit(fixture);

            const request = backend.expectOne(
                ({ method, url }) => method === "PUT" && url.startsWith("/api/habits/"),
            );
            expect(request.request.url.split("/").at(-1)).toMatch(UUID);
            expect(request.request.body).toEqual({
                name: "Sing",
                frequency: { times: 2, cadence: "WEEKLY" },
            });
            request.flush({ id: "any", name: "Sing", frequency: { times: 2, cadence: "WEEKLY" } });
            await settle();
            expect(router.navigateByUrl).toHaveBeenCalledWith("/");
        });

        it("explains what is wrong instead of sending an invalid habit", async () => {
            const fixture = await renderNewHabitForm();
            type(fixture, "#habit-name", "   ");
            type(fixture, ".times", "0");

            await submit(fixture);

            expect(text(fixture)).toContain("Give your habit a name.");
            expect(text(fixture)).toContain("Enter a whole number, 1 or more.");
            expect(field(fixture, "#habit-name").getAttribute("aria-invalid")).toBe("true");
            backend.expectNone(() => true);
        });

        it("rejects a name longer than 100 characters", async () => {
            const fixture = await renderNewHabitForm();
            type(fixture, "#habit-name", "a".repeat(101));

            await submit(fixture);

            expect(text(fixture)).toContain("100 characters at most.");
        });

        it("keeps the form and the same id when the server cannot be reached", async () => {
            const fixture = await renderNewHabitForm();
            type(fixture, "#habit-name", "Sing");
            await submit(fixture);
            const first = backend.expectOne({ method: "PUT" });
            first.error(new ProgressEvent("error"));
            await settle();
            fixture.detectChanges();

            expect(text(fixture)).toContain("The habit could not be saved.");
            expect(router.navigateByUrl).not.toHaveBeenCalled();

            // Saving again must not create a second habit: same id, so the server stores it once.
            await submit(fixture);
            expect(backend.expectOne({ method: "PUT" }).request.url).toBe(first.request.url);
        });
    });

    describe("editing a habit", () => {
        it("fills the form with the habit", async () => {
            const fixture = await renderFormOf(water);

            expect(text(fixture)).toContain("Edit habit");
            expect(field<HTMLInputElement>(fixture, "#habit-name").value).toBe("Drink water");
            expect(field<HTMLInputElement>(fixture, ".times").value).toBe("3");
            expect(field<HTMLSelectElement>(fixture, "select").value).toBe("DAILY");
        });

        it("saves the changes on the same habit", async () => {
            const fixture = await renderFormOf(water);
            type(fixture, ".times", "8");

            await submit(fixture);

            const request = backend.expectOne({ method: "PUT", url: `/api/habits/${water.id}` });
            expect(request.request.body).toEqual({
                name: "Drink water",
                frequency: { times: 8, cadence: "DAILY" },
            });
        });

        it("deletes the habit once confirmed, then goes back to today", async () => {
            vi.spyOn(window, "confirm").mockReturnValue(true);
            const fixture = await renderFormOf(water);

            field<HTMLButtonElement>(fixture, "button.danger").click();
            await settle();

            backend
                .expectOne({ method: "DELETE", url: `/api/habits/${water.id}` })
                .flush(null, { status: 204, statusText: "No Content" });
            await settle();
            expect(window.confirm).toHaveBeenCalledWith(
                "Delete “Drink water” and all its check-ins?",
            );
            expect(router.navigateByUrl).toHaveBeenCalledWith("/");
        });

        it("keeps the habit when the deletion is not confirmed", async () => {
            vi.spyOn(window, "confirm").mockReturnValue(false);
            const fixture = await renderFormOf(water);

            field<HTMLButtonElement>(fixture, "button.danger").click();
            await settle();

            backend.expectNone({ method: "DELETE" });
            expect(router.navigateByUrl).not.toHaveBeenCalled();
        });

        it("says so when the habit cannot be loaded", async () => {
            const fixture = TestBed.createComponent(HabitFormPage);
            fixture.componentRef.setInput("habitId", water.id);
            TestBed.tick();
            backend
                .expectOne(`/api/habits/${water.id}`)
                .flush(null, { status: 404, statusText: "Not Found" });
            await fixture.whenStable();

            expect(text(fixture)).toContain("This habit could not be loaded.");
            expect(fixture.nativeElement.querySelector("form")).toBeNull();
        });
    });
});
