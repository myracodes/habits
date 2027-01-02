package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.Preferences;
import jakarta.validation.constraints.NotNull;

/**
 * The user's preferences, the same in requests and responses.
 *
 * @param badgesShown a {@code Boolean}, which may be null, rather than a {@code boolean}: left out of a
 *     request, it is refused instead of being read as false
 */
public record PreferencesDto(@NotNull Boolean badgesShown) {

    static PreferencesDto from(Preferences preferences) {
        return new PreferencesDto(preferences.badgesShown());
    }

    Preferences toDomain() {
        return new Preferences(badgesShown);
    }

}
