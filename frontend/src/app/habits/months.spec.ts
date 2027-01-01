import { Frequency, HabitProgress } from "./habit";
import {
    isForWholeYear,
    isLateOn,
    isShownOn,
    lastDayOfMonths,
    monthsOf,
    WHOLE_YEAR,
} from "./months";
import { dailyHabit, dueOn, inMonths, yearlyHabit } from "./testing";

describe("the months of a yearly habit", () => {
    /** To do once between February and April 2026, done on these days. */
    function dentist(...dates: string[]): HabitProgress {
        return inMonths(yearlyHabit("See the dentist", 1, ...dates), 2, 4);
    }

    it("are the whole year for a habit saved before the months existed", () => {
        const before: Frequency = { times: 1, cadence: "YEARLY" };

        expect(monthsOf(before)).toEqual(WHOLE_YEAR);
        expect(isForWholeYear(before)).toBe(true);
        expect(isForWholeYear(dentist().frequency)).toBe(false);
    });

    it("end on the last day of the last one", () => {
        expect(lastDayOfMonths(dentist().frequency, "2026-02-10")).toBe("2026-04-30");
        expect(lastDayOfMonths({ times: 1, cadence: "YEARLY" }, "2026-02-10")).toBe("2026-12-31");
        const february = inMonths(yearlyHabit("Taxes", 1), 1, 2).frequency;
        expect(lastDayOfMonths(february, "2028-01-10")).toBe("2028-02-29");
    });

    describe("on Today", () => {
        it("hide the habit until the first one", () => {
            expect(isShownOn(dentist(), "2026-01-31")).toBe(false);
            expect(isShownOn(dentist(), "2026-02-01")).toBe(true);
            expect(isShownOn(dentist(), "2026-04-30")).toBe(true);
        });

        it("keep it after the last one while it is not done, until the end of the year", () => {
            expect(isShownOn(dentist(), "2026-05-01")).toBe(true);
            expect(isShownOn(dentist(), "2026-12-31")).toBe(true);
        });

        it("show it on the day it is done, no longer on the next ones", () => {
            const done = dentist("2026-03-20");

            expect(isShownOn(done, "2026-03-20")).toBe(true);
            expect(isShownOn(done, "2026-03-21")).toBe(false);
            expect(isShownOn(done, "2026-12-31")).toBe(false);
        });

        it("still show it on the days before the one it was done on, as they were", () => {
            expect(isShownOn(dentist("2026-03-20"), "2026-03-10")).toBe(true);
        });

        it("show it until its target is reached", () => {
            const twice = inMonths(yearlyHabit("See the dentist", 2, "2026-02-10"), 2, 4);

            expect(isShownOn(twice, "2026-02-11")).toBe(true);
        });

        it("show a check-in made before the first one, e.g. before the months changed", () => {
            const early = dentist("2026-01-15");

            expect(isShownOn(early, "2026-01-15")).toBe(true);
            expect(isShownOn(early, "2026-02-01")).toBe(false);
        });
    });

    it("make the habit late once they are over, until it is done", () => {
        expect(isLateOn(dentist(), "2026-04-30")).toBe(false);
        expect(isLateOn(dentist(), "2026-05-01")).toBe(true);
        expect(isLateOn(dentist("2026-05-01"), "2026-05-01")).toBe(false);
    });

    it("change nothing for the other habits, shown on each day they are due", () => {
        const wholeYear = yearlyHabit("See the dentist", 1, "2026-03-20");
        const sundays = dueOn(dailyHabit("Vitamins", 0, 1), "SUNDAY");

        // Done, a habit for the whole year stays in sight.
        expect(isShownOn(wholeYear, "2026-12-12")).toBe(true);
        expect(isLateOn(yearlyHabit("See the dentist", 1), "2026-12-31")).toBe(false);
        expect(isShownOn(sundays, "2026-12-13")).toBe(true);
        expect(isShownOn(sundays, "2026-12-12")).toBe(false);
    });
});
