import { Cadence, HabitHistory, Pause } from "./habit";
import {
    CalendarDay,
    calendarDays,
    calendarMonths,
    calendarSummary,
    completionLevel,
    hasDailyHabits,
    levelOfDay,
    levelOfPeriod,
    PeriodCell,
    periodRows,
} from "./calendar";
import {
    dueOn,
    habitHistory,
    monthHistory,
    pauseOver,
    periodSummary,
    TEST_DAY,
    TEST_MONTH,
    TEST_YEAR,
    yearHistory,
    yearlyHabit,
} from "./testing";

const today = TEST_DAY; // Saturday 12 December 2026

function habit(cadence: Cadence, times: number) {
    return { id: crypto.randomUUID(), name: "A habit", frequency: { times, cadence } } as const;
}

/** A daily habit followed on these days, completed or not, once a day. */
function dailyFollowed(days: Record<string, boolean>): HabitHistory {
    const periods = Object.entries(days).map(([date, completed]) =>
        periodSummary(date, date, completed ? 1 : 0, 1),
    );
    return habitHistory(habit("DAILY", 1), {}, periods);
}

function followedDay(completed: number, followed: number): CalendarDay {
    return { date: TEST_DAY, state: "followed", completed, followed };
}

describe("calendarDays", () => {
    it("counts the daily habits completed each day, among those followed, until today", () => {
        const water = dailyFollowed({
            "2026-12-10": true,
            "2026-12-11": false,
            [TEST_DAY]: true,
            "2026-12-13": false,
        });
        const piano = dailyFollowed({ "2026-12-11": true, [TEST_DAY]: true, "2026-12-13": false });

        const days = calendarDays(monthHistory(water, piano), TEST_MONTH, today);

        expect(days).toHaveLength(31);
        expect(
            days
                .slice(8, 13)
                .map(({ date, state, completed, followed }) => [date, state, completed, followed]),
        ).toEqual([
            ["2026-12-09", "untracked", 0, 0],
            ["2026-12-10", "followed", 1, 1],
            ["2026-12-11", "followed", 1, 2],
            ["2026-12-12", "followed", 2, 2],
            ["2026-12-13", "future", 0, 2],
        ]);
    });

    it("marks the days no daily habit is due as off, before today or after", () => {
        const vitamins = dueOn(
            dailyFollowed({ "2026-12-06": true, "2026-12-13": false }),
            "SUNDAY",
        );
        const yoga = dueOn(
            dailyFollowed({ [TEST_DAY]: true, "2026-12-13": false }),
            "SATURDAY",
            "SUNDAY",
        );

        const days = calendarDays(monthHistory(vitamins, yoga), TEST_MONTH, today);

        expect(
            days
                .slice(5, 14)
                .map(({ date, state, completed, followed }) => [date, state, completed, followed]),
        ).toEqual([
            ["2026-12-06", "followed", 1, 1],
            ["2026-12-07", "off", 0, 0],
            ["2026-12-08", "off", 0, 0],
            ["2026-12-09", "off", 0, 0],
            ["2026-12-10", "off", 0, 0],
            ["2026-12-11", "off", 0, 0],
            ["2026-12-12", "followed", 1, 1],
            ["2026-12-13", "future", 0, 2],
            ["2026-12-14", "off", 0, 0],
        ]);
    });

    it("leaves out weekly and monthly habits: one day does not tell whether they succeed", () => {
        const singing = habitHistory(habit("WEEKLY", 2), {}, [
            periodSummary("2026-12-07", "2026-12-13", 2, 2),
        ]);
        const calling = habitHistory(habit("MONTHLY", 1), {}, [
            periodSummary(TEST_MONTH.start, TEST_MONTH.end, 1, 1),
        ]);

        const days = calendarDays(monthHistory(singing, calling), TEST_MONTH, today);

        expect(days.filter(({ state }) => state === "followed")).toEqual([]);
    });
});

