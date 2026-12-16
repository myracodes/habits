import { formatFrenchDate } from "./locale";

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
