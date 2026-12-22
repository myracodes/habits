import { TestBed } from "@angular/core/testing";
import { SwUpdate, UnrecoverableStateEvent, VersionEvent } from "@angular/service-worker";
import { Subject } from "rxjs";
import { AppUpdates, RELOAD_PAGE } from "./app-updates";
import { settle } from "./habits/testing";

describe("AppUpdates", () => {
    const VERSION = { hash: "new" };
    let versionUpdates: Subject<VersionEvent>;
    let unrecoverable: Subject<UnrecoverableStateEvent>;
    let checkForUpdate: ReturnType<typeof vi.fn<() => Promise<boolean>>>;
    let reload: ReturnType<typeof vi.fn<() => void>>;

    beforeEach(() => {
        versionUpdates = new Subject();
        unrecoverable = new Subject();
        checkForUpdate = vi.fn(() => Promise.resolve(false));
        reload = vi.fn();
    });

    afterEach(() => {
        // Back to the browser's own value, hidden by setVisibility.
        Reflect.deleteProperty(document, "visibilityState");
    });

    /** Starts watching, with a service worker in the browser or not. */
    function watch(isEnabled = true): void {
        TestBed.configureTestingModule({
            providers: [
                {
                    provide: SwUpdate,
                    useValue: { isEnabled, versionUpdates, unrecoverable, checkForUpdate },
                },
                { provide: RELOAD_PAGE, useValue: reload },
            ],
        });
        TestBed.inject(AppUpdates).watch();
    }

    function setVisibility(state: DocumentVisibilityState): void {
        Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
        document.dispatchEvent(new Event("visibilitychange"));
    }

    /** The user leaves the app, then opens it again from the home screen. */
    function leaveAndComeBack(): void {
        setVisibility("hidden");
        setVisibility("visible");
    }

    it("looks for a new version each time the app comes back to the screen", () => {
        watch();

        leaveAndComeBack();
        leaveAndComeBack();

        expect(checkForUpdate).toHaveBeenCalledTimes(2);
        expect(reload).not.toHaveBeenCalled();
    });

    it("uses a downloaded version when the app comes back to the screen, not before", () => {
        watch();

        versionUpdates.next({
            type: "VERSION_READY",
            currentVersion: { hash: "old" },
            latestVersion: VERSION,
        });
        expect(reload).not.toHaveBeenCalled();
        setVisibility("hidden");
        expect(reload).not.toHaveBeenCalled();

        setVisibility("visible");
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it("waits for a version to be downloaded, not only found", () => {
        watch();

        versionUpdates.next({ type: "VERSION_DETECTED", version: VERSION });
        leaveAndComeBack();

        expect(reload).not.toHaveBeenCalled();
    });

    it("starts again when the version kept on the phone cannot be used", () => {
        watch();

        unrecoverable.next({ type: "UNRECOVERABLE_STATE", reason: "files deleted" });

        expect(reload).toHaveBeenCalledTimes(1);
    });

    it("looks again the next time when the server cannot be reached", async () => {
        checkForUpdate.mockRejectedValue(new Error("offline"));
        watch();

        leaveAndComeBack();
        await settle();
        leaveAndComeBack();

        expect(checkForUpdate).toHaveBeenCalledTimes(2);
        expect(reload).not.toHaveBeenCalled();
    });

    describe("at the user's request", () => {
        it("downloads a new version, then uses it at once", async () => {
            checkForUpdate.mockResolvedValue(true);
            watch();

            expect(await TestBed.inject(AppUpdates).updateNow()).toBe("reloading");
            expect(reload).toHaveBeenCalledTimes(1);
        });

        it("uses at once a version already downloaded", async () => {
            watch();
            versionUpdates.next({
                type: "VERSION_READY",
                currentVersion: { hash: "old" },
                latestVersion: VERSION,
            });

            expect(await TestBed.inject(AppUpdates).updateNow()).toBe("reloading");
            expect(checkForUpdate).not.toHaveBeenCalled();
            expect(reload).toHaveBeenCalledTimes(1);
        });

        it("says when the app is up to date", async () => {
            watch();

            expect(await TestBed.inject(AppUpdates).updateNow()).toBe("up-to-date");
            expect(reload).not.toHaveBeenCalled();
        });

        it("says when the site cannot be reached", async () => {
            checkForUpdate.mockRejectedValue(new Error("offline"));
            watch();

            expect(await TestBed.inject(AppUpdates).updateNow()).toBe("unreachable");
        });

        it("says when there is no service worker, as in development", async () => {
            watch(false);

            expect(await TestBed.inject(AppUpdates).updateNow()).toBe("unavailable");
            expect(checkForUpdate).not.toHaveBeenCalled();
        });
    });

    it("does nothing without a service worker, as in development", () => {
        watch(false);

        versionUpdates.next({
            type: "VERSION_READY",
            currentVersion: { hash: "old" },
            latestVersion: VERSION,
        });
        leaveAndComeBack();

        expect(checkForUpdate).not.toHaveBeenCalled();
        expect(reload).not.toHaveBeenCalled();
    });
});
