import { experienceOf, pointsFor } from "./experience";

// The same cases as the backend's ExperienceTest.
describe("pointsFor", () => {
    it.each([
        ["nothing without a check-in", 0, 3, 0],
        ["10 points per check-in", 2, 3, 20],
        ["20 more once the target is reached", 3, 3, 50],
        ["nothing more beyond the target", 5, 3, 50],
        ["a single check-in can reach the target", 1, 1, 30],
    ])("%s", (_, done, target, points) => {
        expect(pointsFor(done, target)).toBe(points);
    });
});

describe("experienceOf", () => {
    it.each([
        [0, 1, 0, 100],
        [99, 1, 0, 100],
        [100, 2, 100, 300],
        [299, 2, 100, 300],
        [300, 3, 300, 600],
        [600, 4, 600, 1000],
        [1000, 5, 1000, 1500],
    ])("%i points give level %i", (points, level, levelStart, nextLevelStart) => {
        expect(experienceOf(points)).toEqual({ points, level, levelStart, nextLevelStart });
    });
});
