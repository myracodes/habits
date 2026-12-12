import { moveToDay, withHabit, withoutHabit } from "./day-overview";
import { CheckIn, DayOverview, Habit } from "./habit";
import { progressOf } from "./habit-progress";

describe("day overview on the phone", () => {
    const water: Habit = {
        id: crypto.randomUUID(),
        name: "Drink water",
        frequency: { times: 3, cadence: "DAILY" },
    };
    const sing: Habit = {
        id: crypto.randomUUID(),
        name: "Sing",
        frequency: { times: 2, cadence: "WEEKLY" },
    };

    function checkIn(habit: Habit, date: string): CheckIn {
        return { id: crypto.randomUUID(), habitId: habit.id, date };
    }

    /** Saturday 12 December 2026, with check-ins that day. */
    function saturday(...checkIns: CheckIn[]): DayOverview {
        const day = "2026-12-12";
        return {
            date: day,
            habits: [progressOf(water, day, checkIns), progressOf(sing, day, checkIns)],
        };
    }

    describe("moveToDay", () => {
        it("keeps the week's check-ins on the next day of the same week", () => {
            const overview = saturday(checkIn(water, "2026-12-12"), checkIn(sing, "2026-12-12"));

            const sunday = moveToDay(overview, "2026-12-13");

            expect(sunday.date).toBe("2026-12-13");
            expect(sunday.habits.map(({ progress }) => progress.done)).toEqual([0, 1]);
        });

        it("starts the new week with no check-in", () => {
            const overview = saturday(checkIn(sing, "2026-12-12"));

            const monday = moveToDay(overview, "2026-12-14");

            expect(monday.habits[1].progress).toMatchObject({
                done: 0,
                periodStart: "2026-12-14",
                periodEnd: "2026-12-20",
            });
        });

        it("changes nothing on the same day", () => {
            const overview = saturday();

            expect(moveToDay(overview, "2026-12-12")).toBe(overview);
        });
    });

    describe("withHabit", () => {
        it("adds a new habit with no check-in, in name order", () => {
            const exercise: Habit = {
                id: crypto.randomUUID(),
                name: "exercise",
                frequency: { times: 1, cadence: "MONTHLY" },
            };

            const { habits } = withHabit(saturday(), exercise);

            expect(habits.map(({ name }) => name)).toEqual(["Drink water", "exercise", "Sing"]);
            expect(habits[1].progress).toMatchObject({
                done: 0,
                target: 1,
                periodStart: "2026-12-01",
                periodEnd: "2026-12-31",
            });
        });

        it("updates a habit and its progress with the new frequency", () => {
            const overview = saturday(checkIn(water, "2026-12-12"), checkIn(water, "2026-12-12"));

            const { habits } = withHabit(overview, {
                ...water,
                name: "Water",
                frequency: { times: 2, cadence: "DAILY" },
            });

            expect(habits).toHaveLength(2);
            const updated = habits.find(({ id }) => id === water.id)!;
            expect(updated.name).toBe("Water");
            expect(updated.progress).toMatchObject({ done: 2, target: 2, completed: true });
        });

        it("keeps only the check-ins of the new period when the cadence changes", () => {
            const overview = saturday(checkIn(sing, "2026-12-08"), checkIn(sing, "2026-12-12"));

            const { habits } = withHabit(overview, {
                ...sing,
                frequency: { times: 1, cadence: "DAILY" },
            });

            expect(habits.find(({ id }) => id === sing.id)!.progress.done).toBe(1);
        });
    });

    describe("withoutHabit", () => {
        it("removes the habit", () => {
            const { habits } = withoutHabit(saturday(), water.id);

            expect(habits.map(({ name }) => name)).toEqual(["Sing"]);
        });
    });
});
