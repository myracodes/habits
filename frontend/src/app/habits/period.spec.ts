import { Cadence } from "./habit";
import {
    dayAfter,
    daysSince,
    contains,
    daysIn,
    daysLeftIn,
    overlaps,
    periodAfter,
    periodBefore,
    periodContaining,
    periodsOverlapping,
    wholeYear,
    yearOf,
} from "./period";

describe("periodContaining", () => {
    // The same cases as the backend's CadenceTest.
    it.each([
        ["a day is its own period", "DAILY", "2026-12-12", "2026-12-12", "2026-12-12"],
        [
            "a Saturday belongs to the week from Monday to Sunday",
            "WEEKLY",
            "2026-12-12",
            "2026-12-07",
            "2026-12-13",
        ],
        ["a Monday starts its week", "WEEKLY", "2026-12-07", "2026-12-07", "2026-12-13"],
        ["a Sunday ends its week", "WEEKLY", "2026-12-13", "2026-12-07", "2026-12-13"],
        ["a week can span two years", "WEEKLY", "2026-12-31", "2026-12-28", "2027-01-03"],
        [
            "a month runs from its first to its last day",
            "MONTHLY",
            "2026-12-12",
            "2026-12-01",
            "2026-12-31",
        ],
        ["February has 28 days in 2026", "MONTHLY", "2026-02-10", "2026-02-01", "2026-02-28"],
        [
            "February has 29 days in a leap year",
            "MONTHLY",
            "2028-02-10",
            "2028-02-01",
            "2028-02-29",
        ],
        [
            "a year runs from January to December",
            "YEARLY",
            "2026-12-12",
            "2026-01-01",
            "2026-12-31",
        ],
        [
            "the first of January starts its year",
            "YEARLY",
            "2027-01-01",
            "2027-01-01",
            "2027-12-31",
        ],
        ["summer time does not shift the week", "WEEKLY", "2026-03-29", "2026-03-23", "2026-03-29"],
    ] as const)("%s", (_, cadence: Cadence, day, start, end) => {
        expect(periodContaining(cadence, day)).toEqual({ start, end });
    });
});

describe("periodBefore", () => {
    // The same cases as the backend's CadenceTest.
    it.each([
        ["the day before a day", "DAILY", "2026-12-12", "2026-12-12", "2026-12-11", "2026-12-11"],
        [
            "the week before a week",
            "WEEKLY",
            "2026-12-07",
            "2026-12-13",
            "2026-11-30",
            "2026-12-06",
        ],
        [
            "the month before, with its own length",
            "MONTHLY",
            "2026-03-01",
            "2026-03-31",
            "2026-02-01",
            "2026-02-28",
        ],
        [
            "the period before can be in another year",
            "MONTHLY",
            "2027-01-01",
            "2027-01-31",
            "2026-12-01",
            "2026-12-31",
        ],
        [
            "the year before a year",
            "YEARLY",
            "2026-01-01",
            "2026-12-31",
            "2025-01-01",
            "2025-12-31",
        ],
    ] as const)("%s", (_, cadence: Cadence, start, end, expectedStart, expectedEnd) => {
        expect(periodBefore(cadence, { start, end })).toEqual({
            start: expectedStart,
            end: expectedEnd,
        });
    });
});

describe("contains", () => {
    const week = { start: "2026-12-07", end: "2026-12-13" };

    it("includes both ends of the period", () => {
        expect(contains(week, "2026-12-07")).toBe(true);
        expect(contains(week, "2026-12-13")).toBe(true);
    });

    it("excludes the days around it", () => {
        expect(contains(week, "2026-12-06")).toBe(false);
        expect(contains(week, "2026-12-14")).toBe(false);
    });
});

describe("periodAfter", () => {
    // The same cases as the backend's CadenceTest.
    it.each([
        ["the day after a day", "DAILY", "2026-12-12", "2026-12-12", "2026-12-13", "2026-12-13"],
        ["the week after a week", "WEEKLY", "2026-12-07", "2026-12-13", "2026-12-14", "2026-12-20"],
        [
            "the month after, with its own length",
            "MONTHLY",
            "2026-01-01",
            "2026-01-31",
            "2026-02-01",
            "2026-02-28",
        ],
        [
            "the period after can be in another year",
            "MONTHLY",
            "2026-12-01",
            "2026-12-31",
            "2027-01-01",
            "2027-01-31",
        ],
        ["the year after a year", "YEARLY", "2026-01-01", "2026-12-31", "2027-01-01", "2027-12-31"],
    ] as const)("%s", (_, cadence: Cadence, start, end, expectedStart, expectedEnd) => {
        expect(periodAfter(cadence, { start, end })).toEqual({
            start: expectedStart,
            end: expectedEnd,
        });
    });
});

