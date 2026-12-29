import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { Component } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { dayOverview } from "../habits/day-overview";
import { HabitProgress } from "../habits/habit";
import { HabitStore } from "../habits/habit-store";
import { dailyHabit, TEST_DAY } from "../habits/testing";
import { LocalStore } from "./local-store";
import { MemoryStore } from "./memory-store";
import { PageActions } from "./page-actions";

/** A page with a button of its own among the round buttons, like Today's edit button. */
@Component({
    imports: [PageActions],
    template: `
        <app-page-actions>
            <button class="button icon" type="button" aria-label="Own button">+</button>
        </app-page-actions>
    `,
})
class PageWithAButton {}

describe("PageActions", () => {
    let backend: HttpTestingController;

    beforeEach(() => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(2026, 11, 12, 9, 0));
        TestBed.configureTestingModule({
            providers: [
                // Every address opens the same page: only the buttons matter here.
                provideRouter([{ path: "**", component: PageWithAButton }]),
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: LocalStore, useClass: MemoryStore },
                { provide: Auth, useClass: FakeAuth },
            ],
        });
        backend = TestBed.inject(HttpTestingController);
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

    async function renderPage(): Promise<ComponentFixture<PageWithAButton>> {
        const fixture = TestBed.createComponent(PageWithAButton);
        await fixture.whenStable();
        return fixture;
    }

    /** The buttons, in their order, by the name screen readers hear. */
    function buttons(element: HTMLElement): (string | null)[] {
        return [...element.querySelectorAll("a, button")].map((button) =>
            button.getAttribute("aria-label"),
        );
    }

    it("leads to a new habit and to the settings, with the page's own buttons first", async () => {
        const fixture = await renderPage();

        expect(buttons(fixture.nativeElement)).toEqual([
            "Own button",
            "Nouvelle habitude",
            "Paramètres",
        ]);
        expect(fixture.nativeElement.querySelector("a.new-habit").getAttribute("href")).toBe(
            "/habits/new",
        );
        expect(fixture.nativeElement.querySelector("a.settings").getAttribute("href")).toBe(
            "/settings",
        );
    });

    it("leads to the level and the badges once there is a habit, before the page's buttons", async () => {
        await withHabits(dailyHabit("Read", 0, 1));

        const fixture = await renderPage();

        expect(buttons(fixture.nativeElement)).toEqual([
            "Niveau et badges",
            "Own button",
            "Nouvelle habitude",
            "Paramètres",
        ]);
        expect(fixture.nativeElement.querySelector("a.level").getAttribute("href")).toBe("/badges");
    });

    it("marks the button of the page shown, and the settings on each of their pages", async () => {
        await withHabits(dailyHabit("Read", 0, 1));
        const harness = await RouterTestingHarness.create();

        for (const [url, marked] of [
            ["/", []],
            ["/badges", [["Niveau et badges", "page"]]],
            ["/habits/new", [["Nouvelle habitude", "page"]]],
            ["/settings", [["Paramètres", "true"]]],
            ["/settings/categories", [["Paramètres", "true"]]],
        ] as const) {
            await harness.navigateByUrl(url);
            const current = [
                ...harness.fixture.nativeElement.querySelectorAll("app-page-actions .current"),
            ].map((button: HTMLElement) => [
                button.getAttribute("aria-label"),
                button.getAttribute("aria-current"),
            ]);

            expect(current, url).toEqual(marked);
        }
    });
});