describe("the days of a pause", () => {
    // Followed since the 9th: done on the 9th and the 11th, missed on the 10th and today.
    const water = dailyFollowed({
        "2026-12-09": true,
        "2026-12-10": false,
        "2026-12-11": true,
        [TEST_DAY]: false,
        "2026-12-13": false,
    });

    /** Each day of the calendar from the 8th to the 14th: its pause and its colour. */
    function daysWith(habit: HabitHistory, ...pauses: Pause[]) {
        return calendarDays(monthHistory(habit), TEST_MONTH, today, pauses)
            .slice(7, 14)
            .map((day) => [day.date.slice(-2), day.pause, levelOfDay(day, today)]);
    }

    it("look all done, missed or not, until today; those to come only have the pause", () => {
        expect(daysWith(water, pauseOver("2026-12-10", "2026-12-13"))).toEqual([
            ["08", undefined, "untracked"],
            ["09", undefined, "all"],
            ["10", "HOLIDAY", "all"],
            ["11", "HOLIDAY", "all"],
            ["12", "HOLIDAY", "all"],
            ["13", "HOLIDAY", "future"],
            ["14", undefined, "future"],
        ]);
    });

    it("keep the days before the first check-in as they are: there was nothing to miss", () => {
        expect(daysWith(water, pauseOver("2026-12-01", "2026-12-09", "SICKNESS"))[0]).toEqual([
            "08",
            undefined,
            "untracked",
        ]);
    });

    it("include the days no habit is due: the pause has no hole", () => {
        const yoga = dueOn(water, "THURSDAY", "SATURDAY", "SUNDAY"); // the 10th, 12th and 13th

        expect(daysWith(yoga, pauseOver("2026-12-10", "2026-12-14")).slice(2)).toEqual([
            ["10", "HOLIDAY", "all"],
            ["11", "HOLIDAY", "all"],
            ["12", "HOLIDAY", "all"],
            ["13", "HOLIDAY", "future"],
            ["14", "HOLIDAY", "off"],
        ]);
    });

    it("are left out of the count when missed, and counted when all was done", () => {
        const summaryWith = (...pauses: Pause[]) =>
            calendarSummary(calendarDays(monthHistory(water), TEST_MONTH, today, pauses));

        expect(summaryWith()).toEqual({ done: 2, followed: 4 });
        expect(summaryWith(pauseOver("2026-12-10", "2026-12-11"))).toEqual({
            done: 2,
            followed: 3,
        });
        expect(summaryWith(pauseOver("2026-12-09", "2026-12-13"))).toEqual({
            done: 2,
            followed: 2,
        });
    });
});

describe("hasDailyHabits", () => {
    it("tells whether a calendar would have anything to show", () => {
        const singing = habitHistory(habit("WEEKLY", 2), {}, []);

        expect(hasDailyHabits(monthHistory(singing, dailyFollowed({})))).toBe(true);
        expect(hasDailyHabits(monthHistory(singing))).toBe(false);
    });
});

describe("completionLevel", () => {
    it.each([
        [0, 3, "none"],
        [1, 3, "some"],
        [1, 2, "most"],
        [2, 3, "most"],
        [3, 3, "all"],
        [1, 1, "all"],
        [3, 2, "all"],
    ] as const)("gives %i done of %i the level %s", (done, total, level) => {
        expect(completionLevel(done, total)).toBe(level);
    });
});

describe("calendarSummary", () => {
    it("counts the followed days where every daily habit was completed", () => {
        const days: CalendarDay[] = [
            { date: "2026-12-09", state: "untracked", completed: 0, followed: 0 },
            followedDay(2, 2),
            followedDay(1, 2),
            followedDay(1, 1),
            { date: "2026-12-13", state: "future", completed: 0, followed: 1 },
        ];

        expect(calendarSummary(days)).toEqual({ done: 2, followed: 3 });
    });

    it("has nothing to tell when no day was followed", () => {
        const days: CalendarDay[] = [
            { date: "2026-12-09", state: "untracked", completed: 0, followed: 0 },
            { date: "2026-12-13", state: "future", completed: 0, followed: 1 },
        ];

        expect(calendarSummary(days)).toBeUndefined();
    });
});