describe("periodsOverlapping", () => {
    const starts = (cadence: Cadence, start: string, end: string) =>
        periodsOverlapping(cadence, { start, end }).map((period) => period.start);

    it("gives every week with a day in the month, the first and last ones whole", () => {
        expect(periodsOverlapping("WEEKLY", { start: "2026-12-01", end: "2026-12-31" })).toEqual([
            { start: "2026-11-30", end: "2026-12-06" },
            { start: "2026-12-07", end: "2026-12-13" },
            { start: "2026-12-14", end: "2026-12-20" },
            { start: "2026-12-21", end: "2026-12-27" },
            { start: "2026-12-28", end: "2027-01-03" },
        ]);
    });

    it("gives each day of a range for a daily cadence", () => {
        expect(starts("DAILY", "2026-12-30", "2027-01-02")).toEqual([
            "2026-12-30",
            "2026-12-31",
            "2027-01-01",
            "2027-01-02",
        ]);
    });

    it("gives the month of a range within a month", () => {
        expect(periodsOverlapping("MONTHLY", { start: "2026-12-07", end: "2026-12-13" })).toEqual([
            { start: "2026-12-01", end: "2026-12-31" },
        ]);
    });

    it("includes a period that starts on the range's last day", () => {
        expect(starts("WEEKLY", "2026-12-01", "2026-12-07")).toEqual(["2026-11-30", "2026-12-07"]);
    });
});

describe("overlaps", () => {
    const week = { start: "2026-12-07", end: "2026-12-13" };

    it("is true when the periods share a day", () => {
        expect(overlaps(week, { start: "2026-12-13", end: "2026-12-19" })).toBe(true);
        expect(overlaps(week, { start: "2026-12-01", end: "2026-12-31" })).toBe(true);
        expect(overlaps(week, { start: "2026-12-12", end: "2026-12-12" })).toBe(true);
    });

    it("is false when one ends before the other starts", () => {
        expect(overlaps(week, { start: "2026-12-14", end: "2026-12-20" })).toBe(false);
        expect(overlaps(week, { start: "2026-11-30", end: "2026-12-06" })).toBe(false);
    });
});

describe("daysLeftIn", () => {
    const week = { start: "2026-12-14", end: "2026-12-20" };

    it("counts the days left in the period, the day included", () => {
        expect(daysLeftIn(week, "2026-12-14")).toBe(7);
        expect(daysLeftIn(week, "2026-12-16")).toBe(5);
        expect(daysLeftIn({ start: "2026-12-01", end: "2026-12-31" }, "2026-12-16")).toBe(16);
    });

    it("counts one on the last day", () => {
        expect(daysLeftIn(week, "2026-12-20")).toBe(1);
    });
});

describe("daysIn", () => {
    it("gives every day of the period, in order", () => {
        expect(daysIn({ start: "2026-12-07", end: "2026-12-13" })).toEqual([
            "2026-12-07",
            "2026-12-08",
            "2026-12-09",
            "2026-12-10",
            "2026-12-11",
            "2026-12-12",
            "2026-12-13",
        ]);
    });

    it("goes on into the next month and year", () => {
        expect(daysIn({ start: "2026-12-30", end: "2027-01-02" })).toEqual([
            "2026-12-30",
            "2026-12-31",
            "2027-01-01",
            "2027-01-02",
        ]);
    });

    it("keeps every day when the clocks change", () => {
        // Summer time starts on 29 March 2026 in Europe: that day has 23 hours.
        expect(daysIn({ start: "2026-03-28", end: "2026-03-30" })).toEqual([
            "2026-03-28",
            "2026-03-29",
            "2026-03-30",
        ]);
    });

    it("gives the day of a one-day period", () => {
        expect(daysIn({ start: "2026-12-12", end: "2026-12-12" })).toEqual(["2026-12-12"]);
    });
});

describe("dayAfter", () => {
    it("gives the days after and before, across months and years", () => {
        expect(dayAfter("2026-12-12", 1)).toBe("2026-12-13");
        expect(dayAfter("2026-12-31", 1)).toBe("2027-01-01");
        expect(dayAfter("2026-03-01", -1)).toBe("2026-02-28");
    });

    it("keeps whole days when the clocks change", () => {
        expect(dayAfter("2026-03-28", 2)).toBe("2026-03-30");
        expect(dayAfter("2026-10-26", -2)).toBe("2026-10-24");
    });
});

describe("daysSince", () => {
    it("counts the days from one day to another, negative backwards", () => {
        expect(daysSince("2026-12-12", "2026-12-12")).toBe(0);
        expect(daysSince("2026-12-12", "2026-12-11")).toBe(-1);
        expect(daysSince("2026-12-30", "2027-01-02")).toBe(3);
    });
});

describe("yearOf", () => {
    it("gives the year of a day", () => {
        expect(yearOf("2026-12-12")).toBe(2026);
        expect(yearOf("2027-01-01")).toBe(2027);
    });
});

describe("wholeYear", () => {
    it("goes from 1 January to 31 December", () => {
        expect(wholeYear(2026)).toEqual({ start: "2026-01-01", end: "2026-12-31" });
    });

    it("has 366 days in a leap year, which the server accepts", () => {
        expect(daysIn(wholeYear(2028))).toHaveLength(366);
        expect(daysIn(wholeYear(2026))).toHaveLength(365);
    });
});
