import { toLocalIsoDate } from "./local-date";

describe("toLocalIsoDate", () => {
    it("formats a date as an ISO day", () => {
        expect(toLocalIsoDate(new Date(2026, 11, 12, 15, 0))).toBe("2026-12-12");
    });

    it("pads the month and the day with a zero", () => {
        expect(toLocalIsoDate(new Date(2026, 0, 5, 12, 0))).toBe("2026-01-05");
    });

    // `new Date(year, month, day, hours)` is a local time, in the time zone of the computer running
    // the tests. These tests catch a UTC day only outside UTC: in Paris, 00:30 is 23:30 the day before.
    it("keeps the local day just after midnight", () => {
        expect(toLocalIsoDate(new Date(2026, 11, 13, 0, 30))).toBe("2026-12-13");
    });

    it("keeps the local day just before midnight", () => {
        expect(toLocalIsoDate(new Date(2026, 11, 12, 23, 30))).toBe("2026-12-12");
    });
});
