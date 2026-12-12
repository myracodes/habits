// The tests run in Node, which has no IndexedDB: fake-indexeddb provides a complete one, in memory.
import "fake-indexeddb/auto";
import { IndexedDbStore } from "./local-store";
import { describeLocalStoreContract } from "./local-store.contract";

describeLocalStoreContract("IndexedDbStore", () => new IndexedDbStore());

describe("IndexedDbStore", () => {
    it("keeps the values for the next visit", async () => {
        const key = crypto.randomUUID();
        await new IndexedDbStore().set(key, ["Drink water"]);

        // A new store opens the same database, like the app opened again.
        expect(await new IndexedDbStore().get(key)).toEqual(["Drink water"]);
    });
});
