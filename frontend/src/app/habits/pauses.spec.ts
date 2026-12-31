import { byStart, isPausedDuring, pauseOn } from "./pauses";
import { pauseOver, TEST_WEEK } from "./testing";

describe("pauses", () => {
    it("pause a period with a single day in common", () => {
        const { start, end } = TEST_WEEK;

        expect(isPausedDuring([pauseOver("2026-12-01", start)], TEST_WEEK)).toBe(true);
        expect(isPausedDuring([pauseOver(end, "2026-12-20")], TEST_WEEK)).toBe(true);
        expect(isPausedDuring([pauseOver("2026-12-01", "2026-12-06")], TEST_WEEK)).toBe(false);
        expect(isPausedDuring([pauseOver("2026-12-14", "2026-12-20")], TEST_WEEK)).toBe(false);
        expect(isPausedDuring([], TEST_WEEK)).toBe(false);
    });

    it("are found by one of their days, the first and the last included", () => {
        const holiday = pauseOver("2026-12-10", "2026-12-12");

        expect(pauseOn([holiday], "2026-12-09")).toBeUndefined();
        expect(pauseOn([holiday], "2026-12-10")).toBe(holiday);
        expect(pauseOn([holiday], "2026-12-12")).toBe(holiday);
        expect(pauseOn([holiday], "2026-12-13")).toBeUndefined();
    });

    it("give the one that started last on a day they share, whatever their order", () => {
        const holiday = pauseOver("2026-12-07", "2026-12-20");
        const sickDay = pauseOver("2026-12-12", "2026-12-12", "SICKNESS");

        expect(pauseOn([sickDay, holiday], "2026-12-12")).toBe(sickDay);
        expect(pauseOn([holiday, sickDay], "2026-12-12")).toBe(sickDay);
        expect(pauseOn([holiday, sickDay], "2026-12-13")).toBe(holiday);
    });

    it("are sorted by first day, without changing the list given", () => {
        const later = pauseOver("2026-12-12", "2026-12-12");
        const earlier = pauseOver("2026-11-02", "2026-12-20");
        const pauses = [later, earlier];

        expect(byStart(pauses)).toEqual([earlier, later]);
        expect(pauses).toEqual([later, earlier]);
    });
});
