import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter, withComponentInputBinding } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { routes } from "./app.routes";
import { HabitFormPage } from "./habit-form/habit-form-page";
import { LocalStore } from "./shared/local-store";
import { MemoryStore } from "./shared/memory-store";
import { TodayPage } from "./today/today-page";

describe("routes", () => {
    let harness: RouterTestingHarness;

    beforeEach(async () => {
        TestBed.configureTestingModule({
            providers: [
                provideRouter(routes, withComponentInputBinding()),
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: LocalStore, useClass: MemoryStore },
            ],
        });
        harness = await RouterTestingHarness.create();
    });

    it("opens the Today page at the root", async () => {
        expect(await harness.navigateByUrl("/", TodayPage)).toBeInstanceOf(TodayPage);
    });

    it("opens an empty form to create a habit", async () => {
        const page = await harness.navigateByUrl("/habits/new", HabitFormPage);

        expect(page.habitId()).toBeUndefined();
    });

    it("opens the form of the habit whose id is in the address", async () => {
        const habitId = "0b9e2a3c-6f1d-4a8e-9c2b-1f2e3d4c5b6a";

        const page = await harness.navigateByUrl(`/habits/${habitId}`, HabitFormPage);

        expect(page.habitId()).toBe(habitId);
    });

    it("sends unknown addresses to the Today page", async () => {
        expect(await harness.navigateByUrl("/unknown", TodayPage)).toBeInstanceOf(TodayPage);
    });
});
