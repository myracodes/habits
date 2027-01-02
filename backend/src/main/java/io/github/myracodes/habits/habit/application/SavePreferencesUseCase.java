package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.PreferencesRepository;
import io.github.myracodes.habits.habit.domain.Preferences;
import io.github.myracodes.habits.user.domain.UserId;

/**
 * Keeps how the user likes the app to look. They have a single set of preferences, found with their own
 * id: no id to choose, and nobody else's to protect. Idempotent: the last ones saved replace the others.
 */
public class SavePreferencesUseCase {

    private final PreferencesRepository preferences;

    public SavePreferencesUseCase(PreferencesRepository preferences) {
        this.preferences = preferences;
    }

    public void save(UserId user, Preferences chosen) {
        preferences.save(user, chosen);
    }

}
