import { Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { AppUpdates, UpdateCheck } from "../app-updates";
import { Auth } from "../auth/auth";
import { HabitStore } from "../habits/habit-store";
import { APP_VERSION } from "../shared/app-version";
import { formatFrenchDate } from "../shared/locale";
import { DeleteAccountDialog } from "./delete-account-dialog";

const UPDATE_MESSAGES: Record<UpdateCheck | "checking", string> = {
    checking: "Recherche d'une mise à jour…",
    "up-to-date": "L'app est à jour.",
    reloading: "Mise à jour…",
    unavailable: "Pas de mise à jour possible ici.",
    unreachable: "Impossible de vérifier pour l'instant\u00a0: vérifie ta connexion.",
};

/**
 * Who is signed in on this phone, and the way to sign out: rare, so out of the today page. Also, out
 * of the way, the deletion of the account, and the version of the app with the way to be sure it is
 * the latest.
 */
@Component({
    selector: "app-account-page",
    imports: [RouterLink, DeleteAccountDialog],
    templateUrl: "./account-page.html",
    styleUrl: "./account-page.scss",
})
export class AccountPage {
    protected readonly auth = inject(Auth);
    private readonly store = inject(HabitStore);
    private readonly appUpdates = inject(AppUpdates);

    /** "Version du 22 déc. 2026 · 644d0d7"; in development, no version. */
    protected readonly version = versionLabel();
    protected readonly updateMessage = signal<string | undefined>(undefined);

    protected async checkForUpdate(): Promise<void> {
        this.updateMessage.set(UPDATE_MESSAGES.checking);
        this.updateMessage.set(UPDATE_MESSAGES[await this.appUpdates.updateNow()]);
    }

    /**
     * Signing out forgets the data kept on the phone, including the changes not sent yet:
     * if there are some, the user decides. The app then opens the sign-in page.
     */
    protected async signOut(): Promise<void> {
        const pending = this.store.pendingCount();
        const lost =
            pending === 1
                ? "1 modification pas encore envoyée sera perdue"
                : `${pending} modifications pas encore envoyées seront perdues`;
        if (pending > 0 && !confirm(`${lost}. Se déconnecter quand même\u00a0?`)) {
            return;
        }
        await this.auth.signOut();
    }
}

function versionLabel(): string {
    const version = inject(APP_VERSION);
    if (version === undefined) {
        return "Version de développement";
    }
    return `Version du ${formatFrenchDate(version.builtOn, "d MMM y")} · ${version.commit}`;
}
