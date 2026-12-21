import { categoriesOf, dayOverview } from "./day-overview";
import { applyChange, Change } from "./changes";
import { Category, CheckIn, DayOverview, Habit } from "./habit";
import { progressOf } from "./habit-progress";

describe("applyChange", () => {
    const day = "2026-12-12";
    const water: Habit = {
        id: crypto.randomUUID(),
        name: "Drink water",
        frequency: { times: 3, cadence: "DAILY" },
    };
    const morning: CheckIn = { id: crypto.randomUUID(), habitId: water.id, date: day };
    const health: Category = {
        id: crypto.randomUUID(),
        name: "Health",
        colour: "MINT",
        position: 0,
    };
    const leisure: Category = {
        id: crypto.randomUUID(),
        name: "Leisure",
        colour: "ROSE",
        position: 1,
    };

    function overviewWith(...checkIns: CheckIn[]): DayOverview {
        return dayOverview(day, [progressOf(water, day, checkIns)]);
    }

    function categoryNames(overview: DayOverview): string[] {
        return categoriesOf(overview).map(({ name }) => name);
    }

    function progress(overview: DayOverview): number {
        return overview.habits[0].progress.done;
    }

    it("adds a check-in", () => {
        expect(progress(applyChange(overviewWith(), { type: "checkIn", checkIn: morning }))).toBe(
            1,
        );
    });

    it("adds the points of a check-in to the experience at once", () => {
        const overview = applyChange(overviewWith(), { type: "checkIn", checkIn: morning });

        expect(overview.experience.points).toBe(10);
    });

    it("removes an undone check-in", () => {
        expect(
            progress(applyChange(overviewWith(morning), { type: "undoCheckIn", checkIn: morning })),
        ).toBe(0);
    });

    it("adds or updates a saved habit", () => {
        const sing: Habit = {
            id: crypto.randomUUID(),
            name: "Sing",
            frequency: { times: 1, cadence: "WEEKLY" },
        };

        const overview = applyChange(overviewWith(), { type: "saveHabit", habit: sing });

        expect(overview.habits.map(({ name }) => name)).toEqual(["Drink water", "Sing"]);
    });

    it("removes a deleted habit", () => {
        expect(
            applyChange(overviewWith(), { type: "deleteHabit", habitId: water.id }).habits,
        ).toEqual([]);
    });

    it("keeps the category of a saved habit", () => {
        const overview = applyChange(overviewWith(), {
            type: "saveHabit",
            habit: { ...water, categoryId: health.id },
        });

        expect(overview.habits[0].categoryId).toBe(health.id);
    });

    it("adds a saved category in its place, or moves it", () => {
        const withLeisure = applyChange(overviewWith(), {
            type: "saveCategory",
            category: leisure,
        });
        const withBoth = applyChange(withLeisure, { type: "saveCategory", category: health });

        expect(categoryNames(withBoth)).toEqual(["Health", "Leisure"]);

        const moved = applyChange(withBoth, {
            type: "saveCategory",
            category: { ...health, position: 2 },
        });
        expect(categoryNames(moved)).toEqual(["Leisure", "Health"]);
    });

    it("sorts the categories in the same place by name, like the server", () => {
        const overview = [{ ...leisure, position: 0 }, health].reduce<DayOverview>(
            (current, category) => applyChange(current, { type: "saveCategory", category }),
            overviewWith(),
        );

        expect(categoryNames(overview)).toEqual(["Health", "Leisure"]);
    });

    it("removes a deleted category, and keeps its habits in none", () => {
        const inHealth = applyChange(
            applyChange(overviewWith(), { type: "saveCategory", category: health }),
            { type: "saveHabit", habit: { ...water, categoryId: health.id } },
        );

        const overview = applyChange(inHealth, { type: "deleteCategory", categoryId: health.id });

        expect(categoriesOf(overview)).toEqual([]);
        expect(overview.habits.map(({ name, categoryId }) => [name, categoryId])).toEqual([
            ["Drink water", null],
        ]);
    });

    it("archives a habit after a day, and keeps that day when it is archived again", () => {
        const once = applyChange(overviewWith(), { type: "archiveHabit", habitId: water.id, day });
        const again = applyChange(once, {
            type: "archiveHabit",
            habitId: water.id,
            day: "2026-12-13",
        });

        expect(once.habits[0].archivedOn).toBe(day);
        expect(again.habits[0].archivedOn).toBe(day);
    });

    it("restores an archived habit, and keeps its points", () => {
        const archived = applyChange(overviewWith(morning), {
            type: "archiveHabit",
            habitId: water.id,
            day,
        });

        const overview = applyChange(archived, { type: "restoreHabit", habitId: water.id });

        expect(overview.habits[0].archivedOn).toBeNull();
        expect(archived.experience).toEqual(overviewWith(morning).experience);
    });

    it("keeps the archive of a saved habit, as the server does", () => {
        const archived = applyChange(overviewWith(), {
            type: "archiveHabit",
            habitId: water.id,
            day,
        });

        const overview = applyChange(archived, {
            type: "saveHabit",
            habit: { ...water, name: "Water" },
        });

        expect(overview.habits[0].archivedOn).toBe(day);
    });

    it.each<Change>([
        { type: "checkIn", checkIn: morning },
        { type: "undoCheckIn", checkIn: morning },
        { type: "saveHabit", habit: { ...water, name: "Water" } },
        { type: "deleteHabit", habitId: water.id },
        { type: "archiveHabit", habitId: water.id, day },
        { type: "restoreHabit", habitId: water.id },
    ])("keeps the categories when $type changes the habits", (change) => {
        const overview = dayOverview(day, [progressOf(water, day, [morning])], [health, leisure]);

        expect(categoriesOf(applyChange(overview, change))).toEqual([health, leisure]);
    });

    it("reads no category in an overview saved before categories existed", () => {
        const { categories: _, ...saved } = overviewWith();

        const overview = applyChange(saved, { type: "checkIn", checkIn: morning });

        expect(categoriesOf(saved)).toEqual([]);
        expect(overview.categories).toEqual([]);
    });

    // The server may already have a change whose answer was lost: applying it again must not count it twice.
    it.each<Change>([
        { type: "checkIn", checkIn: morning },
        { type: "undoCheckIn", checkIn: morning },
        { type: "saveHabit", habit: { ...water, name: "Water" } },
        { type: "deleteHabit", habitId: water.id },
        { type: "archiveHabit", habitId: water.id, day },
        { type: "restoreHabit", habitId: water.id },
        { type: "saveCategory", category: health },
        { type: "deleteCategory", categoryId: health.id },
    ])("gives the same result when $type is applied twice", (change) => {
        const once = applyChange(overviewWith(morning), change);

        expect(applyChange(once, change)).toEqual(once);
    });
});
