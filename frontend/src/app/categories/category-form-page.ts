import { Component, computed, inject, input, linkedSignal, OnInit } from "@angular/core";
import { form, FormField, FormRoot, maxLength, validate } from "@angular/forms/signals";
import { Router, RouterLink } from "@angular/router";
import { CATEGORY_COLOURS, nextPosition } from "../habits/categories";
import { CategoryColour } from "../habits/habit";
import { COLOUR_NAMES } from "../habits/habit-labels";
import { HabitStore } from "../habits/habit-store";
import { PageActions } from "../shared/page-actions";

/** What the form edits: a category's fields, before they are saved. */
interface CategoryFormModel {
    name: string;
    colour: CategoryColour;
}

/** The same limit as the backend (Category.MAX_NAME_LENGTH). */
const MAX_NAME_LENGTH = 50;

/** Creates a category (/categories/new), or edits or deletes one (/categories/{categoryId}). */
@Component({
    selector: "app-category-form-page",
    imports: [FormField, FormRoot, RouterLink, PageActions],
    templateUrl: "./category-form-page.html",
    styleUrl: "./category-form-page.scss",
})
export class CategoryFormPage implements OnInit {
    protected readonly store = inject(HabitStore);
    private readonly router = inject(Router);

    protected readonly colours = CATEGORY_COLOURS;
    protected readonly colourNames = COLOUR_NAMES;

    /** The id in the address, given by the router. Undefined for a new category. */
    readonly categoryId = input<string>();

    /** Chosen once: saving twice must not create two categories. */
    private readonly newCategoryId = crypto.randomUUID();

    /** The category being edited, as known on the phone. */
    protected readonly existing = computed(() => {
        const categoryId = this.categoryId();
        return categoryId === undefined ? undefined : this.store.category(categoryId);
    });

    /** Changes only when another category is found: what is being typed is kept. */
    private readonly categoryToEdit = computed(() => this.existing(), {
        equal: (first, second) => first?.id === second?.id,
    });

    /** Empty for a new category, with a colour no other category has yet, if any is left. */
    protected readonly model = linkedSignal<CategoryFormModel>(() => {
        const category = this.categoryToEdit();
        if (category !== undefined) {
            return { name: category.name, colour: category.colour };
        }
        const taken = this.store.categories().map(({ colour }) => colour);
        const colour =
            CATEGORY_COLOURS.find((each) => !taken.includes(each)) ?? CATEGORY_COLOURS[0];
        return { name: "", colour };
    });

    /** "loading" and "missing": the category of the address is not known on the phone. */
    protected readonly view = computed(() => {
        if (this.categoryId() === undefined || this.existing() !== undefined) {
            return "form";
        }
        return this.store.refreshState() === "loading" ? "loading" : "missing";
    });

    // The same rules as the backend's domain, checked here to answer at once.
    protected readonly categoryForm = form(
        this.model,
        (category) => {
            validate(category.name, ({ value }) =>
                value().trim() === ""
                    ? { kind: "blank", message: "Donne un nom à ta catégorie." }
                    : undefined,
            );
            maxLength(category.name, MAX_NAME_LENGTH, {
                message: `${MAX_NAME_LENGTH} caractères au maximum.`,
            });
        },
        // Called by [formRoot] on submit, only when the form is valid.
        { submission: { action: () => this.save() } },
    );

    ngOnInit(): void {
        // Opened from its address: the categories may not be known on the phone yet.
        if (this.view() !== "form") {
            void this.store.refresh();
        }
    }

    protected chooseColour(colour: CategoryColour): void {
        this.categoryForm.colour().value.set(colour);
    }

    protected async delete(): Promise<void> {
        const categoryId = this.categoryId();
        const question = `Supprimer «\u00a0${this.model().name}\u00a0»\u00a0? Ses habitudes restent, sans catégorie.`;
        if (categoryId === undefined || !confirm(question)) {
            return;
        }
        // Leaves the page first: without its category, it would say it could not be loaded.
        await this.router.navigateByUrl("/settings/categories");
        this.store.deleteCategory(categoryId);
    }

    /** Saved on the phone and shown at once; the outbox sends it to the server. */
    private async save(): Promise<void> {
        const { name, colour } = this.model();
        const existing = this.existing();
        this.store.saveCategory({
            id: existing?.id ?? this.newCategoryId,
            name: name.trim(),
            colour,
            position: existing?.position ?? nextPosition(this.store.categories()),
        });
        await this.router.navigateByUrl("/settings/categories");
    }
}
