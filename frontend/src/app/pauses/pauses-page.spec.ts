import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { dayOverview } from "../habits/day-overview";
import { Pause } from "../habits/habit";
import { pauseOver, settle, TEST_DAY } from "../habits/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { PausesPage } from "./pauses-page";

describe("PausesPage", () => {
    let backend: HttpTestingController;

    beforeEach(() => {
        // Saturday 12 December 2026, 9:00 on the phone.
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

    afterEach(() => {
        vi.useRealTimers();
        backend.verify();
    });

    /** Opens the page, which asks for the day, and answers with these pauses. */
    async function renderPageWith(...pauses: Pause[]): Promise<ComponentFixture<PausesPage>> {
        const fixture = TestBed.createComponent(PausesPage);
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [], [], pauses));
        await update(fixture);
        return fixture;
    }

    async function update(fixture: ComponentFixture<PausesPage>): Promise<void> {
        await settle();
        await fixture.whenStable();
    }

    /** Each pause as shown: its reason, its days, and whether it is over. */
    function rows(fixture: ComponentFixture<PausesPage>): (string | undefined)[][] {
        return [...fixture.nativeElement.querySelectorAll("a.pause")].map((row: HTMLElement) =>
            [".name", ".days", ".state"].map((part) =>
                row.querySelector(part)?.textContent?.trim().replaceAll("\u00a0", " "),
            ),
        );
    }

    it("lists the pauses, the most recent first, and says which are on or to come", async () => {
        const fixture = await renderPageWith(
            pauseOver("2025-08-01", "2025-08-15"),
            pauseOver("2026-12-11", TEST_DAY, "SICKNESS"),
            pauseOver("2026-12-20", "2027-01-03"),
        );

        expect(fixture.nativeElement.querySelector("h1").textContent).toBe("Pauses de série");
        expect(rows(fixture)).toEqual([
            ["Vacances", "20 décembre 2026 – 3 janvier 2027", "À venir"],
            ["Maladie", "11 – 12 décembre", "En cours"],
            ["Vacances", "1er – 15 août 2025", undefined],
        ]);
    });

    it("opens a pause, or a new one", async () => {
        const holiday = pauseOver("2026-12-20", "2026-12-28");
        const fixture = await renderPageWith(holiday);

        expect(fixture.nativeElement.querySelector("a.pause").getAttribute("href")).toBe(
            `/settings/pauses/${holiday.id}`,
        );
        expect(fixture.nativeElement.querySelector("a.primary").getAttribute("href")).toBe(
            "/settings/pauses/new",
        );
    });

    it("links back to the settings", async () => {
        const fixture = await renderPageWith();

        const back = fixture.nativeElement.querySelector("header a");
        expect(back.textContent).toBe("Retour");
        expect(back.getAttribute("href")).toBe("/settings");
    });

    it("says what a pause is for, even when there is none yet", async () => {
        const fixture = await renderPageWith();

        const text = fixture.nativeElement.textContent.replace(/\s+/g, " ");
        expect(rows(fixture)).toEqual([]);
        expect(text).toContain("une habitude loupée ne casse pas ta série");
        expect(text).toContain("Aucune pause pour l'instant.");
    });

    it("says so when the server cannot be reached, and tries again", async () => {
        const fixture = TestBed.createComponent(PausesPage);
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).error(new ProgressEvent("error"));
        await update(fixture);
        expect(fixture.nativeElement.textContent).toContain("Le serveur est injoignable.");

        fixture.nativeElement.querySelector("[role=alert] button").click();
        backend
            .expectOne(`/api/days/${TEST_DAY}`)
            .flush(dayOverview(TEST_DAY, [], [], [pauseOver(TEST_DAY, TEST_DAY)]));
        await update(fixture);

        expect(rows(fixture)).toEqual([["Vacances", "12 décembre", "En cours"]]);
    });
});
