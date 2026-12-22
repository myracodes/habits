/**
 * The demo's ids are computed from what they name, not drawn at random: every run sends the same
 * ids, so the API's idempotent writes store each habit, category and check-in once.
 */
import { createHash } from "node:crypto";
import type { Day } from "./days.ts";

/** A namespace of our own for name-based UUIDs (version 5, RFC 9562). */
const DEMO_NAMESPACE = "6f1e5b52-3c0a-4d8e-9a57-2b8f3e1c7d40";

export function categoryId(categoryKey: string): string {
    return nameBasedUuid(`category/${categoryKey}`);
}

export function habitId(habitKey: string): string {
    return nameBasedUuid(`habit/${habitKey}`);
}

/** The id of the habit's check-in on that day: the first, the second... */
export function checkInId(habitKey: string, day: Day, rank: number): string {
    return nameBasedUuid(`check-in/${habitKey}/${day}/${rank}`);
}

export function nameBasedUuid(name: string, namespace = DEMO_NAMESPACE): string {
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
