package io.github.myracodes.habits.habit.adapter.in.web;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/**
 * Body of {@code PUT /api/habits/{habitId}}.
 * Only checks that the fields are present: the domain checks the business rules (e.g. a blank name).
 */
public record SaveHabitRequest(@NotNull String name, @NotNull @Valid FrequencyDto frequency) {
}
