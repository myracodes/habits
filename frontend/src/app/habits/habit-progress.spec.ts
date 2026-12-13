import { pointsFor } from "./experience";
import { CheckIn, HabitProgress } from "./habit";
import {
    EarnedBefore,
    earnedBefore,
    lastCheckIn,
    progressOf,
    withCheckIn,
    withoutCheckIn,
} from "./habit-progress";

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
            points: pointsFor(checkIns.length, 2),
        };
    }

    /** The habit after earning a streak or points before its current period. */
    function after({ streak = 0, points = 0 }: Partial<EarnedBefore>, habit: HabitProgress) {
        return { ...habit, streak: habit.streak + streak, points: habit.points + points };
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

            const before = { streak: 3, points: 100 };

            expect(progressOf(sing, "2026-12-12", [monday], before).streak).toBe(3);
            expect(progressOf(sing, "2026-12-12", [monday, saturday], before).streak).toBe(4);
            expect(progressOf(sing, "2026-12-12", [monday, saturday]).streak).toBe(1);
        });

        it("adds the points of the current period to the points before it", () => {
            const monday = checkInOn("2026-12-07");
            const saturday = checkInOn("2026-12-12");
            const before = { streak: 3, points: 100 };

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

    describe("earnedBefore", () => {
        it("leaves the current period out", () => {
            const before = { streak: 4, points: 200 };

            expect(earnedBefore(after(before, singing()))).toEqual(before);
            expect(
                earnedBefore(
                    after(before, singing(checkInOn("2026-12-07"), checkInOn("2026-12-08"))),
                ),
            ).toEqual(before);
        });
    });

    describe("lastCheckIn", () => {
        it("is the most recent check-in of the period", () => {
            const saturday = checkInOn("2026-12-12");

            expect(lastCheckIn(singing(checkInOn("2026-12-07"), saturday))).toBe(saturday);
        });

        it("is undefined without check-ins", () => {
            expect(lastCheckIn(singing())).toBeUndefined();
        });
    });
});
