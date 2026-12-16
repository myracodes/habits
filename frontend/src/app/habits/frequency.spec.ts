import { dayOfWeek, daysOf, duePeriodBefore, EVERY_DAY, isDueEveryDay, isDueOn } from "./frequency";
import { Frequency } from "./habit";

describe("frequency on the phone", () => {
    const sundays: Frequency = { times: 1, cadence: "DAILY", days: ["SUNDAY"] };
    const tuesdaysAndThursdays: Frequency = {
        times: 1,
        cadence: "DAILY",
        days: ["TUESDAY", "THURSDAY"],
    };

    function day(date: string) {
        return { start: date, end: date };
    }

    it("knows the day of the week of a day", () => {
        expect(dayOfWeek("2026-12-12")).toBe("SATURDAY");
        expect(dayOfWeek("2026-12-13")).toBe("SUNDAY");
        expect(dayOfWeek("2026-12-14")).toBe("MONDAY");
    });

    it("is due every day when the habit has no days, as saved before the days existed", () => {
        const before: Frequency = { times: 1, cadence: "DAILY" };

        expect(daysOf(before)).toEqual(EVERY_DAY);
        expect(isDueEveryDay(before)).toBe(true);
        expect(isDueOn(before, "2026-12-12")).toBe(true);
    });

    it("is due on the chosen days only", () => {
        expect(isDueOn(sundays, "2026-12-13")).toBe(true);
        expect(isDueOn(sundays, "2026-12-12")).toBe(false);
        expect(isDueEveryDay(sundays)).toBe(false);
    });

    it("finds the day before that is due", () => {
        expect(duePeriodBefore(sundays, day("2026-12-13"))).toEqual(day("2026-12-06"));
        // From a day that is not due, too: Saturday's overview.
        expect(duePeriodBefore(sundays, day("2026-12-12"))).toEqual(day("2026-12-06"));
        // Tuesday 8: the Thursday before.
        expect(duePeriodBefore(tuesdaysAndThursdays, day("2026-12-08"))).toEqual(day("2026-12-03"));
    });

    it("finds the period before as usual when every day is due", () => {
        const weekly: Frequency = { times: 2, cadence: "WEEKLY", days: EVERY_DAY };

        expect(duePeriodBefore({ times: 1, cadence: "DAILY" }, day("2026-12-13"))).toEqual(
            day("2026-12-12"),
        );
        expect(duePeriodBefore(weekly, { start: "2026-12-07", end: "2026-12-13" })).toEqual({
            start: "2026-11-30",
            end: "2026-12-06",
        });
    });
});
