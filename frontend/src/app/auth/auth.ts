import { Signal } from "@angular/core";

/**
 * How a sign-in ended. unreachable: no network, or the sign-in service is down.
 * failed: refused for another reason than the password, e.g. too many tries.
 */
export type SignInResult = "signedIn" | "wrongCredentials" | "unreachable" | "failed";

/**
 * Who uses the app. A port, like LocalStore: the app uses SupabaseAuth (wired in app.config.ts),
 * the tests use FakeAuth.
 *
 * Signed in means "a session is kept on this phone", even when its token has expired: offline,
 * the app keeps working with the data saved on the phone, and the token is renewed once online.
 */
export abstract class Auth {
    abstract readonly signedIn: Signal<boolean>;

    /** The e-mail of the signed-in user, kept with the session: known offline too. */
    abstract readonly email: Signal<string | undefined>;

    /** Checks the email and password with the sign-in service, then keeps the session on the phone. */
    abstract signIn(email: string, password: string): Promise<SignInResult>;

    /** Forgets the session on this phone, even offline. */
    abstract signOut(): Promise<void>;

    /** A valid token for the API, renewed if needed. Undefined when there is none, e.g. offline. */
    abstract accessToken(): Promise<string | undefined>;
}
