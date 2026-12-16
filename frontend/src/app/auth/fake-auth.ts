import { computed, signal } from "@angular/core";
import { Auth, SignInResult } from "./auth";

/**
 * Auth for the tests: one user with a known password, no network.
 * Signed in at first, like the user of most tests; `signOut()` before testing the sign-in.
 */
export class FakeAuth extends Auth {
    static readonly email = "me@example.com";
    static readonly password = "correct horse battery staple";
    static readonly token = "test-access-token";

    private readonly session = signal(true);
    readonly signedIn = this.session.asReadonly();
    readonly email = computed(() => (this.signedIn() ? FakeAuth.email : undefined));

    /** What the next sign-in answers when the email and password are right, e.g. "unreachable". */
    nextSignIn: SignInResult = "signedIn";

    async signIn(email: string, password: string): Promise<SignInResult> {
        if (email !== FakeAuth.email || password !== FakeAuth.password) {
            return "wrongCredentials";
        }
        if (this.nextSignIn === "signedIn") {
            this.session.set(true);
        }
        return this.nextSignIn;
    }

    async signOut(): Promise<void> {
        this.session.set(false);
    }

    async accessToken(): Promise<string | undefined> {
        return this.signedIn() ? FakeAuth.token : undefined;
    }
}
