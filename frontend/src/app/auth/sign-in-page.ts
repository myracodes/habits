import { Component, computed, inject, signal } from "@angular/core";
import { email, form, FormField, FormRoot, required } from "@angular/forms/signals";
import { Router } from "@angular/router";
import { Auth, SignInResult } from "./auth";

interface Credentials {
    email: string;
    password: string;
}

const FAILURE_MESSAGES: Record<Exclude<SignInResult, "signedIn">, string> = {
    wrongCredentials: "Wrong email or password.",
    unreachable: "No connection to the sign-in service. Try again once online.",
    failed: "The sign-in did not work. Try again in a few minutes.",
};

/**
 * The page shown when no one is signed in on this phone. There is no sign-up:
 * accounts are created in the Supabase dashboard.
 */
@Component({
    selector: "app-sign-in-page",
    imports: [FormField, FormRoot],
    templateUrl: "./sign-in-page.html",
    styleUrl: "./sign-in-page.scss",
})
export class SignInPage {
    private readonly auth = inject(Auth);
    private readonly router = inject(Router);

    protected readonly credentials = signal<Credentials>({ email: "", password: "" });
    private readonly failure = signal<SignInResult | undefined>(undefined);

    protected readonly failureMessage = computed(() => {
        const failure = this.failure();
        return failure === undefined || failure === "signedIn"
            ? undefined
            : FAILURE_MESSAGES[failure];
    });

    protected readonly signInForm = form(
        this.credentials,
        (credentials) => {
            required(credentials.email, { message: "Enter your email." });
            email(credentials.email, { message: "Enter a valid email, e.g. me@example.com." });
            required(credentials.password, { message: "Enter your password." });
        },
        // Called by [formRoot] on submit, only when the form is valid.
        { submission: { action: () => this.signIn() } },
    );

    private async signIn(): Promise<void> {
        this.failure.set(undefined);
        const { email, password } = this.credentials();
        const result = await this.auth.signIn(email, password);
        if (result === "signedIn") {
            await this.router.navigateByUrl("/");
        } else {
            this.failure.set(result);
        }
    }
}
