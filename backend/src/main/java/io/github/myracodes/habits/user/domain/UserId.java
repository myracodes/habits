package io.github.myracodes.habits.user.domain;

import java.util.Objects;
import java.util.UUID;

/**
 * Identifier of a user: the id of their Supabase account, given by the sign-in token.
 * Each habit belongs to one user, who is the only one to see and change it.
 */
public record UserId(UUID value) {

    public UserId {
        Objects.requireNonNull(value, "value must not be null");
    }

}
