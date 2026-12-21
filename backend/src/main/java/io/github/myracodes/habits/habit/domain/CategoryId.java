package io.github.myracodes.habits.habit.domain;

import java.util.Objects;
import java.util.UUID;

/** Identifier of a category: a dedicated type, like {@link HabitId}, so that ids cannot be mixed up. */
public record CategoryId(UUID value) {

    public CategoryId {
        Objects.requireNonNull(value, "value must not be null");
    }

    public static CategoryId newId() {
        return new CategoryId(UUID.randomUUID());
    }

}
