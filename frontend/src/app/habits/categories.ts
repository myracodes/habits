import { Category, CategoryColour, Habit } from "./habit";

// The rules of the categories: their colours, their order, and the habits they group.

/** The colours to choose from, in the order of the rainbow of the theme. */
export const CATEGORY_COLOURS: readonly CategoryColour[] = [
    "LEMON",
    "PEACH",
    "ROSE",
    "ORCHID",
    "PERIWINKLE",
    "BLUE",
    "SKY",
    "MINT",
];

/** The place of a new category: after the others. */
export function nextPosition(categories: readonly Category[]): number {
    return Math.max(-1, ...categories.map(({ position }) => position)) + 1;
}

/**
 * The categories to save when one moves up (-1) or down (+1) among the others, given in their order:
 * every category gets its rank as position, and only those whose position changes are returned.
 * None when it cannot go further.
 */
export function moved(
    categories: readonly Category[],
    categoryId: string,
    offset: -1 | 1,
): Category[] {
    const from = categories.findIndex(({ id }) => id === categoryId);
    const to = from + offset;
    if (from === -1 || to < 0 || to >= categories.length) {
        return [];
    }
    const order = [...categories];
    [order[from], order[to]] = [order[to], order[from]];
    return order
        .map((category, position) => ({ ...category, position }))
        .filter(
            (category) =>
                category.position !== categories.find(({ id }) => id === category.id)?.position,
        );
}

/** The habits of a category. Without one: those in none, or in a category that is not known. */
export interface CategoryGroup<T extends Habit> {
    readonly category: Category | undefined;
    readonly habits: readonly T[];
}

/**
 * The habits grouped by category, in the order of the categories given; the habits without a
 * category come last. Within a group, the habits keep their order. No group is empty.
 */
export function groupedByCategory<T extends Habit>(
    habits: readonly T[],
    categories: readonly Category[],
): CategoryGroup<T>[] {
    const categoryOf = (habit: T) => categories.find(({ id }) => id === habit.categoryId);
    return [...categories, undefined]
        .map((category) => ({
            category,
            habits: habits.filter((habit) => categoryOf(habit) === category),
        }))
        .filter((group) => group.habits.length > 0);
}