describe("calendarMonths", () => {
    // Followed since 29 November: done on the 29th and the 12th, missed on the 30th and the 11th.
    const water = dailyFollowed({
        "2026-11-29": true,
        "2026-11-30": false,
        "2026-12-11": false,
        [TEST_DAY]: true,
        "2026-12-13": false,
    });

    it("splits the year into its months, each with its days", () => {
        const months = calendarMonths(yearHistory(water), TEST_YEAR, today);

        expect(months.map(({ days }) => days.length)).toEqual([
            31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31,
        ]);
        expect(months[1]).toMatchObject({ start: "2026-02-01", end: "2026-02-28" });
        expect(months.every(({ start, days }) => days[0].date === start)).toBe(true);
    });

    it("tells on how many of the followed days of each month every daily habit was done", () => {
        const months = calendarMonths(yearHistory(water), TEST_YEAR, today);

        expect(months.slice(9).map(({ state, done, followed }) => [state, done, followed])).toEqual(
            [
                ["untracked", 0, 0],
                ["followed", 1, 2],
                // The 13th is to come: not counted yet.
                ["followed", 1, 2],
            ],
        );
    });

    it("tells the months to come, from the day after the month of today", () => {
        const onLastDay = calendarMonths(yearHistory(water), TEST_YEAR, "2026-11-30");
        const onFirstDay = calendarMonths(yearHistory(water), TEST_YEAR, "2026-12-01");

        expect(onLastDay[11].state).toBe("future");
        expect(onFirstDay[11].state).toBe("untracked");
    });

    it("tells the days of pause of each month, and a month with nothing else", () => {
        const missed = dailyFollowed({
            "2026-11-29": false,
            "2026-11-30": false,
            [TEST_DAY]: true,
        });

        const months = calendarMonths(yearHistory(missed), TEST_YEAR, today, [
            pauseOver("2026-11-29", "2026-12-02"),
        ]);

        // Before the 29th, the habit was not followed. December starts with two days of pause.
        expect(
            months.slice(9).map(({ state, followed, paused }) => [state, followed, paused]),
        ).toEqual([
            ["untracked", 0, 0],
            ["paused", 0, 2],
            ["followed", 1, 0],
        ]);
    });
});

