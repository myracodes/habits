import { settle } from "../habits/testing";
import { SESSION_KEY, SupabaseAuth } from "./supabase-auth";

/**
 * The adapter with Supabase's real client, against a fake network: `fetch` answers like Supabase Auth.
 * The session is kept in the test browser's localStorage, emptied before each test.
 */
describe("SupabaseAuth", () => {
    const project = {
        url: "https://test-project.supabase.co",
        publishableKey: "sb_publishable_test",
    };
    const tokenUrl = `${project.url}/auth/v1/token`;
    const email = "me@example.com";

    let network: ReturnType<typeof vi.fn<typeof fetch>>;

    beforeEach(() => {
        localStorage.clear();
        network = vi.fn<typeof fetch>();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    function createAuth(): SupabaseAuth {
        return new SupabaseAuth({
            project,
            storage: localStorage,
            autoRefreshToken: false,
            fetch: network,
        });
    }

    /** What Supabase answers when it gives a session: tokens valid for `secondsLeft`. */
    function session(accessToken: string, secondsLeft = 3600) {
        return {
            access_token: accessToken,
            token_type: "bearer",
            expires_in: secondsLeft,
            expires_at: Math.floor(Date.now() / 1000) + secondsLeft,
            refresh_token: "refresh-token",
            user: { id: "8f14e45f-ceea-4e7a-9a2b-1d2c3e4f5a6b", aud: "authenticated", email },
        };
    }

    function keepSessionOnThePhone(accessToken: string, secondsLeft: number): void {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session(accessToken, secondsLeft)));
    }

    function answer(status: number, body: unknown): Response {
        return new Response(JSON.stringify(body), {
            status,
            headers: { "Content-Type": "application/json" },
        });
    }

    function noNetwork(): void {
        network.mockRejectedValue(new TypeError("Failed to fetch"));
    }

    describe("when the app opens", () => {
        it("is signed out when no session is kept on the phone", () => {
            const auth = createAuth();

            expect(auth.signedIn()).toBe(false);
            expect(auth.email()).toBeUndefined();
        });

        it("is signed in at once, with the user's e-mail, from the session kept on the phone, even expired and offline", async () => {
            // The client tries to renew the token for about 25 seconds: the fake clock skips them.
            vi.useFakeTimers();
            keepSessionOnThePhone("expired-token", -60);
            noNetwork();

            const auth = createAuth();
            expect(auth.signedIn()).toBe(true);
            expect(auth.email()).toBe(email);

            const token = auth.accessToken();
            await vi.advanceTimersByTimeAsync(30_000);
            expect(await token).toBeUndefined();
            expect(auth.signedIn()).toBe(true);
            expect(auth.email()).toBe(email);
            expect(localStorage.getItem(SESSION_KEY)).not.toBeNull();
        });

        it("renews an expired token once online", async () => {
            keepSessionOnThePhone("expired-token", -60);
            network.mockImplementation(async () => answer(200, session("renewed-token")));

            const auth = createAuth();

            expect(await auth.accessToken()).toBe("renewed-token");
            const [url] = network.mock.calls[0];
            expect(url).toBe(`${tokenUrl}?grant_type=refresh_token`);
        });

        it("is signed out when the service refuses the kept session for good", async () => {
            keepSessionOnThePhone("expired-token", -60);
            network.mockImplementation(async () =>
                answer(400, {
                    error_code: "refresh_token_not_found",
                    msg: "Invalid Refresh Token",
                }),
            );

            const auth = createAuth();
            await settle();

            expect(auth.signedIn()).toBe(false);
            expect(auth.email()).toBeUndefined();
            expect(localStorage.getItem(SESSION_KEY)).toBeNull();
        });
    });

    describe("signing in", () => {
        it("sends the email and password to Supabase, and keeps the session", async () => {
            network.mockImplementation(async () => answer(200, session("access-token")));
            const auth = createAuth();

            expect(await auth.signIn(email, "secret")).toBe("signedIn");

            expect(auth.signedIn()).toBe(true);
            expect(auth.email()).toBe(email);
            expect(await auth.accessToken()).toBe("access-token");
            expect(localStorage.getItem(SESSION_KEY)).not.toBeNull();
            const [url, request] = network.mock.calls.at(-1)!;
            expect(url).toBe(`${tokenUrl}?grant_type=password`);
            expect(new Headers(request?.headers).get("apikey")).toBe(project.publishableKey);
            expect(JSON.parse(String(request?.body))).toMatchObject({ email, password: "secret" });
        });

        it("tells a wrong email or password", async () => {
            network.mockImplementation(async () =>
                answer(400, {
                    error_code: "invalid_credentials",
                    msg: "Invalid login credentials",
                }),
            );
            const auth = createAuth();

            expect(await auth.signIn(email, "wrong")).toBe("wrongCredentials");
            expect(auth.signedIn()).toBe(false);
        });

        it("tells when the service cannot be reached", async () => {
            noNetwork();

            expect(await createAuth().signIn(email, "secret")).toBe("unreachable");
        });

        it("tells when the service is down", async () => {
            network.mockImplementation(async () => answer(503, { msg: "Service Unavailable" }));

            expect(await createAuth().signIn(email, "secret")).toBe("unreachable");
        });

        it("tells another refusal, e.g. too many tries", async () => {
            network.mockImplementation(async () =>
                answer(429, { error_code: "over_request_rate_limit", msg: "Too many requests" }),
            );

            expect(await createAuth().signIn(email, "secret")).toBe("failed");
        });
    });

    describe("signing out", () => {
        it("forgets the session on this phone, even offline", async () => {
            network.mockImplementation(async () => answer(200, session("access-token")));
            const auth = createAuth();
            await auth.signIn(email, "secret");
            noNetwork();

            await auth.signOut();

            expect(auth.signedIn()).toBe(false);
            expect(auth.email()).toBeUndefined();
            expect(localStorage.getItem(SESSION_KEY)).toBeNull();
            expect(await auth.accessToken()).toBeUndefined();
        });
    });
});
