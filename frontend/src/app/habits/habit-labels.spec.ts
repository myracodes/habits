import { Cadence, HabitProgress } from "./habit";
import { frequencyLabel, progressLabel, streakLabel } from "./habit-labels";

describe("frequencyLabel", () => {
    it.each([
        [1, "DAILY", "Every day"],
        [1, "WEEKLY", "Every week"],
        [1, "MONTHLY", "Every month"],
        [2, "WEEKLY", "Twice a week"],
        [3, "DAILY", "3 times a day"],
        [10, "MONTHLY", "10 times a month"],
    ] as const)("describes %i time(s) per %s as %j", (times, cadence, label) => {
        expect(frequencyLabel({ times, cadence })).toBe(label);
    });
});

function habit(done: number, target: number, cadence: Cadence, streak = 0): HabitProgress {
    return {
        id: "0b9e2a3c-6f1d-4a8e-9c2b-1f2e3d4c5b6a",
        name: "Drink water",
        frequency: { times: target, cadence },
        progress: {
            done,
            target,
            completed: done >= target,
            periodStart: "2026-12-07",
            periodEnd: "2026-12-13",
            checkIns: [],
        },
        streak,
        points: 0,
    };
}

describe("progressLabel", () => {
    it("counts the check-ins of the current period", () => {
        expect(progressLabel(habit(2, 3, "DAILY"))).toBe("2 of 3 today");
        expect(progressLabel(habit(0, 1, "WEEKLY"))).toBe("0 of 1 this week");
        expect(progressLabel(habit(1, 4, "MONTHLY"))).toBe("1 of 4 this month");
    });

    it("shows check-ins beyond the target", () => {
        expect(progressLabel(habit(4, 3, "DAILY"))).toBe("4 of 3 today");
    });
});

describe("streakLabel", () => {
    it("counts the periods in a row", () => {
        expect(streakLabel(habit(1, 1, "DAILY", 5))).toBe("5 days in a row");
        expect(streakLabel(habit(0, 1, "WEEKLY", 1))).toBe("1 week in a row");
        expect(streakLabel(habit(0, 2, "MONTHLY", 2))).toBe("2 months in a row");
    });
});
