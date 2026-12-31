package io.github.myracodes.habits.habit.domain;

import java.util.Objects;
import java.util.UUID;

/** Identifier of a pause: a dedicated type, like {@link HabitId}, so that ids cannot be mixed up. */
public record PauseId(UUID value) {

    public PauseId {
        Objects.requireNonNull(value, "value must not be null");
    }

    public static PauseId newId() {
        return new PauseId(UUID.randomUUID());
    }

}
