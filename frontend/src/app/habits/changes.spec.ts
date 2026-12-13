import { dayOverview } from "./day-overview";
import { applyChange, Change } from "./changes";
import { CheckIn, DayOverview, Habit } from "./habit";
import { progressOf } from "./habit-progress";

describe("applyChange", () => {
    const day = "2026-12-12";
    const water: Habit = {
        id: crypto.randomUUID(),
        name: "Drink water",
        frequency: { times: 3, cadence: "DAILY" },
    };
    const morning: CheckIn = { id: crypto.randomUUID(), habitId: water.id, date: day };

    function overviewWith(...checkIns: CheckIn[]): DayOverview {
        return dayOverview(day, [progressOf(water, day, checkIns)]);
    }

    function progress(overview: DayOverview): number {
        return overview.habits[0].progress.done;
    }

    it("adds a check-in", () => {
        expect(progress(applyChange(overviewWith(), { type: "checkIn", checkIn: morning }))).toBe(
            1,
        );
    });

    it("adds the points of a check-in to the experience at once", () => {
        const overview = applyChange(overviewWith(), { type: "checkIn", checkIn: morning });

        expect(overview.experience.points).toBe(10);
    });

    it("removes an undone check-in", () => {
        expect(
            progress(applyChange(overviewWith(morning), { type: "undoCheckIn", checkIn: morning })),
        ).toBe(0);
    });

    it("adds or updates a saved habit", () => {
        const sing: Habit = {
            id: crypto.randomUUID(),
            name: "Sing",
            frequency: { times: 1, cadence: "WEEKLY" },
        };

        const overview = applyChange(overviewWith(), { type: "saveHabit", habit: sing });

        expect(overview.habits.map(({ name }) => name)).toEqual(["Drink water", "Sing"]);
    });

    it("removes a deleted habit", () => {
        expect(
            applyChange(overviewWith(), { type: "deleteHabit", habitId: water.id }).habits,
        ).toEqual([]);
    });

    // The server may already have a change whose answer was lost: applying it again must not count it twice.
    it.each<Change>([
        { type: "checkIn", checkIn: morning },
        { type: "undoCheckIn", checkIn: morning },
        { type: "saveHabit", habit: { ...water, name: "Water" } },
        { type: "deleteHabit", habitId: water.id },
    ])("gives the same result when $type is applied twice", (change) => {
        const once = applyChange(overviewWith(morning), change);

        expect(applyChange(once, change)).toEqual(once);
    });
});
