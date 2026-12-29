import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { AppUpdates, UpdateCheck } from "../app-updates";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { dayOverview } from "../habits/day-overview";
import { HabitStore } from "../habits/habit-store";
import { dailyHabit, settle, TEST_DAY } from "../habits/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { APP_VERSION, AppVersion } from "../shared/app-version";
import { AccountPage } from "./account-page";

describe("AccountPage", () => {
    let backend: HttpTestingController;
    let updateNow: ReturnType<typeof vi.fn<() => Promise<UpdateCheck>>>;
    let version: AppVersion | undefined;

    beforeEach(() => {
        version = undefined;
        updateNow = vi.fn(() => Promise.resolve<UpdateCheck>("up-to-date"));
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(2026, 11, 12, 9, 0));
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                provideRouter([]),
                { provide: LocalStore, useClass: MemoryStore },
                { provide: Auth, useClass: FakeAuth },
                { provide: AppUpdates, useValue: { updateNow } },
                // Read when the page is made: a test can set it before.
                { provide: APP_VERSION, useFactory: () => version },
            ],
        });
        backend = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        // First: if verify() fails, the fake clock must not leak into the next tests.
        vi.useRealTimers();
        backend.verify();
    });

    async function renderPage(): Promise<ComponentFixture<AccountPage>> {
        const fixture = TestBed.createComponent(AccountPage);
        await fixture.whenStable();
        return fixture;
    }

    async function signOut(fixture: ComponentFixture<AccountPage>): Promise<void> {
        fixture.nativeElement.querySelector("button.sign-out").click();
        await settle();
        await fixture.whenStable();
    }

    /** A check-in the server could not get: it waits on the phone. */
    async function leaveOneChangeUnsent(): Promise<void> {
        const store = TestBed.inject(HabitStore);
        const habit = dailyHabit("Drink water", 1, 3);
        const refreshed = store.refresh();
        backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [habit]));
        await refreshed;
        store.checkIn(habit.id);
        await settle();
        backend.expectOne({ method: "PUT" }).error(new ProgressEvent("error"));
        await settle();
    }

    it("shows the e-mail of the signed-in user", async () => {
        const fixture = await renderPage();

        expect(fixture.nativeElement.querySelector(".card h1").textContent).toBe("Compte");
        expect(fixture.nativeElement.querySelector("dd").textContent).toBe(FakeAuth.email);
    });

    it("links back to today", async () => {
        const fixture = await renderPage();

        const back = fixture.nativeElement.querySelector("header a");
        expect(back.textContent).toBe("Retour");
        expect(back.getAttribute("href")).toBe("/");
    });

    describe("signing out", () => {
        it("signs out at once when every change is sent", async () => {
            vi.spyOn(window, "confirm");
            const fixture = await renderPage();

            await signOut(fixture);

            expect(window.confirm).not.toHaveBeenCalled();
            expect(TestBed.inject(Auth).signedIn()).toBe(false);
        });

        it("asks first when changes are not sent yet, and stays signed in if not confirmed", async () => {
            vi.spyOn(window, "confirm").mockReturnValue(false);
            const fixture = await renderPage();
            await leaveOneChangeUnsent();

            await signOut(fixture);

            expect(window.confirm).toHaveBeenCalledWith(
                "1 modification pas encore envoyée sera perdue. Se déconnecter quand même\u00a0?",
            );
            expect(TestBed.inject(Auth).signedIn()).toBe(true);
        });

        it("signs out when the loss of the changes is confirmed", async () => {
            vi.spyOn(window, "confirm").mockReturnValue(true);
            const fixture = await renderPage();
            await leaveOneChangeUnsent();

            await signOut(fixture);

            expect(TestBed.inject(Auth).signedIn()).toBe(false);
        });
    });

    describe("deleting the account", () => {
        // jsdom has no modal windows yet: they open and close by their attribute, as in a browser.
        const dialogs = HTMLDialogElement.prototype;
        const { showModal, close } = dialogs;
        beforeEach(() => {
            dialogs.showModal = function (this: HTMLDialogElement) {
                this.setAttribute("open", "");
            };
            dialogs.close = function (this: HTMLDialogElement) {
                this.removeAttribute("open");
            };
        });
        afterEach(() => {
            dialogs.showModal = showModal;
            dialogs.close = close;
        });

        function dialog(fixture: ComponentFixture<AccountPage>): HTMLDialogElement {
            return fixture.nativeElement.querySelector("dialog");
        }

        function deleteButton(fixture: ComponentFixture<AccountPage>): HTMLButtonElement {
            return dialog(fixture).querySelector("button.danger")!;
        }

        async function openDialog(fixture: ComponentFixture<AccountPage>): Promise<void> {
            fixture.nativeElement.querySelector(".danger-zone button").click();
            await fixture.whenStable();
        }

        async function typeEmail(
            fixture: ComponentFixture<AccountPage>,
            email: string,
        ): Promise<void> {
            const input: HTMLInputElement = dialog(fixture).querySelector("input")!;
            input.value = email;
            input.dispatchEvent(new Event("input"));
            await fixture.whenStable();
        }

        async function confirmDeletion(fixture: ComponentFixture<AccountPage>): Promise<void> {
            deleteButton(fixture).click();
            await settle();
            await fixture.whenStable();
        }

        it("opens a window that says what will be lost for good", async () => {
            const fixture = await renderPage();
            expect(dialog(fixture).open).toBe(false);

            await openDialog(fixture);

            expect(dialog(fixture).open).toBe(true);
            const text = dialog(fixture).textContent!;
            expect(text).toContain("Supprimer ton compte\u00a0?");
            expect(text).toContain(
                "La suppression est définitive pour tous les éléments suivants\u00a0:",
            );
            expect(text).toContain("tes habitudes et tout leur historique");
            expect(text).toContain("ton compte\u00a0: e-mail et mot de passe.");
            expect(text).toContain(`tape l'e-mail du compte\u00a0: ${FakeAuth.email}`);
        });

        it("only lets the user delete once the account's e-mail is typed", async () => {
            const fixture = await renderPage();
            await openDialog(fixture);
            expect(deleteButton(fixture).disabled).toBe(true);

            await typeEmail(fixture, "someone@example.com");
            expect(deleteButton(fixture).disabled).toBe(true);

            await typeEmail(fixture, ` ${FakeAuth.email.toUpperCase()} `);
            expect(deleteButton(fixture).disabled).toBe(false);
        });

        it("deletes the account on the server, then signs out", async () => {
            const fixture = await renderPage();
            await openDialog(fixture);
            await typeEmail(fixture, FakeAuth.email);

            deleteButton(fixture).click();
            await settle();
            backend.expectOne({ method: "DELETE", url: "/api/account" }).flush(null, {
                status: 204,
                statusText: "No Content",
            });
            await settle();
            await fixture.whenStable();

            expect(TestBed.inject(Auth).signedIn()).toBe(false);
            expect(dialog(fixture).open).toBe(false);
        });

        it("says that the changes not sent yet will be lost, and drops them first", async () => {
            const fixture = await renderPage();
            await leaveOneChangeUnsent();
            await openDialog(fixture);
            expect(dialog(fixture).textContent).toContain(
                "1 modification pas encore envoyée sera perdue aussi.",
            );
            await typeEmail(fixture, FakeAuth.email);

            await confirmDeletion(fixture);

            expect(TestBed.inject(HabitStore).pendingCount()).toBe(0);
            expect(await TestBed.inject(LocalStore).get("outbox")).toEqual([]);
            backend.expectOne({ method: "DELETE", url: "/api/account" }).flush(null, {
                status: 204,
                statusText: "No Content",
            });
            await settle();
        });

        it("stays signed in and says so when the server could not delete everything", async () => {
            const fixture = await renderPage();
            await openDialog(fixture);
            await typeEmail(fixture, FakeAuth.email);

            await confirmDeletion(fixture);
            backend
                .expectOne({ method: "DELETE", url: "/api/account" })
                .flush(null, { status: 503, statusText: "Service Unavailable" });
            await settle();
            // What is left is asked again, to show it.
            backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, []));
            await settle();
            await fixture.whenStable();

            expect(TestBed.inject(Auth).signedIn()).toBe(true);
            expect(dialog(fixture).querySelector("[role=alert]")?.textContent).toBe(
                "Ton compte n'a pas pu être supprimé. Vérifie ta connexion, puis réessaie.",
            );
        });

        it("explains that the demo account cannot be deleted", async () => {
            const fixture = await renderPage();
            await openDialog(fixture);
            await typeEmail(fixture, FakeAuth.email);

            await confirmDeletion(fixture);
            backend
                .expectOne({ method: "DELETE", url: "/api/account" })
                .flush(null, { status: 409, statusText: "Conflict" });
            await settle();
            // What is left is asked again, to show it.
            backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, []));
            await settle();
            await fixture.whenStable();

            expect(TestBed.inject(Auth).signedIn()).toBe(true);
            expect(dialog(fixture).querySelector("[role=alert]")?.textContent).toBe(
                "Le compte de démonstration ne peut pas être supprimé.",
            );
        });

        it("closes without deleting anything when cancelled", async () => {
            const fixture = await renderPage();
            await openDialog(fixture);
            await typeEmail(fixture, FakeAuth.email);

            const cancel = [...dialog(fixture).querySelectorAll("button")].find(
                (button) => button.textContent!.trim() === "Annuler",
            )!;
            expect(cancel.hasAttribute("autofocus")).toBe(true);
            cancel.click();
            await fixture.whenStable();

            expect(dialog(fixture).open).toBe(false);
            expect(TestBed.inject(Auth).signedIn()).toBe(true);
        });

        it("starts empty when opened again", async () => {
            const fixture = await renderPage();
            await openDialog(fixture);
            await typeEmail(fixture, FakeAuth.email);
            dialog(fixture).close();

            await openDialog(fixture);

            expect(dialog(fixture).querySelector("input")!.value).toBe("");
            expect(deleteButton(fixture).disabled).toBe(true);
        });
    });

    describe("version", () => {
        function versionText(fixture: ComponentFixture<AccountPage>): string {
            return fixture.nativeElement.querySelector(".version p").textContent.trim();
        }

        function status(fixture: ComponentFixture<AccountPage>): string {
            return fixture.nativeElement.querySelector(".version [role=status]").textContent.trim();
        }

        async function lookForUpdate(fixture: ComponentFixture<AccountPage>): Promise<void> {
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
