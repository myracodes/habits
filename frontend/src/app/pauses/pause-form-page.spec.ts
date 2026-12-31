import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { dayOverview } from "../habits/day-overview";
import { Pause } from "../habits/habit";
import { HabitStore } from "../habits/habit-store";
import { pauseOver, settle, TEST_DAY } from "../habits/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { PauseFormPage } from "./pause-form-page";

describe("PauseFormPage", () => {
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

    let backend: HttpTestingController;
    let router: Router;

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
        router = TestBed.inject(Router);
        vi.spyOn(router, "navigateByUrl").mockResolvedValue(true);
    });

    afterEach(() => {
        // First: if verify() fails, the fake clock and the spies must not leak into the next tests.
        vi.useRealTimers();
        vi.restoreAllMocks();
        backend.verify();
    });

    /** The phone knows these pauses: the server answered with them. */
    async function knowing(...pauses: Pause[]): Promise<void> {
        const refreshed = TestBed.inject(HabitStore).refresh();
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [], [], pauses));
        await refreshed;
    }

    async function renderForm(pauseId?: string): Promise<ComponentFixture<PauseFormPage>> {
        const fixture = TestBed.createComponent(PauseFormPage);
        if (pauseId !== undefined) {
            fixture.componentRef.setInput("pauseId", pauseId);
        }
        await update(fixture);
        return fixture;
    }

    async function update(fixture: ComponentFixture<PauseFormPage>): Promise<void> {
        await settle();
        await fixture.whenStable();
    }

    function element<T extends HTMLElement>(
        fixture: ComponentFixture<PauseFormPage>,
        selector: string,
    ): T {
        return fixture.nativeElement.querySelector(selector);
    }

    /** The days in the fields: the first one, then the last one. */
    function days(fixture: ComponentFixture<PauseFormPage>): string[] {
        return ["#pause-start", "#pause-end"].map(
            (field) => element<HTMLInputElement>(fixture, field).value,
        );
    }

    /** Chooses a day as the phone's calendar does: the field says it at once, then once closed. */
    async function chooseDay(
        fixture: ComponentFixture<PauseFormPage>,
        field: "#pause-start" | "#pause-end",
        day: string,
    ): Promise<void> {
        const input = element<HTMLInputElement>(fixture, field);
        input.value = day;
        input.dispatchEvent(new Event("input"));
        input.dispatchEvent(new Event("change"));
        await fixture.whenStable();
    }

    /** The reasons: their name, and whether it is the chosen one. */
    function reasons(fixture: ComponentFixture<PauseFormPage>): [string, boolean][] {
        return [...fixture.nativeElement.querySelectorAll("label.reason")].map(
            (reason: HTMLElement) => [
                reason.textContent!.trim(),
                reason.querySelector("input")!.checked,
            ],
        );
    }

    async function chooseReason(
        fixture: ComponentFixture<PauseFormPage>,
        name: string,
    ): Promise<void> {
        for (const reason of fixture.nativeElement.querySelectorAll("label.reason")) {
            if (reason.textContent.trim() === name) {
                reason.querySelector("input").click();
            }
        }
        await fixture.whenStable();
    }

    async function submit(fixture: ComponentFixture<PauseFormPage>): Promise<void> {
        element(fixture, "form").dispatchEvent(new Event("submit", { cancelable: true }));
        await settle();
        fixture.detectChanges();
    }

    function errors(fixture: ComponentFixture<PauseFormPage>): string[] {
        return [...fixture.nativeElement.querySelectorAll(".field-error")].map(
            (error: HTMLElement) => error.textContent!,
        );
    }

    describe("creating a pause", () => {
        it("offers a holiday of one day, today", async () => {
            const fixture = await renderForm();

            expect(element(fixture, "h1").textContent!.trim()).toBe("Nouvelle pause");
            expect(reasons(fixture)).toEqual([
                ["Vacances", true],
                ["Maladie", false],
            ]);
            expect(days(fixture)).toEqual([TEST_DAY, TEST_DAY]);
            expect(element(fixture, ".length").textContent).toBe("1 jour");
        });

        it("saves the pause, then goes back to the pauses", async () => {
            const fixture = await renderForm();

            await chooseDay(fixture, "#pause-start", "2026-12-20");
            await chooseDay(fixture, "#pause-end", "2026-12-28");
            expect(element(fixture, ".length").textContent).toBe("9 jours");
            await submit(fixture);

            expect(router.navigateByUrl).toHaveBeenCalledWith("/settings/pauses");
            const request = backend.expectOne({ method: "PUT" });
            expect(request.request.url).toMatch(/^\/api\/pauses\//);
            expect(request.request.url.split("/").at(-1)).toMatch(UUID);
            expect(request.request.body).toEqual({
                reason: "HOLIDAY",
                start: "2026-12-20",
                end: "2026-12-28",
            });
        });

        it("saves sick days, in the past too", async () => {
            const fixture = await renderForm();

            await chooseReason(fixture, "Maladie");
            await chooseDay(fixture, "#pause-start", "2026-12-10");
            await submit(fixture);

            expect(backend.expectOne({ method: "PUT" }).request.body).toEqual({
                reason: "SICKNESS",
                start: "2026-12-10",
                end: TEST_DAY,
            });
        });

        it("moves the last day along when the first one is chosen after it", async () => {
            const fixture = await renderForm();

            await chooseDay(fixture, "#pause-start", "2027-02-20");

            expect(days(fixture)).toEqual(["2027-02-20", "2027-02-20"]);
        });

        it("refuses a last day before the first one", async () => {
            const fixture = await renderForm();

            await chooseDay(fixture, "#pause-end", "2026-12-11");
            await submit(fixture);

            expect(errors(fixture)).toEqual(["Il est avant le premier jour."]);
            expect(element(fixture, ".length")).toBeNull();
            expect(router.navigateByUrl).not.toHaveBeenCalled();
            backend.expectNone({ method: "PUT" });
        });

        it("refuses a pause longer than the server accepts, a year", async () => {
            const fixture = await renderForm();

            // 366 days, then 367.
            await chooseDay(fixture, "#pause-end", "2027-12-12");
            expect(element(fixture, ".length").textContent).toBe("366 jours");
            await chooseDay(fixture, "#pause-end", "2027-12-13");
            await submit(fixture);

            expect(errors(fixture)).toEqual(["366 jours au maximum."]);
            backend.expectNone({ method: "PUT" });
        });

        it("asks for the days that were cleared", async () => {
            const fixture = await renderForm();

            await chooseDay(fixture, "#pause-start", "");
            await chooseDay(fixture, "#pause-end", "");
            await submit(fixture);

            expect(errors(fixture)).toEqual([
                "Choisis le premier jour.",
                "Choisis le dernier jour.",
            ]);
            backend.expectNone({ method: "PUT" });
        });

        it("can be left without saving, back to the pauses, from under the save button", async () => {
            const fixture = await renderForm();

            const actions = [...fixture.nativeElement.querySelectorAll(".actions > *")];
            expect(actions.map((action) => action.textContent.trim())).toEqual([
                "Enregistrer",
                "Annuler",
            ]);
            expect(actions[1].getAttribute("href")).toBe("/settings/pauses");
        });
    });

    describe("editing a pause", () => {
        const sickDays = pauseOver("2026-12-08", "2026-12-10", "SICKNESS");

        it("is filled with the pause, and saves it under the same id", async () => {
            await knowing(sickDays);
            const fixture = await renderForm(sickDays.id);

            expect(element(fixture, "h1").textContent!.trim()).toBe("Modifier la pause");
            expect(reasons(fixture)).toEqual([
                ["Vacances", false],
                ["Maladie", true],
            ]);
            expect(days(fixture)).toEqual(["2026-12-08", "2026-12-10"]);

            await chooseDay(fixture, "#pause-end", "2026-12-09");
            await submit(fixture);

            const request = backend.expectOne({
                method: "PUT",
                url: `/api/pauses/${sickDays.id}`,
            });
            expect(request.request.body).toEqual({
                reason: "SICKNESS",
                start: "2026-12-08",
                end: "2026-12-09",
            });
        });

        it("asks the server when the pause is not known on the phone yet", async () => {
            const fixture = await renderForm(sickDays.id);

            backend
                .expectOne(`/api/days/${TEST_DAY}`)
                .flush(dayOverview(TEST_DAY, [], [], [sickDays]));
            await update(fixture);

            expect(days(fixture)).toEqual(["2026-12-08", "2026-12-10"]);
        });

        it("says so when the pause does not exist", async () => {
            const fixture = await renderForm(crypto.randomUUID());

            backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, []));
            await update(fixture);

            expect(fixture.nativeElement.textContent).toContain(
                "Cette pause n'a pas pu être chargée.",
            );
        });

        it("deletes the pause once confirmed, then goes back to the pauses", async () => {
            vi.spyOn(window, "confirm").mockReturnValue(true);
            await knowing(sickDays);
            const fixture = await renderForm(sickDays.id);

            element<HTMLButtonElement>(fixture, "button.danger").click();
            await settle();

            expect(window.confirm).toHaveBeenCalledWith(
                "Supprimer cette pause\u00a0? Les habitudes loupées ces jours-là casseront à nouveau ta série.",
            );
            expect(router.navigateByUrl).toHaveBeenCalledWith("/settings/pauses");
            backend.expectOne({ method: "DELETE", url: `/api/pauses/${sickDays.id}` });
        });

        it("keeps the pause when the deletion is not confirmed", async () => {
            vi.spyOn(window, "confirm").mockReturnValue(false);
            await knowing(sickDays);
            const fixture = await renderForm(sickDays.id);

            element<HTMLButtonElement>(fixture, "button.danger").click();
            await settle();

            backend.expectNone({ method: "DELETE" });
            expect(router.navigateByUrl).not.toHaveBeenCalled();
        });
    });
});
