package io.github.myracodes.habits.habit.adapter.out.memory;

import io.github.myracodes.habits.habit.application.port.PreferencesRepository;
import io.github.myracodes.habits.habit.domain.Preferences;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/**
 * Test adapter for the {@link PreferencesRepository} port that keeps preferences in memory. They never
 * change once made (a record): no copies needed, unlike {@link InMemoryPauseRepository}.
 */
public class InMemoryPreferencesRepository implements PreferencesRepository {

    private final Map<UserId, Preferences> preferencesByOwner = new HashMap<>();

    @Override
    public Optional<Preferences> findByOwner(UserId owner) {
        return Optional.ofNullable(preferencesByOwner.get(owner));
    }

    @Override
    public void save(UserId owner, Preferences preferences) {
        preferencesByOwner.put(owner, preferences);
    }

    @Override
    public void deleteByOwner(UserId owner) {
        preferencesByOwner.remove(owner);
    }

}
