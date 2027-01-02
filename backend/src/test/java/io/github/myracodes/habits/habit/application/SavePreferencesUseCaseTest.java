package io.github.myracodes.habits.habit.application;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryPreferencesRepository;
import io.github.myracodes.habits.habit.domain.Preferences;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class SavePreferencesUseCaseTest {

    private final InMemoryPreferencesRepository preferences = new InMemoryPreferencesRepository();
    private final SavePreferencesUseCase savePreferences = new SavePreferencesUseCase(preferences);
    private final UserId user = new UserId(UUID.randomUUID());
    private final UserId otherUser = new UserId(UUID.randomUUID());

    @Test
    void keepsThePreferencesOfTheUserOnly() {
        savePreferences.save(user, new Preferences(false));

        assertThat(preferences.findByOwner(user)).contains(new Preferences(false));
        assertThat(preferences.findByOwner(otherUser)).isEmpty();
    }

    @Test
    void theLastOnesSavedReplaceTheOthers() {
        savePreferences.save(user, new Preferences(false));

        savePreferences.save(user, new Preferences(true));

        assertThat(preferences.findByOwner(user)).contains(new Preferences(true));
    }

}
