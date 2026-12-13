import { CheckIn, HabitProgress } from "./habit";
import {
    lastCheckIn,
    progressOf,
    streakBefore,
    withCheckIn,
    withoutCheckIn,
} from "./habit-progress";

describe("habit progress on the phone", () => {
    const habitId = "0b9e2a3c-6f1d-4a8e-9c2b-1f2e3d4c5b6a";

    function checkInOn(date: string): CheckIn {
        return { id: crypto.randomUUID(), habitId, date };
    }

    /** "Sing" twice a week, in the week from Monday 7 to Sunday 13 December 2026, with no streak before. */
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
        };
    }

    /** The habit after `weeks` weeks in a row completed before the current one. */
    function after(weeks: number, habit: HabitProgress): HabitProgress {
        return { ...habit, streak: habit.streak + weeks };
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

            expect(progressOf(sing, "2026-12-12", [monday], 3).streak).toBe(3);
            expect(progressOf(sing, "2026-12-12", [monday, saturday], 3).streak).toBe(4);
            expect(progressOf(sing, "2026-12-12", [monday, saturday]).streak).toBe(1);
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
            const habit = after(4, singing(checkInOn("2026-12-08")));

            expect(withCheckIn(habit, checkInOn("2026-12-12")).streak).toBe(5);
        });

        it("does not grow again with check-ins beyond the target", () => {
            const habit = after(4, singing(checkInOn("2026-12-07"), checkInOn("2026-12-08")));

            expect(habit.streak).toBe(5);
            expect(withCheckIn(habit, checkInOn("2026-12-12")).streak).toBe(5);
        });

        it("goes back when an undo makes the period incomplete again", () => {
            const saturday = checkInOn("2026-12-12");
            const habit = after(4, singing(checkInOn("2026-12-07"), saturday));

            expect(withoutCheckIn(habit, saturday.id).streak).toBe(4);
        });

        it("before the current period leaves the current one out", () => {
            expect(streakBefore(after(4, singing()))).toBe(4);
            expect(
                streakBefore(after(4, singing(checkInOn("2026-12-07"), checkInOn("2026-12-08")))),
            ).toBe(4);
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
