package io.github.myracodes.habits.habit.application.port;

import io.github.myracodes.habits.habit.domain.Preferences;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.Optional;

/** Port: what the use cases need to store the preferences of each user, who has one set at most. */
public interface PreferencesRepository {

    /** Empty when the user has not chosen anything yet. */
    Optional<Preferences> findByOwner(UserId owner);

    /** Stores the user's preferences, or replaces them. */
    void save(UserId owner, Preferences preferences);

    /** Does nothing if the user has none. */
    void deleteByOwner(UserId owner);

}
