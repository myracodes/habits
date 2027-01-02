import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { dayOverview, moveToDay } from "../habits/day-overview";
import { HabitProgress } from "../habits/habit";
import { HabitStore } from "../habits/habit-store";
import { dailyHabit, settle, TEST_DAY } from "../habits/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { HeaderLayout } from "./header-layout";

/** Stands for any page: only the header matters here. */
@Component({ template: "" })
class AnyPage {}

describe("HeaderLayout", () => {
    // TEST_DAY is Saturday 12 December 2026.
    const YESTERDAY = "2026-12-11";
    let backend: HttpTestingController;
    let harness: RouterTestingHarness;

    beforeEach(async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(2026, 11, 12, 9, 0));
        TestBed.configureTestingModule({
            providers: [
                provideRouter([
                    {
                        path: "",
                        component: HeaderLayout,
                        children: [{ path: "**", component: AnyPage }],
                    },
                ]),
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: LocalStore, useClass: MemoryStore },
                { provide: Auth, useClass: FakeAuth },
            ],
        });
        backend = TestBed.inject(HttpTestingController);
        harness = await RouterTestingHarness.create();
    });

    afterEach(() => {
        // First: if verify() fails, the fake clock must not leak into the next tests.
        vi.useRealTimers();
        backend.verify();
    });

    async function withHabits(...habits: HabitProgress[]): Promise<void> {
        const refreshed = TestBed.inject(HabitStore).refresh();
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, habits));
        await refreshed;
    }

    async function open(url: string): Promise<RouterTestingHarness> {
        await harness.navigateByUrl(url);
        return harness;
    }

    function header(harness: RouterTestingHarness): HTMLElement {
        return harness.fixture.nativeElement.querySelector("header.app-header");
    }

    /** The round buttons, in their order: the name screen readers hear, and where they lead. */
    function buttons(harness: RouterTestingHarness): (string | null)[][] {
        return [...header(harness).querySelectorAll(".actions a")].map((button) => [
            button.getAttribute("aria-label"),
            button.getAttribute("href"),
        ]);
    }

    it("shows today's date, on every page", async () => {
        for (const url of ["/", "/week", "/settings/account"]) {
            const harness = await open(url);

            const date = header(harness).querySelector("time")!;
            expect(date.textContent, url).toBe("samedi 12 déc.");
            expect(date.getAttribute("datetime"), url).toBe(TEST_DAY);
        }
    });

    it("leads to Today from the date too, named for screen readers", async () => {
        for (const [url, current] of [
            ["/", "page"],
            ["/week", null],
        ] as const) {
            const harness = await open(url);

            const date = header(harness).querySelector("a.date")!;
            expect(date.getAttribute("href"), url).toBe("/");
            expect(date.getAttribute("aria-label"), url).toBe("Aujourd'hui, samedi 12 décembre");
            expect(date.getAttribute("aria-current"), url).toBe(current);
        }
    });

    it("writes the first day of a month as French does", async () => {
        vi.setSystemTime(new Date(2027, 0, 1, 9, 0));

        const harness = await open("/");

        expect(header(harness).querySelector("time")!.textContent).toBe("vendredi 1er janv.");
    });

    it("shows the round buttons in the same order on every page", async () => {
        await withHabits(dailyHabit("Read", 0, 1));

        for (const url of ["/", "/week", "/badges", "/habits", "/habits/new", "/settings/about"]) {
            const harness = await open(url);

            expect(buttons(harness), url).toEqual([
                ["Aujourd'hui", "/"],
                ["Niveau et badges", "/badges"],
                ["Nouvelle habitude", "/habits/new"],
                ["Mes habitudes", "/habits"],
                ["Paramètres", "/settings"],
            ]);
        }
    });

    it("leaves out the level and the list of the habits until there is a habit", async () => {
        const harness = await open("/");

        expect(buttons(harness).map(([label]) => label)).toEqual([
            "Aujourd'hui",
            "Nouvelle habitude",
            "Paramètres",
        ]);
    });

    it("leaves out the level when the user hides it, and shows it again", async () => {
        const store = TestBed.inject(HabitStore);
        const refreshed = store.refresh();
        backend
            .expectOne(`/api/days/${TEST_DAY}`)
            .flush(
                dayOverview(TEST_DAY, [dailyHabit("Read", 0, 1)], [], [], { badgesShown: false }),
            );
        await refreshed;
        const harness = await open("/");
        const labels = () => buttons(harness).map(([label]) => label);
        expect(labels()).toEqual([
            "Aujourd'hui",
            "Nouvelle habitude",
            "Mes habitudes",
            "Paramètres",
        ]);

        store.savePreferences({ badgesShown: true });
        await harness.fixture.whenStable();
        // At once: the server has not answered yet.
        expect(labels()).toContain("Niveau et badges");
        await settle();
        backend.expectOne({ method: "PUT", url: "/api/preferences" });
    });

    it("marks the button of the page shown, on each of the pages under it", async () => {
        await withHabits(dailyHabit("Read", 0, 1));

        for (const [url, marked] of [
            ["/", [["Aujourd'hui", "page"]]],
            ["/week", []],
            ["/badges", [["Niveau et badges", "page"]]],
            ["/habits/new", [["Nouvelle habitude", "page"]]],
            ["/habits", [["Mes habitudes", "true"]]],
            ["/habits/0b9e2a3c-6f1d-4a8e-9c2b-1f2e3d4c5b6a", [["Mes habitudes", "true"]]],
            ["/settings", [["Paramètres", "true"]]],
            ["/settings/categories", [["Paramètres", "true"]]],
        ] as const) {
            const harness = await open(url);

            const current = [...header(harness).querySelectorAll(".current")].map((button) => [
                button.getAttribute("aria-label"),
                button.getAttribute("aria-current"),
            ]);
            expect(current, url).toEqual(marked);
        }
    });

    it("reloads the day when the app comes back on screen, on any page", async () => {
        const harness = await open("/week");

        vi.setSystemTime(new Date(2026, 11, 12, 18, 0));
        document.dispatchEvent(new Event("visibilitychange"));

        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, []));
        await settle();
        expect(header(harness).querySelector("time")!.textContent).toBe("samedi 12 déc.");
    });

    it("shows the new date when the app comes back on screen the next morning", async () => {
        const harness = await open("/week");

        vi.setSystemTime(new Date(2026, 11, 13, 8, 0));
        document.dispatchEvent(new Event("visibilitychange"));
        backend.expectOne("/api/days/2026-12-13").flush(dayOverview("2026-12-13", []));
        await harness.fixture.whenStable();

        expect(header(harness).querySelector("time")!.textContent).toBe("dimanche 13 déc.");
    });

    it.each(["a.home", "a.date"])("brings Today back to today with %s", async (link) => {
        const store = TestBed.inject(HabitStore);
        const harness = await open("/");
        store.showDay(YESTERDAY);
        backend
            .expectOne(`/api/days/${YESTERDAY}`)
            .flush(moveToDay(dayOverview(TEST_DAY, []), YESTERDAY));
        await settle();

        header(harness).querySelector<HTMLElement>(link)!.click();
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, []));
        await settle();

        expect(store.shownDay()).toBe(TEST_DAY);
    });

    it("opens Today from another page, which asks for today itself", async () => {
        const harness = await open("/week");

        header(harness).querySelector<HTMLElement>("a.home")!.click();
        await harness.fixture.whenStable();

        expect(TestBed.inject(Router).url).toBe("/");
        // No request from the header: Today asks for today when it opens, once is enough.
        backend.expectNone(`/api/days/${TEST_DAY}`);
    });
});
