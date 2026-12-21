import { dayOverview } from "./day-overview";
import { withCurrentPeriods } from "./history";
import {
    dailyHabit,
    dueOn,
    habitHistory,
    periodSummary,
    TEST_DAY,
    TEST_WEEK,
    weekHistory,
    weeklyHabit,
} from "./testing";

describe("withCurrentPeriods", () => {
    // Drink water, 3 times a day, followed since Thursday: 3 on Thursday, 1 on Friday, 1 today
    // (Saturday) when the server answered; the phone now has 2 today.
    const water = dailyHabit("Drink water", 2, 3);
    const serverWater = habitHistory(water, { "2026-12-10": 3, "2026-12-11": 1, [TEST_DAY]: 1 }, [
        periodSummary("2026-12-10", "2026-12-10", 3, 3),
        periodSummary("2026-12-11", "2026-12-11", 1, 3),
        periodSummary(TEST_DAY, TEST_DAY, 1, 3),
        periodSummary("2026-12-13", "2026-12-13", 0, 3),
    ]);

    it("keeps the server's days and periods before the current one", () => {
        const history = withCurrentPeriods(
            weekHistory(serverWater),
            dayOverview(TEST_DAY, [water]),
        );

        expect(history.habits[0].days.slice(0, 2)).toEqual([
            { date: "2026-12-10", done: 3 },
            { date: "2026-12-11", done: 1 },
        ]);
        expect(history.habits[0].periods.slice(0, 2)).toEqual(serverWater.periods.slice(0, 2));
    });

    it("keeps the days and the periods in order", () => {
        // Checked in on a device already on the next day: the server has a day after today.
        const serverAhead = habitHistory(
            water,
            { "2026-12-10": 3, "2026-12-11": 1, [TEST_DAY]: 1, "2026-12-13": 1 },
            [
                periodSummary("2026-12-10", "2026-12-10", 3, 3),
                periodSummary("2026-12-11", "2026-12-11", 1, 3),
                periodSummary(TEST_DAY, TEST_DAY, 1, 3),
                periodSummary("2026-12-13", "2026-12-13", 1, 3),
            ],
        );

        const history = withCurrentPeriods(
            weekHistory(serverAhead),
            dayOverview(TEST_DAY, [water]),
        );

        const inOrder = ["2026-12-10", "2026-12-11", TEST_DAY, "2026-12-13"];
        expect(history.habits[0].days.map(({ date }) => date)).toEqual(inOrder);
        expect(history.habits[0].periods.map(({ start }) => start)).toEqual(inOrder);
    });

    it("takes the current period from the phone, changes not sent yet included", () => {
        const history = withCurrentPeriods(
            weekHistory(serverWater),
            dayOverview(TEST_DAY, [water]),
        );

        expect(history.habits[0].days.at(-1)).toEqual({ date: TEST_DAY, done: 2 });
        expect(history.habits[0].periods).toContainEqual(periodSummary(TEST_DAY, TEST_DAY, 2, 3));
        expect(history.habits[0].periods).toHaveLength(4);
    });

    it("counts the check-ins of each day of a weekly habit's current week", () => {
        const singing = weeklyHabit("Sing", 2, "2026-12-08", TEST_DAY);
        const serverSinging = habitHistory(singing, { "2026-12-08": 1 }, [
            periodSummary(TEST_WEEK.start, TEST_WEEK.end, 1, 2),
        ]);

        const history = withCurrentPeriods(
            weekHistory(serverSinging),
            dayOverview(TEST_DAY, [singing]),
        );

        expect(history.habits[0].days).toEqual([
            { date: "2026-12-08", done: 1 },
            { date: TEST_DAY, done: 1 },
        ]);
        expect(history.habits[0].periods).toEqual([
            periodSummary(TEST_WEEK.start, TEST_WEEK.end, 2, 2),
        ]);
    });

    it("shows a habit the server does not know yet, from its current period", () => {
        const reading = dailyHabit("Read", 1, 1);

        const history = withCurrentPeriods(weekHistory(), dayOverview(TEST_DAY, [reading]));

        expect(history.habits).toEqual([
            {
                id: reading.id,
                name: "Read",
                frequency: reading.frequency,
                days: [{ date: TEST_DAY, done: 1 }],
                periods: [periodSummary(TEST_DAY, TEST_DAY, 1, 1)],
            },
        ]);
    });

    it("leaves out a habit deleted on the phone, and names habits as the phone does", () => {
        const piano = dailyHabit("Piano", 0, 1);
        const renamed = { ...water, name: "Water" };

        const history = withCurrentPeriods(
            weekHistory(serverWater, habitHistory(piano, {}, [])),
            dayOverview(TEST_DAY, [renamed]),
        );

        expect(history.habits.map(({ name }) => name)).toEqual(["Water"]);
    });

    it("leaves the current period out of a range before it", () => {
        const lastWeek = { ...weekHistory(serverWater), from: "2026-11-30", to: "2026-12-06" };
        const serverLastWeek = habitHistory(water, { "2026-12-05": 3 }, [
            periodSummary("2026-12-05", "2026-12-05", 3, 3),
            periodSummary("2026-12-06", "2026-12-06", 0, 3),
        ]);

        const history = withCurrentPeriods(
            { ...lastWeek, habits: [serverLastWeek] },
            dayOverview(TEST_DAY, [water]),
        );

        expect(history.habits[0].days).toEqual(serverLastWeek.days);
        expect(history.habits[0].periods).toEqual(serverLastWeek.periods);
    });

    it("leaves out today when the habit is not due today", () => {
        // TEST_DAY is a Saturday.
        const vitamins = dueOn(dailyHabit("Vitamins", 0, 1), "SUNDAY");
        const sunday = periodSummary("2026-12-13", "2026-12-13", 0, 1);

        const history = withCurrentPeriods(
            weekHistory(habitHistory(vitamins, {}, [sunday])),
            dayOverview(TEST_DAY, [vitamins]),
        );

        expect(history.habits[0].periods).toEqual([sunday]);
    });

    it("leaves out the days the habit is no longer due, as the server would", () => {
        // Due every day when the server answered, on Sundays only since a change on the phone.
        const sundaysOnly = dueOn(water, "SUNDAY");

        const history = withCurrentPeriods(
            weekHistory(serverWater),
            dayOverview(TEST_DAY, [sundaysOnly]),
        );

        expect(history.habits[0].days).toEqual([]);
        expect(history.habits[0].periods).toEqual([
            periodSummary("2026-12-13", "2026-12-13", 0, 3),
        ]);
    });

    it("stops an archived habit on its last day, archived on the phone or on the server", () => {
        // Archived on Friday, the 11th, which had a check-in: it is kept; the days after are not.
        const archived = { ...water, archivedOn: "2026-12-11" };

        const history = withCurrentPeriods(
            weekHistory(serverWater),
            dayOverview(TEST_DAY, [archived]),
        );

        expect(history.habits[0].periods.map(({ start }) => start)).toEqual([
            "2026-12-10",
            "2026-12-11",
        ]);
        expect(history.habits[0].days.map(({ date }) => date)).toEqual([
            "2026-12-10",
            "2026-12-11",
        ]);
    });

    it("leaves out the last day of an archived habit without check-ins", () => {
        const archived = { ...dailyHabit("Drink water", 0, 3), id: water.id, archivedOn: TEST_DAY };

        const history = withCurrentPeriods(
            weekHistory(serverWater),
            dayOverview(TEST_DAY, [archived]),
        );

        expect(history.habits[0].periods.map(({ start }) => start)).toEqual([
            "2026-12-10",
            "2026-12-11",
        ]);
    });

    it("leaves out a habit archived before the range", () => {
        const history = withCurrentPeriods(
            weekHistory(serverWater),
            dayOverview(TEST_DAY, [{ ...water, archivedOn: "2026-12-06" }]),
        );

        expect(history.habits).toEqual([]);
    });

    it("gives the same result when applied twice", () => {
        const overview = dayOverview(TEST_DAY, [water]);
        const once = withCurrentPeriods(weekHistory(serverWater), overview);

        expect(withCurrentPeriods(once, overview)).toEqual(once);
    });
});
