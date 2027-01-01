import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { dayOverview } from "../habits/day-overview";
import { DayOverview, HabitProgress } from "../habits/habit";
import { dailyHabit, habitHistory, settle, TEST_DAY, weekHistory } from "../habits/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { ArchivesPage } from "./archives-page";

describe("ArchivesPage", () => {
    const NO_CONTENT = { status: 204, statusText: "No Content" };

    let backend: HttpTestingController;

    beforeEach(() => {
        // Only the clock is faked: Saturday 12 December 2026, 9:00 on the phone.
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
        vi.restoreAllMocks();
        backend.verify();
    });

    function archived(name: string, archivedOn: string): HabitProgress {
        return { ...dailyHabit(name, 0, 1), archivedOn };
    }

    /** Opens the page, which asks for the day, and answers with this overview. */
    async function renderPageWith(overview: DayOverview): Promise<ComponentFixture<ArchivesPage>> {
        const fixture = TestBed.createComponent(ArchivesPage);
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(overview);
        await update(fixture);
        return fixture;
    }

    async function update(fixture: ComponentFixture<ArchivesPage>): Promise<void> {
        await settle();
        await fixture.whenStable();
    }

    /** Each archived habit as shown: its name and its day. */
    function rows(fixture: ComponentFixture<ArchivesPage>): string[][] {
        return [...fixture.nativeElement.querySelectorAll(".archived")].map((row: HTMLElement) => [
            row.querySelector(".name")!.textContent!.trim(),
            row.querySelector(".day")!.textContent!.trim(),
        ]);
    }

    function text(fixture: ComponentFixture<ArchivesPage>): string {
        return fixture.nativeElement.textContent;
    }

    it("lists the archived habits only, with the day each was archived", async () => {
        const fixture = await renderPageWith(
            dayOverview(TEST_DAY, [
                archived("Piano", "2026-12-01"),
                dailyHabit("Read", 0, 1),
                archived("Sing", "2026-11-20"),
            ]),
        );

        expect(rows(fixture)).toEqual([
            ["Piano", "Archivée le 1er déc. 2026"],
            ["Sing", "Archivée le 20 nov. 2026"],
        ]);
        expect(fixture.nativeElement.querySelector("h1").textContent).toBe("Habitudes archivées");
    });

    it("links back to the settings", async () => {
        const fixture = await renderPageWith(dayOverview(TEST_DAY, []));

        const back = fixture.nativeElement.querySelector("header a");
        expect(back.textContent).toBe("Retour");
        expect(back.getAttribute("href")).toBe("/settings");
    });

    it("says what an archive keeps, and what a deletion does not", async () => {
        const fixture = await renderPageWith(dayOverview(TEST_DAY, []));

        expect(text(fixture)).toContain("garde son historique, ses points et ses badges");
        expect(text(fixture)).toContain("Supprimée, elle ne laisse aucune trace.");
        expect(text(fixture)).toContain("Aucune habitude archivée.");
    });

    it("restores a habit at once, names it for screen readers, and tells the server", async () => {
        const piano = archived("Piano", "2026-12-01");
        const fixture = await renderPageWith(dayOverview(TEST_DAY, [piano]));
        const restore = fixture.nativeElement.querySelector("button[aria-label='Réactiver Piano']");

        restore.click();
        await update(fixture);

        expect(rows(fixture)).toEqual([]);
        expect(fixture.nativeElement.querySelector("[role=status]").textContent).toBe(
            "«\u00a0Piano\u00a0» est de nouveau suivie.",
        );
        backend
            .expectOne({ method: "DELETE", url: `/api/habits/${piano.id}/archive` })
            .flush(null, NO_CONTENT);
    });

    it("deletes a habit for good once confirmed, without restoring it first", async () => {
        const confirmed = vi.spyOn(window, "confirm").mockReturnValue(true);
        const piano = archived("Piano", "2026-12-01");
        const localStore = TestBed.inject(LocalStore);
        await localStore.set("history", [
            { key: "week", history: weekHistory(habitHistory(piano, { "2026-12-01": 1 }, [])) },
        ]);
        const fixture = await renderPageWith(
            dayOverview(TEST_DAY, [piano, archived("Sing", "2026-11-20")]),
        );

        fixture.nativeElement.querySelector("button[aria-label='Supprimer Piano']").click();
        await update(fixture);

        expect(confirmed).toHaveBeenCalledWith(
            "Supprimer «\u00a0Piano\u00a0» pour toujours\u00a0? Son historique, ses points et ses badges seront effacés.",
        );
        expect(rows(fixture).map(([name]) => name)).toEqual(["Sing"]);
        expect(fixture.nativeElement.querySelector("[role=status]").textContent).toBe(
            "«\u00a0Piano\u00a0» est supprimée.",
        );
        // Nothing of it stays on the phone either, in the dashboards saved there.
        expect(JSON.stringify(await localStore.get("history"))).not.toContain("Piano");
        backend
            .expectOne({ method: "DELETE", url: `/api/habits/${piano.id}` })
            .flush(null, NO_CONTENT);
    });

    it("keeps the habit when the deletion is not confirmed", async () => {
        vi.spyOn(window, "confirm").mockReturnValue(false);
        const fixture = await renderPageWith(
            dayOverview(TEST_DAY, [archived("Piano", "2026-12-01")]),
        );

        fixture.nativeElement.querySelector("button[aria-label='Supprimer Piano']").click();
        await update(fixture);

        expect(rows(fixture).map(([name]) => name)).toEqual(["Piano"]);
        backend.expectNone({ method: "DELETE" });
    });

    it("offers to try again when the server cannot be reached", async () => {
        const fixture = TestBed.createComponent(ArchivesPage);
        await update(fixture);
        backend.expectOne(`/api/days/${TEST_DAY}`).error(new ProgressEvent("error"));
        await update(fixture);
        expect(text(fixture)).toContain("Le serveur est injoignable.");

        fixture.nativeElement.querySelector("[role=alert] button").click();
        backend
            .expectOne(`/api/days/${TEST_DAY}`)
            .flush(dayOverview(TEST_DAY, [archived("Piano", "2026-12-01")]));
        await update(fixture);

        expect(rows(fixture).map(([name]) => name)).toEqual(["Piano"]);
    });
});
