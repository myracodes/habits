import { Cadence, HabitProgress } from "./habit";
import {
    badgeLabel,
    completedLabel,
    frequencyLabel,
    progressLabel,
    streakLabel,
} from "./habit-labels";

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
        bestStreak: streak,
        totalCheckIns: done,
        points: 0,
        badges: [],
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

describe("completedLabel", () => {
    it("names the habit and the period completed", () => {
        expect(completedLabel(habit(3, 3, "DAILY"))).toBe("Drink water: done today!");
        expect(completedLabel(habit(2, 2, "WEEKLY"))).toBe("Drink water: done this week!");
        expect(completedLabel(habit(1, 1, "MONTHLY"))).toBe("Drink water: done this month!");
    });
});

describe("streakLabel", () => {
    it("counts the periods in a row", () => {
        expect(streakLabel(habit(1, 1, "DAILY", 5))).toBe("5 days in a row");
        expect(streakLabel(habit(0, 1, "WEEKLY", 1))).toBe("1 week in a row");
        expect(streakLabel(habit(0, 2, "MONTHLY", 2))).toBe("2 months in a row");
    });
});

describe("badgeLabel", () => {
    it("names streak badges after the periods of the habit", () => {
        expect(badgeLabel({ kind: "STREAK", goal: 7 }, "DAILY")).toBe("7 days in a row");
        expect(badgeLabel({ kind: "STREAK", goal: 52 }, "WEEKLY")).toBe("52 weeks in a row");
    });

    it("names check-in badges after their number", () => {
        expect(badgeLabel({ kind: "CHECK_INS", goal: 1 }, "DAILY")).toBe("First check-in");
        expect(badgeLabel({ kind: "CHECK_INS", goal: 100 }, "MONTHLY")).toBe("100 times");
        expect(badgeLabel({ kind: "CHECK_INS", goal: 1000 }, "DAILY")).toBe("1,000 times");
    });
});
