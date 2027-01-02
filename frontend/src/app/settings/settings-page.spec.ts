import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { settle } from "../habits/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { Preferences } from "./preferences";
import { SettingsPage } from "./settings-page";

describe("SettingsPage", () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideRouter([]),
                { provide: LocalStore, useClass: MemoryStore },
                { provide: Auth, useClass: FakeAuth },
            ],
        });
    });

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

    it("hides the level and the badges from the header with a switch, on at first", async () => {
        const fixture = await renderPage();
        const preferences = TestBed.inject(Preferences);
        const input: HTMLInputElement = fixture.nativeElement.querySelector("input[role=switch]");
        expect(input.closest("label")!.textContent!.trim()).toBe("Niveau et badges");
        expect(input.checked).toBe(true);

        input.click();
        await fixture.whenStable();
        expect(preferences.badgesShown()).toBe(false);
        expect(input.checked).toBe(false);

        input.click();
        expect(preferences.badgesShown()).toBe(true);
    });

    it("names each row by its text only: its icon and chevron are not read", async () => {
        const fixture = await renderPage();

        const row = fixture.nativeElement.querySelector("a.setting");
        expect(row.querySelector(".tile").getAttribute("aria-hidden")).toBe("true");
        expect(row.querySelector(".chevron").getAttribute("aria-hidden")).toBe("true");
    });
});
