import { Experience } from "./habit";

// The same rules as the backend's Experience, to show the points of a check-in before the server answers.

const POINTS_PER_CHECK_IN = 10;
const POINTS_PER_COMPLETED_PERIOD = 20;
const MORE_POINTS_PER_LEVEL = 100;

/** Points earned over one period, with `done` check-ins out of a `target`: nothing more beyond the target. */
export function pointsFor(done: number, target: number): number {
    const bonus = done >= target ? POINTS_PER_COMPLETED_PERIOD : 0;
    return Math.min(done, target) * POINTS_PER_CHECK_IN + bonus;
}

/** The level the points give: level 2 starts at 100 points, level 3 at 300, level 4 at 600. */
export function experienceOf(points: number): Experience {
    let level = 1;
    while (pointsToReach(level + 1) <= points) {
        level++;
    }
    return {
        points,
        level,
        levelStart: pointsToReach(level),
        nextLevelStart: pointsToReach(level + 1),
    };
}

// 100 + 200 + ... for each level before: 0 for level 1, 100 for level 2, 300 for level 3.
function pointsToReach(level: number): number {
    return (MORE_POINTS_PER_LEVEL * level * (level - 1)) / 2;
}
