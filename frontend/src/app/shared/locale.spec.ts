import { formatDayRange, formatFrenchDate } from "./locale";

describe("formatDayRange", () => {
    const today = "2026-12-12";

    it.each([
        ["2026-12-07", "2026-12-13", "7 – 13 décembre"],
        ["2026-11-30", "2026-12-06", "30 novembre – 6 décembre"],
        ["2026-12-01", "2026-12-06", "1er – 6 décembre"],
        ["2026-12-12", "2026-12-12", "12 décembre"],
        ["2026-12-28", "2027-01-03", "28 décembre 2026 – 3 janvier 2027"],
        ["2025-07-14", "2025-07-14", "14 juillet 2025"],
        ["2025-12-29", "2026-01-04", "29 décembre 2025 – 4 janvier"],
    ])("writes %s to %s without what is already known", (start, end, label) => {
        expect(formatDayRange({ start, end }, today).replaceAll("\u00a0", " ")).toBe(label);
    });

    it("only lets a line end between the two days", () => {
        expect(formatDayRange({ start: "2026-12-28", end: "2027-01-03" }, today)).toBe(
            "28\u00a0décembre\u00a02026\u00a0– 3\u00a0janvier\u00a02027",
        );
    });
});

describe("formatFrenchDate", () => {
    it("writes the first day of a month as 1er", () => {
        expect(formatFrenchDate("2026-12-01", "EEEE d MMMM")).toBe("mardi 1er décembre");
        expect(formatFrenchDate("2027-01-01", "d MMMM y")).toBe("1er janvier 2027");
        expect(formatFrenchDate("2027-02-01", "d MMM")).toBe("1er févr.");
    });

    it("writes the other days as numbers", () => {
        expect(formatFrenchDate("2026-12-16", "EEEE d MMMM")).toBe("mercredi 16 décembre");
        expect(formatFrenchDate("2026-01-10", "d MMMM")).toBe("10 janvier");
    });

    it("leaves a format without the day of the month as it is", () => {
        expect(formatFrenchDate("2026-12-01", "MMMM y")).toBe("décembre 2026");
    });
});
