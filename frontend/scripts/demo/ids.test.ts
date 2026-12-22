import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkInId, habitId, nameBasedUuid } from "./ids.ts";

describe("ids", () => {
    it("are name-based UUIDs, as in RFC 9562", () => {
        const dnsNamespace = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

        assert.equal(
            nameBasedUuid("www.example.com", dnsNamespace),
            "2ed6657d-e927-568b-95e1-2665a8aea6a2",
        );
    });

    it("are the same on every run", () => {
        assert.equal(habitId("meditate"), habitId("meditate"));
        assert.equal(checkInId("water", "2026-12-22", 2), checkInId("water", "2026-12-22", 2));
    });

    it("differ for each habit, day and rank", () => {
        const ids = new Set([
            habitId("water"),
            habitId("meditate"),
            checkInId("water", "2026-12-22", 1),
            checkInId("water", "2026-12-22", 2),
            checkInId("water", "2026-12-23", 1),
            checkInId("meditate", "2026-12-22", 1),
        ]);

        assert.equal(ids.size, 6);
    });
});
