import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { dayOverview } from "../habits/day-overview";
import { settle, TEST_DAY } from "../habits/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { SettingsPage } from "./settings-page";

describe("SettingsPage", () => {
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

    afterEach(() => vi.useRealTimers());

    async function renderPage(): Promise<ComponentFixture<SettingsPage>> {
        const fixture = TestBed.createComponent(SettingsPage);
        await settle();
        await fixture.whenStable();
        return fixture;
    }

    it("lists the settings, each opening its own page", async () => {
        const fixture = await renderPage();

        expect(fixture.nativeElement.querySelector(".card h1").textContent).toBe("Paramètres");
        const rows = [...fixture.nativeElement.querySelectorAll("a.setting")].map((link) => [
            link.querySelector(".name").textContent,
            link.getAttribute("href"),
        ]);
        expect(rows).toEqual([
            ["Compte", "/settings/account"],
            ["Catégories", "/settings/categories"],
            ["Habitudes archivées", "/settings/archives"],
            ["Pauses de série", "/settings/pauses"],
            ["Infos", "/settings/about"],
        ]);
    });

    describe("the switch of the level and the badges", () => {
        function input(fixture: ComponentFixture<SettingsPage>): HTMLInputElement {
            return fixture.nativeElement.querySelector("input[role=switch]");
        }

        async function answer(
            fixture: ComponentFixture<SettingsPage>,
            overview = dayOverview(TEST_DAY, []),
        ): Promise<void> {
            backend.expectOne(`/api/days/${TEST_DAY}`).flush(overview);
            await settle();
            await fixture.whenStable();
        }

        it("hides them, then shows them again", async () => {
            const fixture = await renderPage();
            await answer(fixture);
            expect(input(fixture).closest("label")!.textContent!.trim()).toBe("Niveau et badges");
            expect(input(fixture).checked).toBe(true);

            for (const badgesShown of [false, true]) {
                input(fixture).click();
                await settle();
                await fixture.whenStable();

                // Changed at once: the server has not answered yet.
                expect(input(fixture).checked).toBe(badgesShown);
                const request = backend.expectOne({ method: "PUT", url: "/api/preferences" });
                expect(request.request.body).toEqual({ badgesShown });
                request.flush({ badgesShown });
                await settle();
            }
        });

        it("is off when the user hid them before, e.g. on another phone", async () => {
            const fixture = await renderPage();
            await answer(fixture, dayOverview(TEST_DAY, [], [], [], { badgesShown: false }));

            expect(input(fixture).checked).toBe(false);
        });

        it("waits for the user's choice to be known", async () => {
            const fixture = await renderPage();
            expect(input(fixture).disabled).toBe(true);

            await answer(fixture);

            expect(input(fixture).disabled).toBe(false);
        });
    });

    it("names each row by its text only: its icon and chevron are not read", async () => {
        const fixture = await renderPage();

        const row = fixture.nativeElement.querySelector("a.setting");
        expect(row.querySelector(".tile").getAttribute("aria-hidden")).toBe("true");
        expect(row.querySelector(".chevron").getAttribute("aria-hidden")).toBe("true");
    });
});
