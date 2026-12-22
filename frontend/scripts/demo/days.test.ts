import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addDays, dayInParis, daysFrom, isoWeekday } from "./days.ts";

describe("days", () => {
    it("adds days across months and years", () => {
        assert.equal(addDays("2026-12-31", 1), "2027-01-01");
        assert.equal(addDays("2026-03-01", -1), "2026-02-28");
    });

    it("adds whole days across a change of time", () => {
        assert.equal(addDays("2026-03-28", 2), "2026-03-30");
        assert.equal(addDays("2026-10-24", 2), "2026-10-26");
    });

    it("names the day of the week", () => {
        assert.equal(isoWeekday("2026-12-22"), "TUESDAY");
        assert.equal(isoWeekday("2026-12-27"), "SUNDAY");
    });

    it("lists the days of a range, both ends included", () => {
        assert.deepEqual(daysFrom("2026-12-30", "2027-01-01"), [
            "2026-12-30",
            "2026-12-31",
            "2027-01-01",
        ]);
        assert.deepEqual(daysFrom("2026-12-30", "2026-12-29"), []);
    });

    it("gives the day in Paris, not in UTC", () => {
        assert.equal(dayInParis(new Date("2026-12-21T23:30:00Z")), "2026-12-22");
        assert.equal(dayInParis(new Date("2026-07-01T22:30:00Z")), "2026-07-02");
        assert.equal(dayInParis(new Date("2026-07-01T21:30:00Z")), "2026-07-01");
    });
});
