import { LocalStore } from "./local-store";

/**
 * Tests every LocalStore must pass, like the backend's repository contracts:
 * the in-memory store of the tests is proven to behave like IndexedDB.
 */
export function describeLocalStoreContract(name: string, createStore: () => LocalStore): void {
    describe(`${name} (LocalStore contract)`, () => {
        let store: LocalStore;

        beforeEach(() => {
            store = createStore();
        });

        it("gives nothing for a key never saved", async () => {
            expect(await store.get(crypto.randomUUID())).toBeUndefined();
        });

        it("gives back what was saved", async () => {
            const key = crypto.randomUUID();
            await store.set(key, { date: "2026-12-12", habits: [{ name: "Drink water" }] });

            expect(await store.get(key)).toEqual({
                date: "2026-12-12",
                habits: [{ name: "Drink water" }],
            });
        });

        it("replaces the value of a key saved again", async () => {
            const key = crypto.randomUUID();
            await store.set(key, ["first"]);
            await store.set(key, ["second"]);

            expect(await store.get(key)).toEqual(["second"]);
        });

        it("keeps the values of different keys apart", async () => {
            const [first, second] = [crypto.randomUUID(), crypto.randomUUID()];
            await store.set(first, 1);
            await store.set(second, 2);

            expect(await store.get(first)).toBe(1);
            expect(await store.get(second)).toBe(2);
        });

        it("keeps a copy: changing a value after saving it changes nothing", async () => {
            const key = crypto.randomUUID();
            const value = { names: ["Drink water"] };
            await store.set(key, value);
            value.names.push("Sing");

            expect(await store.get(key)).toEqual({ names: ["Drink water"] });
        });

        it("forgets every value once cleared", async () => {
            const [first, second] = [crypto.randomUUID(), crypto.randomUUID()];
            await store.set(first, 1);
            await store.set(second, 2);

            await store.clear();

            expect(await store.get(first)).toBeUndefined();
            expect(await store.get(second)).toBeUndefined();
        });
    });
}
