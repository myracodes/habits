import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { SettingsPage } from "./settings-page";

describe("SettingsPage", () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideRouter([]),
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: LocalStore, useClass: MemoryStore },
                { provide: Auth, useClass: FakeAuth },
            ],
        });
    });

    async function renderPage(): Promise<ComponentFixture<SettingsPage>> {
        const fixture = TestBed.createComponent(SettingsPage);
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
            ["Infos", "/settings/about"],
        ]);
    });

    it("names each row by its text only: its icon and chevron are not read", async () => {
        const fixture = await renderPage();

        const row = fixture.nativeElement.querySelector("a.setting");
        expect(row.querySelector(".tile").getAttribute("aria-hidden")).toBe("true");
        expect(row.querySelector(".chevron").getAttribute("aria-hidden")).toBe("true");
    });

    it("links back to today", async () => {
        const fixture = await renderPage();

        const back = fixture.nativeElement.querySelector("header a");
        expect(back.textContent).toBe("Retour");
        expect(back.getAttribute("href")).toBe("/");
    });
});
