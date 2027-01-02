import { TestBed } from "@angular/core/testing";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { settle } from "../habits/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { Preferences } from "./preferences";

describe("Preferences", () => {
    let localStore: MemoryStore;

    beforeEach(() => {
        localStore = new MemoryStore();
        openApp();
    });

    /** Starts the app, again the second time: the memory is new, the phone's storage is the same. */
    function openApp(): void {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
            providers: [
                { provide: LocalStore, useValue: localStore },
                { provide: Auth, useClass: FakeAuth },
            ],
        });
    }

    it("shows the badges until told otherwise", async () => {
        const preferences = TestBed.inject(Preferences);
        await settle();

        expect(preferences.badgesShown()).toBe(true);
    });

    it("says nothing until the phone's storage has answered", () => {
        expect(TestBed.inject(Preferences).badgesShown()).toBeUndefined();
    });

    it("keeps the choice for the next visits", async () => {
        TestBed.inject(Preferences).showBadges(false);
        expect(TestBed.inject(Preferences).badgesShown()).toBe(false);
        await settle();

        openApp();
        const preferences = TestBed.inject(Preferences);
        await settle();

        expect(preferences.badgesShown()).toBe(false);
    });

    it("keeps a choice made before the phone's storage has answered", async () => {
        await localStore.set("preferences", { badgesShown: true });
        const preferences = TestBed.inject(Preferences);

        preferences.showBadges(false);
        await settle();

        expect(preferences.badgesShown()).toBe(false);
    });

    it("forgets the choice when the user signs out", async () => {
        const preferences = TestBed.inject(Preferences);
        preferences.showBadges(false);

        await TestBed.inject(Auth).signOut();
        TestBed.tick();

        expect(preferences.badgesShown()).toBe(true);
    });
});
