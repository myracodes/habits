import { HabitHistory, Pause } from "./habit";
import {
    dueOn,
    habitHistory,
    pauseOver,
    periodSummary,
    TEST_DAY,
    TEST_WEEK,
    TEST_YEAR,
    weekHistory,
    yearlyHabit,
} from "./testing";
import { weekRows } from "./week";

describe("weekRows", () => {
    const today = TEST_DAY; // Saturday

    function daily(times: number) {
        return {
            id: crypto.randomUUID(),
            name: "Drink water",
            frequency: { times, cadence: "DAILY" },
        } as const;
    }

    function rowOf(habit: HabitHistory, ...pauses: Pause[]) {
        return weekRows(weekHistory(habit), TEST_WEEK, today, pauses)[0];
    }

    it("marks each day of a daily habit: not followed yet, followed, to come", () => {
        // Followed since Wednesday, the period of its first check-in.
        const water = habitHistory(daily(3), { "2026-12-09": 3, "2026-12-10": 1, [TEST_DAY]: 2 }, [
            periodSummary("2026-12-09", "2026-12-09", 3, 3),
            periodSummary("2026-12-10", "2026-12-10", 1, 3),
            periodSummary("2026-12-11", "2026-12-11", 0, 3),
            periodSummary(TEST_DAY, TEST_DAY, 2, 3),
            periodSummary("2026-12-13", "2026-12-13", 0, 3),
        ]);

        expect(rowOf(water).days.map(({ state, done }) => [state, done])).toEqual([
            ["untracked", 0],
            ["untracked", 0],
            ["followed", 3],
            ["followed", 1],
            ["followed", 0],
            ["followed", 2],
            ["future", 0],
        ]);
        expect(rowOf(water).days.map(({ target }) => target)).toEqual([3, 3, 3, 3, 3, 3, 3]);
    });

    it("marks the days a daily habit is not due as off, and counts only the others", () => {
        // Due on Mondays, Wednesdays and Sundays; followed since Monday.
        const yoga = habitHistory(
            dueOn(daily(1), "MONDAY", "WEDNESDAY", "SUNDAY"),
            { "2026-12-07": 1 },
            [
                periodSummary("2026-12-07", "2026-12-07", 1, 1),
                periodSummary("2026-12-09", "2026-12-09", 0, 1),
                periodSummary("2026-12-13", "2026-12-13", 0, 1),
            ],
        );

        expect(rowOf(yoga).days.map(({ state }) => state)).toEqual([
            "followed",
            "off",
            "followed",
            "off",
            "off",
            "off",
            "future",
        ]);
        expect(rowOf(yoga).summary).toEqual({ done: 1, target: 2, completed: false });
    });

    it("counts the completed days among the days followed so far", () => {
        const water = habitHistory(daily(1), { "2026-12-10": 1, "2026-12-11": 1 }, [
            periodSummary("2026-12-10", "2026-12-10", 1, 1),
            periodSummary("2026-12-11", "2026-12-11", 1, 1),
            periodSummary(TEST_DAY, TEST_DAY, 0, 1),
            periodSummary("2026-12-13", "2026-12-13", 0, 1),
        ]);

        expect(rowOf(water).summary).toEqual({ done: 2, target: 3, completed: false });
    });

    it("is completed when every day followed is", () => {
        const water = habitHistory(daily(1), { [TEST_DAY]: 1 }, [
            periodSummary(TEST_DAY, TEST_DAY, 1, 1),
            periodSummary("2026-12-13", "2026-12-13", 0, 1),
        ]);

        expect(rowOf(water).summary).toEqual({ done: 1, target: 1, completed: true });
    });

    it("has no summary before the habit is followed", () => {
        const row = rowOf(habitHistory(daily(1), {}, []));

        expect(row.summary).toBeUndefined();
        expect(row.days.map(({ state }) => state)).toEqual([
            ...Array(6).fill("untracked"),
            "future",
        ]);
    });

    it("leaves the days missed during a pause out of the count, not those completed", () => {
        const water = habitHistory(daily(1), { "2026-12-09": 1, "2026-12-11": 1 }, [
            periodSummary("2026-12-09", "2026-12-09", 1, 1),
            periodSummary("2026-12-10", "2026-12-10", 0, 1),
            periodSummary("2026-12-11", "2026-12-11", 1, 1),
            periodSummary(TEST_DAY, TEST_DAY, 0, 1),
            periodSummary("2026-12-13", "2026-12-13", 0, 1),
        ]);

        const row = rowOf(water, pauseOver("2026-12-08", "2026-12-11"));

        // Not followed yet on Tuesday: there was nothing to miss.
        expect(row.days.map(({ pause }) => pause)).toEqual([
            undefined,
            undefined,
            "HOLIDAY",
            "HOLIDAY",
            "HOLIDAY",
            undefined,
            undefined,
        ]);
        expect(row.summary).toEqual({ done: 2, target: 3, completed: false });
        expect(rowOf(water, pauseOver("2026-12-07", "2026-12-20")).summary).toEqual({
            done: 2,
            target: 2,
            completed: true,
        });
    });

    it("has no summary when every day was missed during a pause", () => {
        const water = habitHistory(daily(1), {}, [
            periodSummary("2026-12-11", "2026-12-11", 0, 1),
            periodSummary(TEST_DAY, TEST_DAY, 0, 1),
        ]);

        expect(rowOf(water, pauseOver("2026-12-11", TEST_DAY)).summary).toBeUndefined();
    });

    it("has no pause on the days a habit is not due", () => {
        const yoga = habitHistory(dueOn(daily(1), "MONDAY", "SUNDAY"), {}, [
            periodSummary("2026-12-07", "2026-12-07", 0, 1),
        ]);

        const { days } = rowOf(yoga, pauseOver("2026-12-07", "2026-12-20", "SICKNESS"));

        expect(days.map(({ pause }) => pause)).toEqual([
            "SICKNESS",
            ...Array(5).fill(undefined),
            "SICKNESS",
        ]);
    });

    it("gives a weekly habit's check-ins day by day, and its week", () => {
        const singing = habitHistory(
            { id: crypto.randomUUID(), name: "Sing", frequency: { times: 2, cadence: "WEEKLY" } },
            { "2026-12-08": 1, [TEST_DAY]: 2 },
            [periodSummary(TEST_WEEK.start, TEST_WEEK.end, 3, 2)],
        );

        const row = rowOf(singing);

        expect(row.days.map(({ state, done, target }) => [state, done, target])).toEqual([
            ["followed", 0, 1],
            ["followed", 1, 1],
            ["followed", 0, 1],
            ["followed", 0, 1],
            ["followed", 0, 1],
            ["followed", 2, 1],
            ["future", 0, 1],
        ]);
        expect(row.summary).toEqual({ done: 3, target: 2, completed: true });
    });

    it("has no summary for a monthly habit, whose month goes beyond the week", () => {
        const haircut = habitHistory(
            {
                id: crypto.randomUUID(),
                name: "Haircut",
                frequency: { times: 1, cadence: "MONTHLY" },
            },
            { "2026-12-08": 1 },
            [periodSummary("2026-12-01", "2026-12-31", 1, 1)],
        );

        expect(rowOf(haircut).summary).toBeUndefined();
        expect(rowOf(haircut).days[1]).toEqual({
            date: "2026-12-08",
            state: "followed",
            done: 1,
            target: 1,
        });
    });

    it("has no summary for a yearly habit either, only its days", () => {
        const dentist = habitHistory(yearlyHabit("See the dentist", 1), { "2026-12-08": 1 }, [
            periodSummary(TEST_YEAR.start, TEST_YEAR.end, 1, 1),
        ]);

        expect(rowOf(dentist).summary).toBeUndefined();
        expect(rowOf(dentist).days.map(({ state, done }) => [state, done])).toEqual([
            ["followed", 0],
            ["followed", 1],
            ["followed", 0],
            ["followed", 0],
            ["followed", 0],
            ["followed", 0],
            ["future", 0],
        ]);
    });

    it("keeps the habits in the order of the history", () => {
        const history = weekHistory(
            habitHistory({ ...daily(1), name: "Drink water" }, {}, []),
            habitHistory({ ...daily(1), name: "Piano" }, {}, []),
        );

        expect(weekRows(history, TEST_WEEK, today).map(({ name }) => name)).toEqual([
            "Drink water",
            "Piano",
        ]);
    });
});