describe("periodRows", () => {
    function rowOf(history: HabitHistory, ...pauses: Pause[]) {
        return periodRows(monthHistory(history), TEST_MONTH, today, pauses)[0];
    }

    it("gives a weekly habit each week of the month, the first one starting before it", () => {
        // Followed since the week of its first check-in, 7 December.
        const singing = habitHistory(habit("WEEKLY", 2), { "2026-12-08": 1 }, [
            periodSummary("2026-12-07", "2026-12-13", 1, 2),
            periodSummary("2026-12-14", "2026-12-20", 0, 2),
        ]);

        const row = rowOf(singing);

        expect(
            row.periods.map(({ start, state, done, target }) => [start, state, done, target]),
        ).toEqual([
            ["2026-11-30", "untracked", 0, 2],
            ["2026-12-07", "followed", 1, 2],
            ["2026-12-14", "future", 0, 2],
            ["2026-12-21", "future", 0, 2],
            ["2026-12-28", "future", 0, 2],
        ]);
        expect(row.periods[0].end).toBe("2026-12-06");
    });

    it("counts the weeks completed among those followed so far", () => {
        const singing = habitHistory(habit("WEEKLY", 2), {}, [
            periodSummary("2026-11-30", "2026-12-06", 2, 2),
            periodSummary("2026-12-07", "2026-12-13", 1, 2),
        ]);

        expect(rowOf(singing).summary).toEqual({ done: 1, target: 2, completed: false });
    });

    it("is completed when every week followed is", () => {
        const singing = habitHistory(habit("WEEKLY", 1), {}, [
            periodSummary("2026-11-30", "2026-12-06", 1, 1),
            periodSummary("2026-12-07", "2026-12-13", 3, 1),
        ]);

        expect(rowOf(singing).summary).toEqual({ done: 2, target: 2, completed: true });
    });

    it("gives a monthly habit its month, and its check-ins as summary", () => {
        const calling = habitHistory(habit("MONTHLY", 4), { "2026-12-05": 2 }, [
            periodSummary(TEST_MONTH.start, TEST_MONTH.end, 2, 4),
        ]);

        const row = rowOf(calling);

        expect(row.periods).toEqual([
            { ...TEST_MONTH, state: "followed", done: 2, target: 4, completed: false },
        ]);
        expect(row.summary).toEqual({ done: 2, target: 4, completed: false });
        expect(row.cadence).toBe("MONTHLY");
    });

    it("has no summary before the habit was followed", () => {
        const calling = habitHistory(habit("MONTHLY", 4), {}, []);

        expect(rowOf(calling).periods.map(({ state }) => state)).toEqual(["untracked"]);
        expect(rowOf(calling).summary).toBeUndefined();
    });

    it("shows as done the weeks with a day of pause, and leaves the missed ones out of the count", () => {
        const singing = habitHistory(habit("WEEKLY", 2), {}, [
            periodSummary("2026-11-30", "2026-12-06", 1, 2),
            periodSummary("2026-12-07", "2026-12-13", 2, 2),
        ]);
        const cellsOf = (periods: readonly PeriodCell[]) =>
            periods.map((period) => [period.pause, levelOfPeriod(period)]);

        const usual = rowOf(singing);
        const paused = rowOf(
            singing,
            pauseOver("2026-12-06", "2026-12-07", "SICKNESS"),
            pauseOver("2026-12-20", "2026-12-21"),
        );

        expect(cellsOf(usual.periods).slice(0, 2)).toEqual([
            [undefined, "most"],
            [undefined, "all"],
        ]);
        expect(usual.summary).toEqual({ done: 1, target: 2, completed: false });
        expect(cellsOf(paused.periods)).toEqual([
            ["SICKNESS", "all"],
            ["SICKNESS", "all"],
            ["HOLIDAY", "future"],
            ["HOLIDAY", "future"],
            [undefined, "future"],
        ]);
        expect(paused.summary).toEqual({ done: 1, target: 1, completed: true });
    });

    it("has no summary when every week followed was missed during a pause", () => {
        const singing = habitHistory(habit("WEEKLY", 2), {}, [
            periodSummary("2026-12-07", "2026-12-13", 1, 2),
        ]);

        expect(rowOf(singing, pauseOver("2026-12-07", "2026-12-07")).summary).toBeUndefined();
    });

    it("keeps the check-ins of a paused month as summary, and no pause before the first one", () => {
        const holiday = pauseOver("2026-12-01", "2026-12-05");
        const calling = habitHistory(habit("MONTHLY", 4), {}, [
            periodSummary(TEST_MONTH.start, TEST_MONTH.end, 2, 4),
        ]);
        const notFollowed = habitHistory(habit("MONTHLY", 4), {}, []);

        expect(rowOf(calling, holiday).periods[0].pause).toBe("HOLIDAY");
        expect(rowOf(calling, holiday).summary).toEqual({ done: 2, target: 4, completed: false });
        expect(rowOf(notFollowed, holiday).periods[0].pause).toBeUndefined();
    });

    it("gives a yearly habit its whole year, which a pause does not protect", () => {
        const dentist = habitHistory(yearlyHabit("See the dentist", 2), { "2026-12-05": 1 }, [
            periodSummary(TEST_YEAR.start, TEST_YEAR.end, 1, 2),
        ]);

        const row = rowOf(dentist, pauseOver("2026-12-01", "2026-12-05"));

        expect(row.periods).toEqual([
            { ...TEST_YEAR, state: "followed", done: 1, target: 2, completed: false },
        ]);
        expect(levelOfPeriod(row.periods[0])).toBe("most");
        expect(row.summary).toEqual({ done: 1, target: 2, completed: false });
    });

    it("leaves out daily habits, which have the calendar", () => {
        const water = dailyFollowed({ [TEST_DAY]: true });

        expect(periodRows(monthHistory(water), TEST_MONTH, today)).toEqual([]);
    });
});
