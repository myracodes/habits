import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { AppUpdates, UpdateCheck } from "../app-updates";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { settle } from "../habits/testing";
import { APP_VERSION, AppVersion } from "../shared/app-version";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { AboutPage } from "./about-page";

describe("AboutPage", () => {
    let updateNow: ReturnType<typeof vi.fn<() => Promise<UpdateCheck>>>;
    let version: AppVersion | undefined;

    beforeEach(() => {
        version = undefined;
        updateNow = vi.fn(() => Promise.resolve<UpdateCheck>("up-to-date"));
        TestBed.configureTestingModule({
            providers: [
                provideRouter([]),
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: LocalStore, useClass: MemoryStore },
                { provide: Auth, useClass: FakeAuth },
                { provide: AppUpdates, useValue: { updateNow } },
                // Read when the page is made: a test can set it before.
                { provide: APP_VERSION, useFactory: () => version },
            ],
        });
    });

    async function renderPage(): Promise<ComponentFixture<AboutPage>> {
        const fixture = TestBed.createComponent(AboutPage);
        await fixture.whenStable();
        return fixture;
    }

    it("is titled Infos, and links back to the settings", async () => {
        const fixture = await renderPage();

        expect(fixture.nativeElement.querySelector(".card h1").textContent).toBe("Infos");
        const back = fixture.nativeElement.querySelector("header a");
        expect(back.textContent).toBe("Retour");
        expect(back.getAttribute("href")).toBe("/settings");
    });

    it("says what the admin can see of the user's data", async () => {
        const fixture = await renderPage();

        const data = fixture.nativeElement.querySelector(".data");
        expect(data.querySelector("h2").textContent).toBe("Tes données");
        expect([...data.querySelectorAll("li")].map((item) => item.textContent)).toEqual([
            "ton e-mail et le jour de ta dernière connexion\u00a0;",
            "tes habitudes, tes catégories et les jours où tu les as faites.",
        ]);
    });

    describe("version", () => {
        function versionText(fixture: ComponentFixture<AboutPage>): string {
            return fixture.nativeElement.querySelector(".version p").textContent.trim();
        }

        function status(fixture: ComponentFixture<AboutPage>): string {
            return fixture.nativeElement.querySelector(".version [role=status]").textContent.trim();
        }

        async function lookForUpdate(fixture: ComponentFixture<AboutPage>): Promise<void> {
            fixture.nativeElement.querySelector(".version button").click();
            await settle();
            await fixture.whenStable();
        }

        it("says the version of the app: the day it was built and its commit", async () => {
            version = { commit: "644d0d7", builtOn: "2026-12-01" };

            const fixture = await renderPage();

            expect(versionText(fixture)).toBe("Version du 1er déc. 2026 · 644d0d7");
        });

        it("says when the app was not built for publishing", async () => {
            const fixture = await renderPage();

            expect(versionText(fixture)).toBe("Version de développement");
        });

        it.each<[UpdateCheck, string]>([
            ["up-to-date", "L'app est à jour."],
            ["reloading", "Mise à jour…"],
            ["unreachable", "Impossible de vérifier pour l'instant\u00a0: vérifie ta connexion."],
            ["unavailable", "Pas de mise à jour possible ici."],
        ])("looks for an update when asked, and says the result: %s", async (result, message) => {
            updateNow.mockResolvedValue(result);
            const fixture = await renderPage();
            expect(status(fixture)).toBe("");

            await lookForUpdate(fixture);

            expect(updateNow).toHaveBeenCalledTimes(1);
            expect(status(fixture)).toBe(message);
        });
    });
});
