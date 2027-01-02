import {
    categoriesOf,
    dayOverview,
    moveToDay,
    pausesOf,
    preferencesOf,
    withHabit,
    withoutHabit,
} from "./day-overview";
import { Category, CheckIn, DayOverview, Habit, Pause } from "./habit";
import { progressOf } from "./habit-progress";
import { earned, pauseOver } from "./testing";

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
        return dayOverview(day, [
            progressOf(water, day, checkIns),
            progressOf(sing, day, checkIns),
        ]);
    }

    describe("dayOverview", () => {
        it("adds up the points of the habits into the experience", () => {
            const overview = dayOverview("2026-12-12", [
                progressOf(water, "2026-12-12", [], earned({ streak: 0, points: 60 })),
                progressOf(sing, "2026-12-12", [], earned({ streak: 0, points: 50 })),
            ]);

            expect(overview.experience).toEqual({
                points: 110,
                level: 2,
                levelStart: 100,
                nextLevelStart: 300,
            });
        });
    });

    describe("preferencesOf", () => {
        it("gives the default ones in what the phone saved before they existed", () => {
            const { preferences, ...saved } = saturday();

            expect(preferences).toEqual({ badgesShown: true });
            expect(preferencesOf(saved)).toEqual({ badgesShown: true });
        });
    });

    describe("moveToDay", () => {
        it("keeps the week's check-ins on the next day of the same week", () => {
            const overview = saturday(checkIn(water, "2026-12-12"), checkIn(sing, "2026-12-12"));

            const sunday = moveToDay(overview, "2026-12-13");

            expect(sunday.date).toBe("2026-12-13");
            expect(sunday.habits.map(({ progress }) => progress.done)).toEqual([0, 1]);
        });

        it("keeps the pauses", () => {
            const holiday = pauseOver("2026-12-20", "2026-12-28");
            const overview = dayOverview("2026-12-12", saturday().habits, [], [holiday]);

            expect(pausesOf(moveToDay(overview, "2026-12-13"))).toEqual([holiday]);
        });

        it("keeps the preferences", () => {
            const hidden = { badgesShown: false };
            const overview = dayOverview("2026-12-12", saturday().habits, [], [], hidden);

            expect(preferencesOf(moveToDay(overview, "2026-12-13"))).toEqual(hidden);
        });

        it("keeps the categories", () => {
            const health: Category = {
                id: crypto.randomUUID(),
                name: "Health",
                colour: "MINT",
                position: 0,
            };
            const overview = dayOverview("2026-12-12", saturday().habits, [health]);

            expect(categoriesOf(moveToDay(overview, "2026-12-13"))).toEqual([health]);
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

        describe("what was earned", () => {
            /** Water three times a day, with `done` check-ins on Saturday, after `days` days in a row. */
            function waterOnSaturday(done: number, days: number): DayOverview {
                const checkIns = Array.from({ length: done }, () => checkIn(water, "2026-12-12"));
                const before = earned({ streak: days, points: 100 });
                return dayOverview("2026-12-12", [
                    progressOf(water, "2026-12-12", checkIns, before),
                ]);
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

            it("keeps every point, check-in, best streak and badge, whatever the new day", () => {
                const overview = waterOnSaturday(2, 4);
                const { points, totalCheckIns, bestStreak, badges } = overview.habits[0];

                for (const day of ["2026-12-13", "2026-12-20"]) {
                    expect(moveToDay(overview, day).habits[0]).toMatchObject({
                        points,
                        totalCheckIns,
                        bestStreak,
                        badges,
                    });
                }
            });

            describe("with a pause", () => {
                /** The streak of water on `day`: 4 days in a row, then `done` out of 3 on Saturday 12. */
                function streakOn(day: string, done: number, ...pauses: Pause[]): number {
                    const { date, habits } = waterOnSaturday(done, 4);
                    return moveToDay(dayOverview(date, habits, [], pauses), day).habits[0].streak;
                }

                it("goes on after a day missed during the pause", () => {
                    const sickDay = pauseOver("2026-12-12", "2026-12-12", "SICKNESS");

                    expect(streakOn("2026-12-13", 2, sickDay)).toBe(4);
                });

                it("goes on over the days of the pause that the phone does not know", () => {
                    const holiday = pauseOver("2026-12-13", "2026-12-19");

                    expect(streakOn("2026-12-16", 3, holiday)).toBe(5);
                    expect(streakOn("2026-12-20", 3, holiday)).toBe(5);
                    // Saturday was missed, before the holiday.
                    expect(streakOn("2026-12-20", 2, holiday)).toBe(0);
                });

                it("starts again from zero when a day outside the pause is skipped", () => {
                    const holiday = pauseOver("2026-12-13", "2026-12-19");

                    expect(streakOn("2026-12-21", 3, holiday)).toBe(0);
                });

                it("goes on after a week with a single day of pause", () => {
                    const overview = dayOverview(
                        "2026-12-12",
                        [progressOf(sing, "2026-12-12", [], earned({ streak: 3 }))],
                        [],
                        [pauseOver("2026-12-07", "2026-12-07")],
                    );

                    expect(moveToDay(overview, "2026-12-14").habits[0].streak).toBe(3);
                    // The week after had no pause.
                    expect(moveToDay(overview, "2026-12-21").habits[0].streak).toBe(0);
                });

                it("starts again from zero after a missed year: a pause does not protect it", () => {
                    const dentist: Habit = {
                        id: crypto.randomUUID(),
                        name: "See the dentist",
                        frequency: { times: 1, cadence: "YEARLY" },
                    };
                    const overview = dayOverview(
                        "2026-12-31",
                        [progressOf(dentist, "2026-12-31", [], earned({ streak: 3 }))],
                        [],
                        [pauseOver("2026-12-24", "2026-12-31")],
                    );

                    expect(moveToDay(overview, "2027-01-01").habits[0].streak).toBe(0);
                });
            });

            describe("of a habit due on Sundays only", () => {
                const vitamins: Habit = {
                    id: crypto.randomUUID(),
                    name: "Vitamins",
                    frequency: { times: 1, cadence: "DAILY", days: ["SUNDAY"] },
                };

                /** The server's overview: 3 Sundays in a row, the last one done or not. */
                function on(day: string, ...checkIns: CheckIn[]): DayOverview {
                    return dayOverview(day, [
                        progressOf(vitamins, day, checkIns, earned({ streak: 3 })),
                    ]);
                }

                it("goes on through the days it is not due", () => {
                    // Saturday: the streak tells up to the Sunday before, and goes on to Sunday.
                    expect(moveToDay(on("2026-12-12"), "2026-12-13").habits[0].streak).toBe(3);
                    // Sunday done: it goes on to Monday, and the days after.
                    const sunday = on("2026-12-13", checkIn(vitamins, "2026-12-13"));
                    expect(moveToDay(sunday, "2026-12-14").habits[0].streak).toBe(4);
                    expect(moveToDay(sunday, "2026-12-19").habits[0].streak).toBe(4);
                });

                it("starts again from zero once a due day is missed", () => {
                    expect(moveToDay(on("2026-12-13"), "2026-12-14").habits[0].streak).toBe(0);
                });

                it("starts again from zero when due days are skipped, until the server answers", () => {
                    expect(moveToDay(on("2026-12-12"), "2026-12-14").habits[0].streak).toBe(0);
                });
            });

            it("stays the same on another day of the same period", () => {
                const sundayCheckIns = [checkIn(sing, "2026-12-07"), checkIn(sing, "2026-12-12")];
                const overview: DayOverview = dayOverview("2026-12-12", [
                    progressOf(
                        sing,
                        "2026-12-12",
                        sundayCheckIns,
                        earned({ streak: 2, points: 0 }),
                    ),
                ]);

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

        it("keeps what was earned before the current period, until the server judges it again", () => {
            const checkIns = [1, 2, 3].map(() => checkIn(water, "2026-12-12"));
            const overview: DayOverview = dayOverview("2026-12-12", [
                progressOf(water, "2026-12-12", checkIns, earned({ streak: 4, points: 100 })),
            ]);

            const { habits } = withHabit(overview, {
                ...water,
                frequency: { times: 4, cadence: "DAILY" },
            });

            expect(habits[0].progress.completed).toBe(false);
            expect(habits[0].streak).toBe(4);
            expect(habits[0].points).toBe(130);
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
        it("removes the habit, and its points from the experience", () => {
            const overview = saturday(checkIn(water, "2026-12-12"), checkIn(sing, "2026-12-12"));

            const { habits, experience } = withoutHabit(overview, water.id);

            expect(habits.map(({ name }) => name)).toEqual(["Sing"]);
            expect(experience.points).toBe(10);
        });
    });
});
