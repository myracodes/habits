package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.CategoryColour;
import jakarta.validation.constraints.NotNull;

/**
 * Body of {@code PUT /api/categories/{categoryId}}.
 * Only checks that the fields are present: the domain checks the business rules (e.g. a blank name).
 * An unknown colour is refused when the JSON is read, with 400.
 */
public record SaveCategoryRequest(@NotNull String name, @NotNull CategoryColour colour, @NotNull Integer position) {
}
