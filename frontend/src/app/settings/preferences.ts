import { computed, effect, inject, Injectable, signal, untracked } from "@angular/core";
import { Auth } from "../auth/auth";
import { LocalStore } from "../shared/local-store";

/** What can be chosen, as saved on the phone. */
interface Choices {
    readonly badgesShown: boolean;
}

const SAVED_KEY = "preferences";
const DEFAULTS: Choices = { badgesShown: true };

/**
 * How the user likes the app to look. Kept on this phone only: it is about the screen, the server has
 * no use for it. Forgotten when they sign out, as everything else.
 */
@Injectable({ providedIn: "root" })
export class Preferences {
    private readonly auth = inject(Auth);
    private readonly localStore = inject(LocalStore);

    private readonly choices = signal<Choices | undefined>(undefined);

    /**
     * Whether the header leads to the level and the badges. Undefined until the phone's storage has
     * answered: what may be hidden must not show for a moment when the app opens.
     */
    readonly badgesShown = computed(() => this.choices()?.badgesShown);

    constructor() {
        void this.load();
        effect(() => {
            if (!this.auth.signedIn()) {
                // HabitStore empties the phone; here, the memory.
                untracked(() => this.choices.set(DEFAULTS));
            }
        });
    }

    showBadges(badgesShown: boolean): void {
        const choices: Choices = { badgesShown };
        this.choices.set(choices);
        void this.localStore.set(SAVED_KEY, choices);
    }

    private async load(): Promise<void> {
        const saved = await this.localStore.get<Partial<Choices>>(SAVED_KEY);
        // Chosen meanwhile, or signed out: what was saved no longer counts.
        if (this.choices() === undefined) {
            this.choices.set({ ...DEFAULTS, ...saved });
        }
    }
}
