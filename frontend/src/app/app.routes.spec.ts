import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { Type } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { provideRouter, Router, withComponentInputBinding } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { AccountPage } from "./account/account-page";
import { AppUpdates } from "./app-updates";
import { routes } from "./app.routes";
import { ArchivesPage } from "./archives/archives-page";
import { Auth } from "./auth/auth";
import { FakeAuth } from "./auth/fake-auth";
import { SignInPage } from "./auth/sign-in-page";
import { BadgesPage } from "./badges/badges-page";
import { CategoriesPage } from "./categories/categories-page";
import { CategoryFormPage } from "./categories/category-form-page";
import { HabitFormPage } from "./habit-form/habit-form-page";
import { MyHabitsPage } from "./my-habits/my-habits-page";
import { PauseFormPage } from "./pauses/pause-form-page";
import { PausesPage } from "./pauses/pauses-page";
import { LocalStore } from "./shared/local-store";
import { MemoryStore } from "./shared/memory-store";
import { AboutPage } from "./settings/about-page";
import { SettingsPage } from "./settings/settings-page";
import { TodayPage } from "./today/today-page";
import { MonthPage } from "./month/month-page";
import { WeekPage } from "./week/week-page";
import { YearPage } from "./year/year-page";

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
                // The infos page looks for updates only when asked: no service worker needed.
                { provide: AppUpdates, useValue: {} },
            ],
        });
        auth = TestBed.inject(Auth) as FakeAuth;
        harness = await RouterTestingHarness.create();
    });

    /** Opens the address, and gives the page shown, with or without the tab bar around it. */
    async function open<T>(url: string, page: Type<T>): Promise<T> {
        await harness.navigateByUrl(url);
        const shown = harness.fixture.debugElement.query(By.directive(page));
        if (shown === null) {
            throw new Error(`${page.name} is not shown at ${url}`);
        }
        return shown.componentInstance;
    }

    function tabBar(): HTMLElement | null {
        return harness.fixture.nativeElement.querySelector("nav.tab-bar");
    }

    describe("signed in", () => {
        it("opens the Today page at the root", async () => {
            expect(await open("/", TodayPage)).toBeInstanceOf(TodayPage);
        });

        it("opens the list of the habits", async () => {
            expect(await open("/habits", MyHabitsPage)).toBeInstanceOf(MyHabitsPage);
        });

        it("opens an empty form to create a habit", async () => {
            const page = await open("/habits/new", HabitFormPage);

            expect(page.habitId()).toBeUndefined();
        });

        it("opens the form of the habit whose id is in the address", async () => {
            const habitId = "0b9e2a3c-6f1d-4a8e-9c2b-1f2e3d4c5b6a";

            const page = await open(`/habits/${habitId}`, HabitFormPage);

            expect(page.habitId()).toBe(habitId);
        });

        it("opens the week", async () => {
            expect(await open("/week", WeekPage)).toBeInstanceOf(WeekPage);
        });

        it("opens the month", async () => {
            expect(await open("/month", MonthPage)).toBeInstanceOf(MonthPage);
        });

        it("opens the year", async () => {
            expect(await open("/year", YearPage)).toBeInstanceOf(YearPage);
        });

        it("shows the tab bar with Today, Week, Month and Year, and marks the page shown", async () => {
            for (const [url, current] of [
                ["/", "Aujourd'hui"],
                ["/week", "Semaine"],
                ["/month", "Mois"],
                ["/year", "Année"],
            ]) {
                await harness.navigateByUrl(url);
                const tabs = [...tabBar()!.querySelectorAll("a")];

                expect(tabs.map((tab) => tab.textContent?.trim())).toEqual([
                    "Aujourd'hui",
                    "Semaine",
                    "Mois",
                    "Année",
                ]);
                expect(tabs.map((tab) => tab.getAttribute("href"))).toEqual([
                    "/",
                    "/week",
                    "/month",
                    "/year",
                ]);
                expect(
                    tabs
                        .filter((tab) => tab.getAttribute("aria-current") === "page")
                        .map((tab) => tab.textContent?.trim()),
                ).toEqual([current]);
            }
        });

        it("covers the tab bar with the pages opened from the tabs", async () => {
            for (const url of ["/badges", "/habits", "/habits/new"]) {
                await harness.navigateByUrl(url);

                expect(tabBar()).toBeNull();
            }
        });

        it("opens the badges", async () => {
            expect(await open("/badges", BadgesPage)).toBeInstanceOf(BadgesPage);
        });

        it.each<[string, Type<unknown>]>([
            ["/settings", SettingsPage],
            ["/settings/account", AccountPage],
            ["/settings/categories", CategoriesPage],
            ["/settings/categories/new", CategoryFormPage],
            ["/settings/archives", ArchivesPage],
            ["/settings/pauses", PausesPage],
            ["/settings/pauses/new", PauseFormPage],
            ["/settings/about", AboutPage],
        ])("opens %s, in the settings", async (url, page) => {
            expect(await open(url, page)).toBeInstanceOf(page);
        });

        it("opens the form of the category whose id is in the address", async () => {
            const categoryId = "5d1c7a2e-3b4f-4e6a-8c9d-0e1f2a3b4c5d";

            const page = await open(`/settings/categories/${categoryId}`, CategoryFormPage);

            expect(page.categoryId()).toBe(categoryId);
        });

        it("opens the form of the pause whose id is in the address", async () => {
            const pauseId = "9e8d7c6b-5a4f-4e3d-9c2b-1a0f9e8d7c6b";

            const page = await open(`/settings/pauses/${pauseId}`, PauseFormPage);

            expect(page.pauseId()).toBe(pauseId);
        });

        it("shows the same header on every page: today's date and the round buttons", async () => {
            for (const url of [
                "/",
                "/week",
                "/month",
                "/year",
                "/badges",
                "/habits",
                "/habits/new",
                "/settings",
                "/settings/account",
                "/settings/categories",
                "/settings/categories/new",
                "/settings/archives",
                "/settings/pauses",
                "/settings/pauses/new",
                "/settings/about",
            ]) {
                await harness.navigateByUrl(url);

                const header = harness.fixture.nativeElement.querySelectorAll("header.app-header");
                expect(header.length, url).toBe(1);
                expect(header[0].querySelector("time"), url).not.toBeNull();
                expect(header[0].querySelector("a.home"), url).not.toBeNull();
                expect(header[0].querySelector("a.settings"), url).not.toBeNull();
            }
        });

        it("sends unknown addresses to the Today page", async () => {
            expect(await open("/unknown", TodayPage)).toBeInstanceOf(TodayPage);
        });

        it("opens the Today page instead of the sign-in page", async () => {
            expect(await open("/sign-in", TodayPage)).toBeInstanceOf(TodayPage);
        });
    });

    describe("signed out", () => {
        beforeEach(async () => {
            await auth.signOut();
        });

        it.each([
            "/",
            "/week",
            "/month",
            "/year",
            "/badges",
            "/habits/new",
            "/habits/0b9e2a3c-6f1d-4a8e-9c2b-1f2e3d4c5b6a",
            "/settings",
            "/settings/categories",
            "/unknown",
        ])("opens the sign-in page instead of %s", async (url) => {
            expect(await harness.navigateByUrl(url, SignInPage)).toBeInstanceOf(SignInPage);
            expect(TestBed.inject(Router).url).toBe("/sign-in");
            // The header is for signed-in pages only.
            expect(harness.fixture.nativeElement.querySelector("header.app-header")).toBeNull();
        });
    });
});
