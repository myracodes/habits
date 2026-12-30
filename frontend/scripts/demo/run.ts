/**
 * Fills the demo account of the live demo: `node scripts/demo/run.ts`, run every night and on
 * demand by .github/workflows/demo.yml. For the local database, see dev.ts.
 *
 * Environment: DEMO_EMAIL and DEMO_PASSWORD, the demo user's (secrets, never committed), and
 * DEMO_DAYS, how many days to fill up to today (7 by default).
 */
import { httpApi, signIn } from "./client.ts";
import { dayInParis } from "./days.ts";
import { seed } from "./seed.ts";

// The same public value as the app's: src/app/shared/api-url.ts.
const API_URL = "https://myracodes-habits.onrender.com";

/** Render's free server sleeps: it takes a minute or two to wake up, answering 502 or 503 meanwhile. */
const RENDER_WAKE_UP = { attempts: 24, pauseMs: 10_000 };

const { token, userId } = await signIn(required("DEMO_EMAIL"), required("DEMO_PASSWORD"));
const days = Number(process.env["DEMO_DAYS"] || "7");
if (!Number.isInteger(days) || days < 1) {
    throw new Error(`DEMO_DAYS must be a whole number of days, not ${process.env["DEMO_DAYS"]}`);
}
const today = dayInParis(new Date());
const report = await seed(httpApi(API_URL, token, RENDER_WAKE_UP), userId, today, days);
console.log(`${report.checkIns} check-ins sent, for the ${days} days up to ${today}.`);

function required(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`${name} is missing`);
    }
    return value;
}
