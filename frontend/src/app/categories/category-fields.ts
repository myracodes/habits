import { Component, input } from "@angular/core";
import { FieldTree, FormField, maxLength, schema, validate } from "@angular/forms/signals";
import { CATEGORY_COLOURS } from "../habits/categories";
import { Category, CategoryColour } from "../habits/habit";
import { COLOUR_NAMES } from "../habits/habit-labels";

/** What the user types and chooses for a category, before it is saved. */
export interface CategoryModel {
    name: string;
    colour: CategoryColour;
}

/** The same limit as the backend (Category.MAX_NAME_LENGTH). */
const MAX_NAME_LENGTH = 50;

/** The same rules as the backend's domain, checked here to answer at once. */
export const categoryRules = schema<CategoryModel>((category) => {
    validate(category.name, ({ value }) =>
        value().trim() === ""
            ? { kind: "blank", message: "Donne un nom à ta catégorie." }
            : undefined,
    );
    maxLength(category.name, MAX_NAME_LENGTH, {
        message: `${MAX_NAME_LENGTH} caractères au maximum.`,
    });
});

/** A category to fill in, with a colour none of these has yet, if any is left. */
export function emptyCategory(categories: readonly Category[]): CategoryModel {
    const taken = categories.map(({ colour }) => colour);
    const colour = CATEGORY_COLOURS.find((each) => !taken.includes(each)) ?? CATEGORY_COLOURS[0];
    return { name: "", colour };
}

/**
 * The fields of a category, its name and its colour: in its own form, and in the habit's form, which
 * can create one. The form that holds them gives them their rules (categoryRules).
 */
@Component({
    selector: "app-category-fields",
    imports: [FormField],
    templateUrl: "./category-fields.html",
    styleUrl: "./category-fields.scss",
})
export class CategoryFields {
    /** The part of the form about the category. */
    readonly fields = input.required<FieldTree<CategoryModel>>();

    protected readonly colours = CATEGORY_COLOURS;
    protected readonly colourNames = COLOUR_NAMES;
}
