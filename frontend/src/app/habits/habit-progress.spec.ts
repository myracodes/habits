import { earnedBadges } from "./badges";
import { pointsFor } from "./experience";
import { CheckIn, HabitProgress } from "./habit";
import {
    completesPeriod,
    EarnedBefore,
    earnedBefore,
    isDoneOn,
    lastCheckInOn,
    progressOf,
    withCheckIn,
    withoutCheckIn,
} from "./habit-progress";
import { dailyHabit, earned, TEST_DAY } from "./testing";

describe("habit progress on the phone", () => {
    const habitId = "0b9e2a3c-6f1d-4a8e-9c2b-1f2e3d4c5b6a";

    function checkInOn(date: string): CheckIn {
        return { id: crypto.randomUUID(), habitId, date };
    }

    /** "Sing" twice a week, in the week from Monday 7 to Sunday 13 December 2026, with nothing earned before. */
    function singing(...checkIns: CheckIn[]): HabitProgress {
        return {
            id: habitId,
            name: "Sing",
            frequency: { times: 2, cadence: "WEEKLY" },
            progress: {
                done: checkIns.length,
                target: 2,
                completed: checkIns.length >= 2,
                periodStart: "2026-12-07",
                periodEnd: "2026-12-13",
                checkIns,
            },
            streak: checkIns.length >= 2 ? 1 : 0,
            bestStreak: checkIns.length >= 2 ? 1 : 0,
            totalCheckIns: checkIns.length,
            points: pointsFor(checkIns.length, 2),
            badges: earnedBadges("WEEKLY", checkIns.length >= 2 ? 1 : 0, checkIns.length),
        };
    }

    /** The habit as the server would send it, after achieving this much before its current period. */
    function after(achieved: Partial<EarnedBefore>, habit: HabitProgress): HabitProgress {
        const before = earned(achieved);
        const streak = before.streak + habit.streak;
        const bestStreak = Math.max(before.bestStreak, streak);
        const totalCheckIns = before.totalCheckIns + habit.totalCheckIns;
        return {
            ...habit,
            streak,
            bestStreak,
            totalCheckIns,
            points: before.points + habit.points,
            badges: earnedBadges("WEEKLY", bestStreak, totalCheckIns),
        };
    }

    describe("progressOf", () => {
        const sing = {
            id: habitId,
            name: "Sing",
            frequency: { times: 2, cadence: "WEEKLY" },
        } as const;

        it("counts the known check-ins of the period that contains the day, oldest first", () => {
            const monday = checkInOn("2026-12-07");
            const saturday = checkInOn("2026-12-12");
            const previousSunday = checkInOn("2026-12-06");

            const { progress } = progressOf(sing, "2026-12-12", [saturday, previousSunday, monday]);

            expect(progress).toEqual({
                done: 2,
                target: 2,
                completed: true,
                periodStart: "2026-12-07",
                periodEnd: "2026-12-13",
                checkIns: [monday, saturday],
            });
        });

        it("adds the current period to the streak before it, once completed", () => {
            const monday = checkInOn("2026-12-07");
            const saturday = checkInOn("2026-12-12");

            const before = earned({ streak: 3, points: 100 });

            expect(progressOf(sing, "2026-12-12", [monday], before).streak).toBe(3);
            expect(progressOf(sing, "2026-12-12", [monday, saturday], before).streak).toBe(4);
            expect(progressOf(sing, "2026-12-12", [monday, saturday]).streak).toBe(1);
        });

        it("adds the points of the current period to the points before it", () => {
            const monday = checkInOn("2026-12-07");
            const saturday = checkInOn("2026-12-12");
            const before = earned({ streak: 3, points: 100 });

            expect(progressOf(sing, "2026-12-12", [monday], before).points).toBe(110);
            expect(progressOf(sing, "2026-12-12", [monday, saturday], before).points).toBe(140);
        });

        it("ignores the check-ins of other habits", () => {
            const otherHabit = {
                id: crypto.randomUUID(),
                habitId: crypto.randomUUID(),
                date: "2026-12-12",
            };

            expect(progressOf(sing, "2026-12-12", [otherHabit]).progress.done).toBe(0);
        });

        it("ignores the check-ins of a day the habit is not due, made before its days changed", () => {
            const weekdays = {
                id: habitId,
                name: "Piano",
                frequency: {
                    times: 1,
                    cadence: "DAILY",
                    days: ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"],
                },
            } as const;

            const { progress, points } = progressOf(weekdays, "2026-12-12", [
                checkInOn("2026-12-12"),
            ]);

            expect(progress.done).toBe(0);
            expect(points).toBe(0);
        });
    });

    describe("withCheckIn", () => {
        it("adds the check-in and counts it", () => {
            const checkIn = checkInOn("2026-12-12");

            const { progress } = withCheckIn(singing(), checkIn);

            expect(progress.checkIns).toEqual([checkIn]);
            expect(progress.done).toBe(1);
            expect(progress.completed).toBe(false);
        });

        it("completes the habit when the target is reached", () => {
            const { progress } = withCheckIn(
                singing(checkInOn("2026-12-08")),
                checkInOn("2026-12-12"),
            );

            expect(progress.done).toBe(2);
            expect(progress.completed).toBe(true);
        });

        it("ignores a check-in outside the current period", () => {
            const habit = singing();

            expect(withCheckIn(habit, checkInOn("2026-12-14"))).toBe(habit);
            expect(withCheckIn(habit, checkInOn("2026-12-06"))).toBe(habit);
        });

        it("ignores a check-in on a day the habit is not due", () => {
            const sundays: HabitProgress = {
                ...singing(),
                frequency: { times: 1, cadence: "DAILY", days: ["SUNDAY"] },
                progress: {
                    ...singing().progress,
                    periodStart: "2026-12-12",
                    periodEnd: "2026-12-12",
                },
            };

            expect(withCheckIn(sundays, checkInOn("2026-12-12"))).toBe(sundays);
        });

        it("ignores a check-in it already has", () => {
            const checkIn = checkInOn("2026-12-12");
            const habit = singing(checkIn);

            expect(withCheckIn(habit, checkIn)).toBe(habit);
        });

        it("keeps the check-ins oldest first", () => {
            const monday = checkInOn("2026-12-07");
            const saturday = checkInOn("2026-12-12");

            const { progress } = withCheckIn(singing(saturday), monday);

            expect(progress.checkIns).toEqual([monday, saturday]);
        });

        it("does not change the habit it was given", () => {
            const habit = singing();

            withCheckIn(habit, checkInOn("2026-12-12"));

            expect(habit.progress.done).toBe(0);
            expect(habit.progress.checkIns).toEqual([]);
        });
    });

    describe("withoutCheckIn", () => {
        it("removes the check-in and no longer counts it", () => {
            const monday = checkInOn("2026-12-07");
            const saturday = checkInOn("2026-12-12");

            const { progress } = withoutCheckIn(singing(monday, saturday), saturday.id);

            expect(progress.checkIns).toEqual([monday]);
            expect(progress.done).toBe(1);
            expect(progress.completed).toBe(false);
        });

        it("ignores a check-in it does not have", () => {
            const habit = singing(checkInOn("2026-12-07"));

            expect(withoutCheckIn(habit, crypto.randomUUID())).toBe(habit);
        });
    });

    describe("streak", () => {
        it("grows when a check-in completes the period", () => {
            const habit = after({ streak: 4 }, singing(checkInOn("2026-12-08")));

            expect(withCheckIn(habit, checkInOn("2026-12-12")).streak).toBe(5);
        });

        it("does not grow again with check-ins beyond the target", () => {
            const habit = after(
                { streak: 4 },
                singing(checkInOn("2026-12-07"), checkInOn("2026-12-08")),
            );

            expect(habit.streak).toBe(5);
            expect(withCheckIn(habit, checkInOn("2026-12-12")).streak).toBe(5);
        });

        it("goes back when an undo makes the period incomplete again", () => {
            const saturday = checkInOn("2026-12-12");
            const habit = after({ streak: 4 }, singing(checkInOn("2026-12-07"), saturday));

            expect(withoutCheckIn(habit, saturday.id).streak).toBe(4);
        });
    });

    describe("points", () => {
        it("grow by 10 per check-in, and 20 more once the period is completed", () => {
            const once = withCheckIn(after({ points: 200 }, singing()), checkInOn("2026-12-07"));
            const twice = withCheckIn(once, checkInOn("2026-12-12"));

            expect(once.points).toBe(210);
            expect(twice.points).toBe(240);
        });

        it("do not grow with check-ins beyond the target", () => {
            const habit = after(
                { points: 200 },
                singing(checkInOn("2026-12-07"), checkInOn("2026-12-08")),
            );

            expect(habit.points).toBe(240);
            expect(withCheckIn(habit, checkInOn("2026-12-12")).points).toBe(240);
        });

        it("go back on undo", () => {
            const saturday = checkInOn("2026-12-12");
            const habit = after({ points: 200 }, singing(checkInOn("2026-12-07"), saturday));

            expect(withoutCheckIn(habit, saturday.id).points).toBe(210);
        });
    });

    describe("check-ins and badges", () => {
        it("count each check-in, and earn a badge at once", () => {
            const habit = withCheckIn(
                after({ totalCheckIns: 9 }, singing()),
                checkInOn("2026-12-12"),
            );

            expect(habit.totalCheckIns).toBe(10);
            expect(habit.badges).toContainEqual({ kind: "CHECK_INS", goal: 10 });
        });

        it("take the badge back on undo", () => {
            const saturday = checkInOn("2026-12-12");
            const habit = after({ totalCheckIns: 9 }, singing(saturday));

            const undone = withoutCheckIn(habit, saturday.id);

            expect(undone.totalCheckIns).toBe(9);
            expect(undone.badges).not.toContainEqual({ kind: "CHECK_INS", goal: 10 });
        });

        it("grow the best streak with the streak", () => {
            const habit = after({ streak: 3, bestStreak: 3 }, singing(checkInOn("2026-12-07")));

            const completed = withCheckIn(habit, checkInOn("2026-12-12"));

            expect(completed.bestStreak).toBe(4);
            expect(completed.badges).toContainEqual({ kind: "STREAK", goal: 4 });
        });

        it("keep the best streak on undo, until the server answers", () => {
            const saturday = checkInOn("2026-12-12");
            const habit = after(
                { streak: 3, bestStreak: 3 },
                singing(checkInOn("2026-12-07"), saturday),
            );

            const undone = withoutCheckIn(habit, saturday.id);

            expect(undone.streak).toBe(3);
            expect(undone.bestStreak).toBe(4);
        });
    });

    describe("earnedBefore", () => {
        it("leaves the current period out", () => {
            const before = earned({ streak: 4, bestStreak: 6, totalCheckIns: 30, points: 200 });

            expect(earnedBefore(after(before, singing()))).toEqual(before);
            expect(
                earnedBefore(
                    after(before, singing(checkInOn("2026-12-07"), checkInOn("2026-12-08"))),
                ),
            ).toEqual(before);
        });
    });

    describe("completesPeriod", () => {
        it("is true for the check-in that reaches the target", () => {
            expect(completesPeriod(singing(checkInOn("2026-12-07")))).toBe(true);
        });

        it("is false for a check-in still short of the target", () => {
            expect(completesPeriod(singing())).toBe(false);
        });

        it("is false once the target is reached: the period is completed once", () => {
            expect(completesPeriod(singing(checkInOn("2026-12-07"), checkInOn("2026-12-08")))).toBe(
                false,
            );
        });
    });

    describe("lastCheckInOn", () => {
        it("is the most recent check-in of that day", () => {
            const first = checkInOn("2026-12-12");
            const second = checkInOn("2026-12-12");

            expect(
                lastCheckInOn(singing(checkInOn("2026-12-07"), first, second), "2026-12-12"),
            ).toBe(second);
        });

        it("is never a check-in of another day of the period", () => {
            const monday = checkInOn("2026-12-07");
            const saturday = checkInOn("2026-12-12");

            expect(lastCheckInOn(singing(monday, saturday), "2026-12-07")).toBe(monday);
            expect(lastCheckInOn(singing(monday, saturday), "2026-12-10")).toBeUndefined();
        });

        it("is undefined without check-ins", () => {
            expect(lastCheckInOn(singing(), "2026-12-12")).toBeUndefined();
        });
    });

    describe("isDoneOn", () => {
        it("is true for a weekly habit on a day it was checked in, before its week is complete", () => {
            const habit = singing(checkInOn("2026-12-07"));

            expect(habit.progress.completed).toBe(false);
            expect(isDoneOn(habit, "2026-12-07")).toBe(true);
            expect(isDoneOn(habit, "2026-12-08")).toBe(false);
        });

        it("is true for a daily habit once its day is complete, not at its first check-in", () => {
            expect(isDoneOn(dailyHabit("Drink water", 1, 3), TEST_DAY)).toBe(false);
            expect(isDoneOn(dailyHabit("Drink water", 3, 3), TEST_DAY)).toBe(true);
        });
    });
});
