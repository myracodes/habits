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

        describe("streak", () => {
            /** Water three times a day, with `done` check-ins on Saturday, after `days` days in a row. */
            function waterOnSaturday(done: number, days: number): DayOverview {
                const checkIns = Array.from({ length: done }, () => checkIn(water, "2026-12-12"));
                return {
                    date: "2026-12-12",
                    habits: [progressOf(water, "2026-12-12", checkIns, days)],
                };
            }

            it("goes on in the next period once the period is completed", () => {
                const overview = waterOnSaturday(3, 4);

                expect(moveToDay(overview, "2026-12-13").habits[0].streak).toBe(5);
            });

            it("starts again from zero after a period that was not completed", () => {
                const overview = waterOnSaturday(2, 4);

                expect(moveToDay(overview, "2026-12-13").habits[0].streak).toBe(0);
            });

            it("starts again from zero when periods are skipped, until the server answers", () => {
                const overview = waterOnSaturday(3, 4);

                expect(moveToDay(overview, "2026-12-14").habits[0].streak).toBe(0);
            });

            it("stays the same on another day of the same period", () => {
                const sundayCheckIns = [checkIn(sing, "2026-12-07"), checkIn(sing, "2026-12-12")];
                const overview: DayOverview = {
                    date: "2026-12-12",
                    habits: [progressOf(sing, "2026-12-12", sundayCheckIns, 2)],
                };

                const sunday = moveToDay(overview, "2026-12-13");
                const nextMonday = moveToDay(sunday, "2026-12-14");

                expect(sunday.habits[0].streak).toBe(3);
                expect(nextMonday.habits[0].streak).toBe(3);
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
            expect(habits[1].streak).toBe(0);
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

        it("keeps the streak before the current period, until the server judges it again", () => {
            const checkIns = [1, 2, 3].map(() => checkIn(water, "2026-12-12"));
            const overview: DayOverview = {
                date: "2026-12-12",
                habits: [progressOf(water, "2026-12-12", checkIns, 4)],
            };

            const { habits } = withHabit(overview, {
                ...water,
                frequency: { times: 4, cadence: "DAILY" },
            });

            expect(habits[0].progress.completed).toBe(false);
            expect(habits[0].streak).toBe(4);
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
