/**
 * The demo's ids are computed from what they name, not drawn at random: every run sends the same
 * ids, so the API's idempotent writes store each habit, category, pause and check-in once.
 *
 * They are computed within the demo user's own id: an id is the same for every run of one demo
 * account, but another account (a new demo account, say) gets its own. Otherwise its requests would
 * name the old account's data, which the API answers as not found.
 */
import { createHash } from "node:crypto";
import type { Day } from "./days.ts";

/** The ids of one demo user's data. */
export interface DemoIds {
    categoryId(categoryKey: string): string;
    habitId(habitKey: string): string;
    /** The id of the pause that year: each year has its own. */
    pauseId(pauseKey: string, year: string): string;
    /** The id of the habit's check-in on that day: the first, the second... */
    checkInId(habitKey: string, day: Day, rank: number): string;
}

/** @param userId the demo user's id, a UUID: the namespace of the ids. */
export function demoIds(userId: string): DemoIds {
    return {
        categoryId: (categoryKey) => nameBasedUuid(`category/${categoryKey}`, userId),
        habitId: (habitKey) => nameBasedUuid(`habit/${habitKey}`, userId),
        pauseId: (pauseKey, year) => nameBasedUuid(`pause/${pauseKey}/${year}`, userId),
        checkInId: (habitKey, day, rank) =>
            nameBasedUuid(`check-in/${habitKey}/${day}/${rank}`, userId),
    };
}

/** A name-based UUID (version 5, RFC 9562): the same name in the same namespace gives the same id. */
export function nameBasedUuid(name: string, namespace: string): string {
    const namespaceBytes = Buffer.from(namespace.replaceAll("-", ""), "hex");
    const bytes = createHash("sha1").update(namespaceBytes).update(name).digest().subarray(0, 16);
    bytes[6] = (bytes[6]! & 0x0f) | 0x50; // version 5
    bytes[8] = (bytes[8]! & 0x3f) | 0x80; // RFC variant
    const hex = bytes.toString("hex");
    return [
        hex.slice(0, 8),
        hex.slice(8, 12),
        hex.slice(12, 16),
        hex.slice(16, 20),
        hex.slice(20),
    ].join("-");
}
