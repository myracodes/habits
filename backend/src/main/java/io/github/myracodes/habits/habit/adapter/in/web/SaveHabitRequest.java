package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.CategoryId;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.Optional;
import java.util.UUID;

/**
 * Body of {@code PUT /api/habits/{habitId}}.
 * Only checks that the fields are present: the domain checks the business rules (e.g. a blank name).
 *
 * @param categoryId optional: without it, the habit is in no category, as in an app older than categories
 */
public record SaveHabitRequest(@NotNull String name, @NotNull @Valid FrequencyDto frequency, UUID categoryId) {

    Optional<CategoryId> category() {
        return Optional.ofNullable(categoryId).map(CategoryId::new);
    }

}
