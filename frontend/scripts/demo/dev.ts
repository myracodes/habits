/**
 * Fills the local database with the demo's data, for the account typed in: `npm run dev-data`, in
 * frontend/, while the API runs on this computer (`./mvnw spring-boot:run`, in backend/). Its ids
 * are computed within the account's id: one's own account gets its own copy of the demo.
 *
 * It only ever writes to the local API. Development and production share their accounts (one
 * Supabase project): sent to Render, the demo's habits would land in a real account. The email
 * and password are typed in, never kept: neither in the shell's history nor in a file.
 */
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { httpApi, signIn } from "./client.ts";
import { dayInParis } from "./days.ts";
import { seed } from "./seed.ts";

const API_URL = "http://localhost:8080";

/** A year, as the dashboards show. Running again sends the same check-ins, stored once. */
const DAYS = 365;

/** The API runs on this computer: it answers at once, or it is not started. */
const NO_WAKE_UP = { attempts: 1, pauseMs: 0 };

const { email, password } = await askCredentials();
const { token, userId } = await signIn(email, password);
const today = dayInParis(new Date());
const report = await seed(httpApi(API_URL, token, NO_WAKE_UP), userId, today, DAYS);
console.log(
    `${report.checkIns} check-ins sent to ${API_URL}, for the ${DAYS} days up to ${today}.`,
);

/** Asks for the email, then for the password, which is not shown as it is typed. */
async function askCredentials(): Promise<{ email: string; password: string }> {
    let hidden = false;
    // The terminal shows what is typed by writing it to this output: the password is not written.
    const output = new Writable({
        write(chunk, _encoding, done) {
            if (!hidden) {
                process.stdout.write(chunk);
            }
            done();
        },
    });
    const terminal = createInterface({ input: process.stdin, output, terminal: true });
    terminal.on("SIGINT", () => process.exit(130));
    const email = await terminal.question("Email: ");
    process.stdout.write("Password: ");
    hidden = true;
    const password = await terminal.question("");
    terminal.close();
    process.stdout.write("\n");
    return { email: email.trim(), password };
}
