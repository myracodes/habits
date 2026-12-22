import { DestroyRef, DOCUMENT, inject, Injectable, InjectionToken } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { SwUpdate } from "@angular/service-worker";
import { filter, fromEvent } from "rxjs";

/** Reloads the page. A token, so that the tests can tell when the page would reload. */
export const RELOAD_PAGE = new InjectionToken<() => void>("RELOAD_PAGE", {
    factory: () => {
        const document = inject(DOCUMENT);
        return () => document.location.reload();
    },
});

/**
 * What looking for a new version at the user's request gave. unavailable: no service worker, e.g.
 * in development. unreachable: the site could not be reached, e.g. offline.
 */
export type UpdateCheck = "up-to-date" | "reloading" | "unavailable" | "unreachable";

/**
 * Brings the new versions of the app. The service worker downloads a new version in the
 * background, but the page goes on with the version it started with. Installed on the home
 * screen, the app may stay open for days: each time it comes back to the screen, it looks for a
 * new version, and uses one already downloaded at once, with a reload. Nothing is lost: the data
 * and the changes not sent yet are kept on the phone.
 */
@Injectable({ providedIn: "root" })
export class AppUpdates {
    private readonly updates = inject(SwUpdate);
    private readonly document = inject(DOCUMENT);
    private readonly reload = inject(RELOAD_PAGE);
    private readonly destroyRef = inject(DestroyRef);
    private versionReady = false;

    watch(): void {
        // No service worker in development (ng serve) and in the tests.
        if (!this.updates.isEnabled) {
            return;
        }
        this.updates.versionUpdates
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(({ type }) => {
                if (type === "VERSION_READY") {
                    this.versionReady = true;
                }
            });
        // The version kept on the phone cannot be used any more, e.g. the browser deleted some of
        // its files: the page starts again from the server's version.
        this.updates.unrecoverable
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.reload());
        fromEvent(this.document, "visibilitychange")
            .pipe(
                filter(() => this.document.visibilityState === "visible"),
                takeUntilDestroyed(this.destroyRef),
            )
            .subscribe(() => this.cameBack());
    }

    /**
     * Looks for a new version now, for the user who wants to be sure to have the latest one: if there
     * is one, it is downloaded, then used at once with a reload.
     */
    async updateNow(): Promise<UpdateCheck> {
        if (!this.updates.isEnabled) {
            return "unavailable";
        }
        try {
            // Resolves once a new version is downloaded, not only found.
            if (this.versionReady || (await this.updates.checkForUpdate())) {
                this.reload();
                return "reloading";
            }
            return "up-to-date";
        } catch {
            return "unreachable";
        }
    }

    private cameBack(): void {
        if (this.versionReady) {
            this.reload();
            return;
        }
        // Offline, nothing is found: the next return to the screen looks again.
        this.updates.checkForUpdate().catch(() => undefined);
    }
}
