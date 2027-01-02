package io.github.myracodes.habits.habit.adapter.out;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

import io.github.myracodes.habits.habit.application.port.PreferencesRepository;
import io.github.myracodes.habits.habit.domain.Preferences;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/**
 * Contract of the {@link PreferencesRepository} port, extended once per adapter, like
 * {@link HabitRepositoryContract}: each test has its own random users.
 */
public abstract class PreferencesRepositoryContract {

    private static final Preferences BADGES_SHOWN = new Preferences(true);
    private static final Preferences BADGES_HIDDEN = new Preferences(false);

    private final UserId owner = new UserId(UUID.randomUUID());
    private final UserId otherUser = new UserId(UUID.randomUUID());

    protected abstract PreferencesRepository preferences();

    @Test
    void findsNothingForAUserWhoHasNotChosen() {
        assertThat(preferences().findByOwner(owner)).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void findsWhatWasSaved(boolean badgesShown) {
        preferences().save(owner, new Preferences(badgesShown));

        assertThat(preferences().findByOwner(owner)).contains(new Preferences(badgesShown));
    }

    @Test
    void savingAgainReplacesThem() {
        preferences().save(owner, BADGES_HIDDEN);

        preferences().save(owner, BADGES_SHOWN);

        assertThat(preferences().findByOwner(owner)).contains(BADGES_SHOWN);
    }

    @Test
    void keepsThoseOfEachUserApart() {
        preferences().save(owner, BADGES_HIDDEN);
        preferences().save(otherUser, BADGES_SHOWN);

        assertThat(preferences().findByOwner(owner)).contains(BADGES_HIDDEN);
        assertThat(preferences().findByOwner(otherUser)).contains(BADGES_SHOWN);
    }

    @Test
    void deletesOnlyThoseOfTheUser() {
        preferences().save(owner, BADGES_HIDDEN);
        preferences().save(otherUser, BADGES_HIDDEN);

        preferences().deleteByOwner(owner);

        assertThat(preferences().findByOwner(owner)).isEmpty();
        assertThat(preferences().findByOwner(otherUser)).contains(BADGES_HIDDEN);
    }

    @Test
    void deletingThoseOfAUserWhoHasNoneDoesNothing() {
        assertThatCode(() -> preferences().deleteByOwner(owner)).doesNotThrowAnyException();
    }

}
