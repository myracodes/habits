package io.github.myracodes.habits.habit.domain;

import java.util.Objects;
import java.util.UUID;

/**
 * Identifier of a habit. A dedicated type, rather than a bare UUID,
 * so that a habit id cannot be mixed up with another kind of id.
 */
public record HabitId(UUID value) {

    public HabitId {
        Objects.requireNonNull(value, "value must not be null");
    }

    public static HabitId newId() {
        return new HabitId(UUID.randomUUID());
    }

}
