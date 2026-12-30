/**
 * The network side of the demo scripts: signing in to Supabase Auth, and calling the API.
 */
import type { Api } from "./seed.ts";

// The same public values as the app's: src/app/auth/supabase-project.ts.
const SUPABASE_URL = "https://wrauevlvweylsuiidsut.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ShgLQPl_5Zlc2XaSLVA09w_wFAChnd_";

export interface Session {
    readonly token: string;
    readonly userId: string;
}

/** How long to wait for a server that is waking up: how many tries, and the pause between them. */
export interface WakeUp {
    readonly attempts: number;
    readonly pauseMs: number;
}

/** Signs in to Supabase Auth with the password, as the app does: gives the access token. */
export async function signIn(email: string, password: string): Promise<Session> {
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

/** The API at `apiUrl`, called as the signed-in user. */
export function httpApi(apiUrl: string, token: string, wakeUp: WakeUp): Api {
    const send = async (method: string, path: string, body?: unknown): Promise<Response> => {
        for (let attempt = 1; ; attempt++) {
            const response = await fetch(`${apiUrl}${path}`, {
                method,
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
                body: body === undefined ? undefined : JSON.stringify(body),
            }).catch(() => undefined);
            if (response?.ok) {
                return response;
            }
            const mayRetry =
                response === undefined || response.status >= 500 || response.status === 429;
            if (!mayRetry || attempt === wakeUp.attempts) {
                const answer = response
                    ? `${response.status} ${await response.text()}`
                    : `no answer from ${apiUrl}`;
                throw new Error(`${method} ${path}: ${answer}`);
            }
            await new Promise((resolve) => setTimeout(resolve, wakeUp.pauseMs));
        }
    };
    return {
        get: async <T>(path: string) => (await (await send("GET", path)).json()) as T,
        // The answer is read to the end, so that the connection can carry the next request.
        put: async (path, body) => void (await (await send("PUT", path, body)).arrayBuffer()),
        delete: async (path) => void (await (await send("DELETE", path)).arrayBuffer()),
    };
}
