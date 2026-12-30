/**
 * Fills the demo account: `node scripts/demo/run.ts`, run every night and on demand by
 * .github/workflows/demo.yml.
 *
 * Environment: DEMO_EMAIL and DEMO_PASSWORD, the demo user's (secrets, never committed),
 * DEMO_DAYS, how many days to fill up to today (7 by default), and DEMO_API_URL, the API to fill
 * (the one on Render by default).
 *
 * The same data serve for development: with DEMO_API_URL=http://localhost:8080, the script fills
 * the local database, through the API started by `./mvnw spring-boot:run`. Signed in to the app
 * with the demo account, `ng serve` then shows what the live demo shows.
 */
import { dayInParis } from "./days.ts";
import { type Api, seed } from "./seed.ts";

// The same public values as the app's: src/app/shared/api-url.ts and src/app/auth/supabase-project.ts.
const API_URL = process.env["DEMO_API_URL"] || "https://myracodes-habits.onrender.com";
const SUPABASE_URL = "https://wrauevlvweylsuiidsut.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ShgLQPl_5Zlc2XaSLVA09w_wFAChnd_";

/** Render's free server sleeps: it takes a minute or two to wake up, answering 502 or 503 meanwhile. */
const WAKE_UP_ATTEMPTS = 24;
const WAKE_UP_PAUSE_MS = 10_000;

const { token, userId } = await signIn(required("DEMO_EMAIL"), required("DEMO_PASSWORD"));
const days = Number(process.env["DEMO_DAYS"] || "7");
if (!Number.isInteger(days) || days < 1) {
    throw new Error(`DEMO_DAYS must be a whole number of days, not ${process.env["DEMO_DAYS"]}`);
}
const today = dayInParis(new Date());
const report = await seed(httpApi(token), userId, today, days);
console.log(
    `${report.checkIns} check-ins sent to ${API_URL}, for the ${days} days up to ${today}.`,
);

function required(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`${name} is missing`);
    }
    return value;
}

/** Signs in to Supabase Auth with the password, as the app does: gives the access token. */
async function signIn(email: string, password: string): Promise<{ token: string; userId: string }> {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
    });
    if (!response.ok) {
        throw new Error(`Supabase refused to sign in: ${response.status}`);
    }
    const session = (await response.json()) as { access_token: string; user: { id: string } };
    return { token: session.access_token, userId: session.user.id };
}

function httpApi(token: string): Api {
    const send = async (method: string, path: string, body?: unknown): Promise<Response> => {
        for (let attempt = 1; ; attempt++) {
            const response = await fetch(`${API_URL}${path}`, {
                method,
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
                body: body === undefined ? undefined : JSON.stringify(body),
            }).catch(() => undefined);
            if (response?.ok) {
                return response;
            }
            const mayRetry =
                response === undefined || response.status >= 500 || response.status === 429;
            if (!mayRetry || attempt === WAKE_UP_ATTEMPTS) {
                const answer = response
                    ? `${response.status} ${await response.text()}`
                    : "no answer";
                throw new Error(`${method} ${path}: ${answer}`);
            }
            await new Promise((resolve) => setTimeout(resolve, WAKE_UP_PAUSE_MS));
        }
    };
    return {
        get: async <T>(path: string) => (await (await send("GET", path)).json()) as T,
        // The answer is read to the end, so that the connection can carry the next request.
        put: async (path, body) => void (await (await send("PUT", path, body)).arrayBuffer()),
        delete: async (path) => void (await (await send("DELETE", path)).arrayBuffer()),
    };
}
