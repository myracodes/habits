import { moved, nextPosition } from "./categories";
import { Category } from "./habit";

describe("categories", () => {
    function category(name: string, position: number): Category {
        return { id: crypto.randomUUID(), name, colour: "MINT", position };
    }

    const health = category("Health", 0);
    const leisure = category("Leisure", 1);
    const home = category("Home", 2);

    describe("nextPosition", () => {
        it("puts a new category after the others", () => {
            expect(nextPosition([])).toBe(0);
            expect(nextPosition([health, category("Work", 7)])).toBe(8);
        });
    });

    describe("moved", () => {
        it("swaps a category with the one before or after it", () => {
            expect(moved([health, leisure, home], leisure.id, -1)).toEqual([
                { ...leisure, position: 0 },
                { ...health, position: 1 },
            ]);
            expect(moved([health, leisure, home], leisure.id, 1)).toEqual([
                { ...home, position: 1 },
                { ...leisure, position: 2 },
            ]);
        });

        it("gives every category its rank, when positions have gaps or are shared", () => {
            const gaps = [category("Health", 3), category("Leisure", 3), category("Home", 9)];

            expect(
                moved(gaps, gaps[2].id, -1).map(({ name, position }) => [name, position]),
            ).toEqual([
                ["Health", 0],
                ["Home", 1],
                ["Leisure", 2],
            ]);
        });

        it("moves nothing beyond the first or the last one", () => {
            expect(moved([health, leisure], health.id, -1)).toEqual([]);
            expect(moved([health, leisure], leisure.id, 1)).toEqual([]);
            expect(moved([health, leisure], crypto.randomUUID(), 1)).toEqual([]);
        });
    });
});
