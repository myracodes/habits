import { signal } from "@angular/core";
// AuthClient is another name of GoTrueClient ("GoTrue" was the first name of Supabase Auth).
import { GoTrueClient, isAuthApiError, isAuthRetryableFetchError } from "@supabase/auth-js";
import { Auth, SignInResult } from "./auth";

/** The Supabase project whose users may sign in. Public values: every browser receives them. */
export interface SupabaseProject {
    /** e.g. https://abcdefgh.supabase.co */
    readonly url: string;
    /** e.g. sb_publishable_..., never a secret key. */
    readonly publishableKey: string;
}

export interface SupabaseAuthOptions {
    readonly project: SupabaseProject;
    /** Where the session is kept: localStorage in the app. */
    readonly storage: Storage;
    /** Renews the token in the background before it expires. Off in the tests: no timers left. */
    readonly autoRefreshToken: boolean;
    /** How requests are sent: the browser's fetch in the app, a fake in the tests. */
    readonly fetch?: typeof fetch;
}

/** The key of the session in the storage. */
export const SESSION_KEY = "habits.auth";

/**
 * Auth with Supabase Auth, through its official client. The password goes to Supabase only;
 * Supabase answers with a session: a short-lived access token (one hour) for the API,
 * and a refresh token to get new ones without asking for the password again.
 */
export class SupabaseAuth extends Auth {
    private readonly client: GoTrueClient;
    private readonly hasSession = signal(false);

    readonly signedIn = this.hasSession.asReadonly();

    constructor({ project, storage, autoRefreshToken, fetch }: SupabaseAuthOptions) {
        super();
        this.client = new GoTrueClient({
            url: `${project.url}/auth/v1`,
            headers: { apikey: project.publishableKey },
            storage,
            storageKey: SESSION_KEY,
            persistSession: true,
            autoRefreshToken,
            // Only email and password: no sign-in link comes back to the app's address.
            detectSessionInUrl: false,
            fetch,
        });
        // Read at once, without network: offline, the app opens on the data saved on the phone.
        this.hasSession.set(storage.getItem(SESSION_KEY) !== null);
        // Also told when the service refuses the kept session for good, or another tab signs out.
        this.client.onAuthStateChange((event) => {
            if (event === "SIGNED_IN") {
                this.hasSession.set(true);
            } else if (event === "SIGNED_OUT") {
                this.hasSession.set(false);
            }
        });
    }

    async signIn(email: string, password: string): Promise<SignInResult> {
        const { error } = await this.client.signInWithPassword({ email, password });
        if (error === null) {
            this.hasSession.set(true);
            return "signedIn";
        }
        if (isAuthRetryableFetchError(error)) {
            return "unreachable";
        }
        return isAuthApiError(error) && error.code === "invalid_credentials"
            ? "wrongCredentials"
            : "failed";
    }

    async signOut(): Promise<void> {
        // "local": this phone only. The session is forgotten before the service is told, so it works offline.
        await this.client.signOut({ scope: "local" });
        this.hasSession.set(false);
    }

    /**
     * Renews the token first when it expires within the next minute and a half. Offline, the client
     * tries for about 25 seconds, then answers at once for a minute: the outbox waits anyway,
     * and the screen shows the data saved on the phone.
     */
    async accessToken(): Promise<string | undefined> {
        const { data } = await this.client.getSession();
        return data.session?.access_token;
    }
}
