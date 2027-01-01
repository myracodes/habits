import { effect, inject, Injectable, signal, untracked } from "@angular/core";
import { Auth } from "../auth/auth";
import { LocalStore } from "../shared/local-store";
import { History } from "./habit";
import { HabitApi } from "./habit-api";
import { HabitStore, RefreshState } from "./habit-store";
import { withCurrentPeriods } from "./history";
import { Period } from "./period";

/** A server's answer for one range, as kept on the phone. */
interface SavedHistory {
    readonly key: string;
    readonly history: History;
}

const SAVED_KEY = "history";
/** Enough for the weeks, months and year looked at lately, without filling the phone. */
const MAX_SAVED = 12;

/**
 * What the habits did over ranges of days, for the dashboards.
 *
 * What is shown is computed, as for HabitStore: the server's last answer for the range, saved on the
 * phone to be shown at once, even offline, with the current period of each habit taken from
 * HabitStore, changes not sent yet included. Days before the current periods only change in the app
 * with the days a habit is due: the days no longer due are left out at once, those due again wait
 * for the server's next answer.
 *
 * Everything belongs to the signed-in user: when they sign out, it is forgotten.
 */
@Injectable({ providedIn: "root" })
export class HistoryStore {
    private readonly api = inject(HabitApi);
    private readonly auth = inject(Auth);
    private readonly habits = inject(HabitStore);
    private readonly localStore = inject(LocalStore);

    /** The server's last answers, the most recent last. */
    private readonly answers = signal<readonly SavedHistory[]>([]);
    private readonly states = signal<ReadonlyMap<string, RefreshState>>(new Map());
    private readonly savedLoaded = this.loadSaved();
    /** Changes when the user signs out: an answer asked for before belongs to the user who left. */
    private session = 0;

    constructor() {
        effect(() => {
            if (!this.auth.signedIn()) {
                untracked(() => this.forget());
            }
        });
    }

    /** What the habits did during the range. Undefined until the server's answer and the habits are known. */
    historyDuring(range: Period): History | undefined {
        const overview = this.habits.overview();
        const saved = this.answers().find(({ key }) => key === keyOf(range));
        return overview && saved && withCurrentPeriods(saved.history, overview);
    }

    /** loading: a request is on its way. failed: the server could not be reached. */
    stateOf(range: Period): RefreshState {
        return this.states().get(keyOf(range)) ?? "idle";
    }

    /** Asks the server for the range. Meanwhile, its answer saved on the phone is shown, if any. */
    async refresh(range: Period): Promise<void> {
        const key = keyOf(range);
        const session = this.session;
        this.setState(key, "loading");
        await this.savedLoaded;
        try {
            const history = await this.api.history(range);
            if (session === this.session) {
                this.keep(key, history);
                this.setState(key, "done");
            }
        } catch {
            if (session === this.session) {
                this.setState(key, "failed");
            }
        }
    }

    /**
     * Forgets what a deleted habit did in the answers saved on the phone. They would not show it any
     * more, as the phone no longer has the habit, but a deleted habit leaves no trace.
     */
    async forgetHabit(habitId: string): Promise<void> {
        await this.savedLoaded;
        this.answers.update((answers) =>
            answers.map(({ key, history }) => ({
                key,
                history: { ...history, habits: history.habits.filter(({ id }) => id !== habitId) },
            })),
        );
        await this.localStore.set(SAVED_KEY, this.answers());
    }

    private keep(key: string, history: History): void {
        const answers = [...this.answers().filter((saved) => saved.key !== key), { key, history }];
        this.answers.set(answers.slice(-MAX_SAVED));
        void this.localStore.set(SAVED_KEY, this.answers());
    }

    private setState(key: string, state: RefreshState): void {
        this.states.update((states) => new Map(states).set(key, state));
    }

    private async loadSaved(): Promise<void> {
        const saved = await this.localStore.get<readonly SavedHistory[]>(SAVED_KEY);
        // No answer can arrive meanwhile: refresh waits for this first.
        // Signed out meanwhile: the saved answers belonged to the user who left.
        if (saved !== undefined && this.auth.signedIn()) {
            this.answers.set(saved);
        }
    }

    private forget(): void {
        // HabitStore empties the phone; here, the memory.
        this.session++;
        this.answers.set([]);
        this.states.set(new Map());
    }
}

function keyOf({ start, end }: Period): string {
    return `${start}/${end}`;
}
