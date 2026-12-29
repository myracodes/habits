import { Component, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Auth } from "../auth/auth";
import { HabitStore } from "../habits/habit-store";
import { PageActions } from "../shared/page-actions";
import { DeleteAccountDialog } from "./delete-account-dialog";

/**
 * Who is signed in on this phone, and the way to sign out: rare, so in the settings. Also, out of
 * the way, the deletion of the account.
 */
@Component({
    selector: "app-account-page",
    imports: [RouterLink, DeleteAccountDialog, PageActions],
    templateUrl: "./account-page.html",
    styleUrl: "./account-page.scss",
})
export class AccountPage {
    protected readonly auth = inject(Auth);
    private readonly store = inject(HabitStore);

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
