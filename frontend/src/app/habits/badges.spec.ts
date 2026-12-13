import { badgeCount, earnedBadges, nextBadges } from "./badges";
import { dailyHabit } from "./testing";

// The same cases as the backend's BadgeTest.
describe("earnedBadges", () => {
    it("earns nothing without check-ins", () => {
        expect(earnedBadges("DAILY", 0, 0)).toEqual([]);
    });

    it("earns a streak badge for each goal the best streak reached", () => {
        expect(earnedBadges("DAILY", 45, 0)).toEqual([
            { kind: "STREAK", goal: 7 },
            { kind: "STREAK", goal: 30 },
        ]);
    });

    it("earns a check-in badge for each goal reached, after the streaks", () => {
        expect(earnedBadges("DAILY", 7, 100)).toEqual([
            { kind: "STREAK", goal: 7 },
            { kind: "CHECK_INS", goal: 1 },
            { kind: "CHECK_INS", goal: 10 },
            { kind: "CHECK_INS", goal: 50 },
            { kind: "CHECK_INS", goal: 100 },
        ]);
    });

    it.each([
        ["DAILY", [7, 30, 100, 365]],
        ["WEEKLY", [4, 12, 26, 52]],
        ["MONTHLY", [3, 6, 12, 24]],
    ] as const)("sets streak goals for %s habits", (cadence, goals) => {
        expect(earnedBadges(cadence, 1000, 0).map(({ goal }) => goal)).toEqual(goals);
        expect(earnedBadges(cadence, goals[0] - 1, 0)).toEqual([]);
    });
});

describe("nextBadges", () => {
    it("gives the next goal of each kind, with the current streak and the check-ins", () => {
        const habit = {
            ...dailyHabit("Piano", 1, 1),
            streak: 12,
            bestStreak: 20,
            totalCheckIns: 62,
        };

        expect(nextBadges(habit)).toEqual([
            { badge: { kind: "STREAK", goal: 30 }, reached: 12 },
            { badge: { kind: "CHECK_INS", goal: 100 }, reached: 62 },
        ]);
    });

    it("gives the goal after one just reached", () => {
        const habit = {
            ...dailyHabit("Piano", 1, 1),
            streak: 7,
            bestStreak: 7,
            totalCheckIns: 10,
        };

        expect(nextBadges(habit)).toEqual([
            { badge: { kind: "STREAK", goal: 30 }, reached: 7 },
            { badge: { kind: "CHECK_INS", goal: 50 }, reached: 10 },
        ]);
    });

    it("gives nothing more once every goal of a kind is reached", () => {
        const habit = {
            ...dailyHabit("Piano", 1, 1),
            streak: 400,
            bestStreak: 400,
            totalCheckIns: 400,
        };

        expect(nextBadges(habit)).toEqual([
            { badge: { kind: "CHECK_INS", goal: 500 }, reached: 400 },
        ]);
    });
});

describe("badgeCount", () => {
    it("adds up the badges of the habits", () => {
        // A completed day: the first check-in badge.
        expect(badgeCount([dailyHabit("Piano", 1, 1), dailyHabit("Read", 0, 1)])).toBe(1);
    });
});
