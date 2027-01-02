package io.github.myracodes.habits.habit.adapter.out;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryPreferencesRepository;
import io.github.myracodes.habits.habit.application.port.PreferencesRepository;

class InMemoryPreferencesRepositoryTest extends PreferencesRepositoryContract {

    private final InMemoryPreferencesRepository preferences = new InMemoryPreferencesRepository();

    @Override
    protected PreferencesRepository preferences() {
        return preferences;
    }

}
