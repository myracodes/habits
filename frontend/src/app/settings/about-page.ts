import { Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { AppUpdates, UpdateCheck } from "../app-updates";
import { APP_VERSION } from "../shared/app-version";
import { formatFrenchDate } from "../shared/locale";
import { PageActions } from "../shared/page-actions";

const UPDATE_MESSAGES: Record<UpdateCheck | "checking", string> = {
    checking: "Recherche d'une mise à jour…",
    "up-to-date": "L'app est à jour.",
    reloading: "Mise à jour…",
    unavailable: "Pas de mise à jour possible ici.",
    unreachable: "Impossible de vérifier pour l'instant\u00a0: vérifie ta connexion.",
};

/**
 * About the app: its version, with the way to be sure it is the latest, and who can see the user's
 * data.
 */
@Component({
    selector: "app-about-page",
    imports: [RouterLink, PageActions],
    templateUrl: "./about-page.html",
    styleUrl: "./about-page.scss",
})
export class AboutPage {
    private readonly appUpdates = inject(AppUpdates);

    /** "Version du 22 déc. 2026 · 644d0d7"; in development, no version. */
    protected readonly version = versionLabel();
    protected readonly updateMessage = signal<string | undefined>(undefined);

    protected async checkForUpdate(): Promise<void> {
        this.updateMessage.set(UPDATE_MESSAGES.checking);
        this.updateMessage.set(UPDATE_MESSAGES[await this.appUpdates.updateNow()]);
    }
}

function versionLabel(): string {
    const version = inject(APP_VERSION);
    if (version === undefined) {
        return "Version de développement";
    }
    return `Version du ${formatFrenchDate(version.builtOn, "d MMM y")} · ${version.commit}`;
}
