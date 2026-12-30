import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addDays, type Day, daysFrom, isoWeekday } from "./days.ts";
import { checkInsOn, DEMO_CATEGORIES, DEMO_HABITS, type DemoHabit, EVERY_DAY } from "./scenario.ts";

const TODAY: Day = "2026-12-22";
const LAST_YEAR = daysFrom(addDays(TODAY, -365), addDays(TODAY, -1));

function habit(key: string): DemoHabit {
    return DEMO_HABITS.find((demoHabit) => demoHabit.key === key)!;
}

function daysDone(demoHabit: DemoHabit, days: readonly Day[]): Day[] {
    return days.filter((day) => checkInsOn(demoHabit, day, TODAY) > 0);
}

/** The Monday of the day's week. */
function weekOf(day: Day): Day {
    return addDays(day, -EVERY_DAY.indexOf(isoWeekday(day)));
}

describe("the demo scenario", () => {
    it("has the same past on every run", () => {
        for (const demoHabit of DEMO_HABITS) {
            for (const day of LAST_YEAR) {
                assert.equal(
                    checkInsOn(demoHabit, day, TODAY),
                    checkInsOn(demoHabit, day, addDays(TODAY, 30)),
                );
            }
        }
    });

    it("has nothing done after today", () => {
        for (const demoHabit of DEMO_HABITS) {
            assert.equal(checkInsOn(demoHabit, addDays(TODAY, 1), TODAY), 0);
        }
    });

    it("leaves most of today for the visitor", () => {
        const today = new Map(
            DEMO_HABITS.map((demoHabit) => [demoHabit.key, checkInsOn(demoHabit, TODAY, TODAY)]),
        );

        assert.equal(today.get("water"), 1);
        assert.equal(today.get("meditate"), 1);
        assert.equal(today.get("read"), 0);
    });

    it("never misses meditation since November 2026: its streak keeps growing", () => {
        assert.deepEqual(
            daysDone(habit("meditate"), daysFrom("2026-11-01", TODAY)),
            daysFrom("2026-11-01", TODAY),
        );
    });

    it("misses a day now and then, as a person would", () => {
        const done = daysDone(habit("read"), LAST_YEAR).length / LAST_YEAR.length;

        assert.ok(done > 0.85 && done < 0.99, `read on ${Math.round(done * 100)}% of the days`);
    });

    it("drinks water three times on most days, never more", () => {
        const counts = LAST_YEAR.map((day) => checkInsOn(habit("water"), day, TODAY));

        assert.ok(counts.every((count) => count === 2 || count === 3));
        assert.ok(counts.filter((count) => count === 3).length > LAST_YEAR.length * 0.8);
    });

    it("does each daily habit on its days only, e.g. yoga, Pilates, vitamins and Italian", () => {
        const daily = DEMO_HABITS.filter(({ frequency }) => frequency.cadence === "DAILY");

        for (const demoHabit of daily) {
            const weekdaysDone = new Set(daysDone(demoHabit, LAST_YEAR).map(isoWeekday));

            assert.deepEqual(
                EVERY_DAY.filter((weekday) => weekdaysDone.has(weekday)),
                EVERY_DAY.filter((weekday) => demoHabit.frequency.days.includes(weekday)),
                demoHabit.key,
            );
        }
    });

    it("does sport at most three times a week", () => {
        const perWeek = Map.groupBy(daysDone(habit("sport"), LAST_YEAR), weekOf);

        assert.ok([...perWeek.values()].every((days) => days.length <= 3));
        assert.ok([...perWeek.values()].filter((days) => days.length === 3).length > 30);
    });

    it("waters the plants once a week, on Saturday or else on Sunday", () => {
        const done = daysDone(habit("plants"), daysFrom("2025-12-22", "2026-12-20"));
        const perWeek = Map.groupBy(done, weekOf);

        assert.equal(perWeek.size, 52);
        assert.ok([...perWeek.values()].every((days) => days.length === 1));
        assert.ok(done.some((day) => isoWeekday(day) === "SUNDAY"));
    });

    it("does the budget once a month, and calls grandma on Sundays", () => {
        assert.equal(daysDone(habit("budget"), LAST_YEAR).length, 12);
        assert.ok(
            daysDone(habit("grandma"), LAST_YEAR).every((day) => isoWeekday(day) === "SUNDAY"),
        );
    });

    it("puts habits in its own categories only", () => {
        const categories = new Set(DEMO_CATEGORIES.map((category) => category.key));

        for (const demoHabit of DEMO_HABITS) {
            assert.ok(
                demoHabit.category === undefined || categories.has(demoHabit.category),
                demoHabit.key,
            );
        }
    });
});
