import { Component, computed, inject, input, linkedSignal, OnInit, untracked } from "@angular/core";
import { form, FormRoot } from "@angular/forms/signals";
import { Router, RouterLink } from "@angular/router";
import { nextPosition } from "../habits/categories";
import { HabitStore } from "../habits/habit-store";
import { CategoryFields, CategoryModel, categoryRules, emptyCategory } from "./category-fields";

/** Creates a category (/categories/new), or edits or deletes one (/categories/{categoryId}). */
@Component({
    selector: "app-category-form-page",
    imports: [CategoryFields, FormRoot, RouterLink],
    templateUrl: "./category-form-page.html",
    styleUrl: "./category-form-page.scss",
})
export class CategoryFormPage implements OnInit {
    protected readonly store = inject(HabitStore);
    private readonly router = inject(Router);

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

    /** Empty for a new category; filled with the category once it is known. */
    protected readonly model = linkedSignal<CategoryModel>(() => {
        const category = this.categoryToEdit();
        return category === undefined
            ? // Read once, untracked: new data must not empty what is being typed.
              emptyCategory(untracked(this.store.categories))
            : { name: category.name, colour: category.colour };
    });

    /** "loading" and "missing": the category of the address is not known on the phone. */
    protected readonly view = computed(() => {
        if (this.categoryId() === undefined || this.existing() !== undefined) {
            return "form";
        }
        return this.store.refreshState() === "loading" ? "loading" : "missing";
    });

    protected readonly categoryForm = form(this.model, categoryRules, {
        // Called by [formRoot] on submit, only when the form is valid.
        submission: { action: () => this.save() },
    });

    ngOnInit(): void {
        // Opened from its address: the categories may not be known on the phone yet.
        if (this.view() !== "form") {
            void this.store.refresh();
        }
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
