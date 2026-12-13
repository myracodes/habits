import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router, withComponentInputBinding } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { routes } from "./app.routes";
import { Auth } from "./auth/auth";
import { FakeAuth } from "./auth/fake-auth";
import { SignInPage } from "./auth/sign-in-page";
import { BadgesPage } from "./badges/badges-page";
import { HabitFormPage } from "./habit-form/habit-form-page";
import { LocalStore } from "./shared/local-store";
import { MemoryStore } from "./shared/memory-store";
import { TodayPage } from "./today/today-page";

describe("routes", () => {
    let harness: RouterTestingHarness;
    let auth: FakeAuth;

    beforeEach(async () => {
        TestBed.configureTestingModule({
            providers: [
                provideRouter(routes, withComponentInputBinding()),
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: LocalStore, useClass: MemoryStore },
                { provide: Auth, useClass: FakeAuth },
            ],
        });
        auth = TestBed.inject(Auth) as FakeAuth;
        harness = await RouterTestingHarness.create();
    });

    describe("signed in", () => {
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

        it("opens the badges", async () => {
            expect(await harness.navigateByUrl("/badges", BadgesPage)).toBeInstanceOf(BadgesPage);
        });

        it("sends unknown addresses to the Today page", async () => {
            expect(await harness.navigateByUrl("/unknown", TodayPage)).toBeInstanceOf(TodayPage);
        });

        it("opens the Today page instead of the sign-in page", async () => {
            expect(await harness.navigateByUrl("/sign-in", TodayPage)).toBeInstanceOf(TodayPage);
        });
    });

    describe("signed out", () => {
        beforeEach(async () => {
            await auth.signOut();
        });

        it.each([
            "/",
            "/badges",
            "/habits/new",
            "/habits/0b9e2a3c-6f1d-4a8e-9c2b-1f2e3d4c5b6a",
            "/unknown",
        ])("opens the sign-in page instead of %s", async (url) => {
            expect(await harness.navigateByUrl(url, SignInPage)).toBeInstanceOf(SignInPage);
            expect(TestBed.inject(Router).url).toBe("/sign-in");
        });
    });
});
