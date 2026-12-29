import { HttpErrorResponse } from "@angular/common/http";
import { Component, computed, ElementRef, inject, signal, viewChild } from "@angular/core";
import { form, FormField, FormRoot, validate } from "@angular/forms/signals";
import { Auth } from "../auth/auth";
import { HabitStore } from "../habits/habit-store";

/**
 * Asks before deleting the account, for good: a modal window that says what will be lost, and
 * that only lets the user go on once they have typed the account's e-mail. Nothing can be deleted
 * by a tap made by mistake.
 */
@Component({
    selector: "app-delete-account-dialog",
    imports: [FormField, FormRoot],
    templateUrl: "./delete-account-dialog.html",
    styleUrl: "./delete-account-dialog.scss",
})
export class DeleteAccountDialog {
    protected readonly auth = inject(Auth);
    private readonly store = inject(HabitStore);
    private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>("dialog");

    protected readonly confirmation = signal({ email: "" });
    protected readonly failure = signal<string | undefined>(undefined);

    protected readonly pendingLabel = computed(() => {
        const pending = this.store.pendingCount();
        if (pending === 0) {
            return undefined;
        }
        return pending === 1
            ? "1 modification pas encore envoyée sera perdue aussi."
            : `${pending} modifications pas encore envoyées seront perdues aussi.`;
    });

    protected readonly confirmForm = form(
        this.confirmation,
        (confirmation) => {
            validate(confirmation.email, ({ value }) =>
                sameEmail(value(), this.auth.email())
                    ? undefined
                    : { kind: "otherEmail", message: "Tape l'e-mail de ton compte." },
            );
        },
        // Called by [formRoot] on submit, only when the form is valid.
        { submission: { action: () => this.deleteAccount() } },
    );

    open(): void {
        this.confirmation.set({ email: "" });
        this.failure.set(undefined);
        // Modal: the rest of the page can no longer be used, and the focus goes to "Annuler".
        this.dialog().nativeElement.showModal();
    }

    protected close(): void {
        this.dialog().nativeElement.close();
    }

    /** Escape closes the window, but not while the account is being deleted. */
    protected onCancel(event: Event): void {
        if (this.confirmForm().submitting()) {
            event.preventDefault();
        }
    }

    private async deleteAccount(): Promise<void> {
        this.failure.set(undefined);
        try {
            await this.store.deleteAccount();
        } catch (error) {
            this.failure.set(failureMessage(error));
            return;
        }
        this.close();
        // Forgets everything kept on the phone; the app then opens the sign-in page.
        await this.auth.signOut();
    }
}

/** Typed on a phone: the case and the spaces around do not matter, as for any e-mail. */
function sameEmail(typed: string, account: string | undefined): boolean {
    return account !== undefined && typed.trim().toLowerCase() === account.trim().toLowerCase();
}

function failureMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 409) {
        return "Le compte de démonstration ne peut pas être supprimé.";
    }
    return "Ton compte n'a pas pu être supprimé. Vérifie ta connexion, puis réessaie.";
}
