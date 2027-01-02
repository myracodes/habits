package io.github.myracodes.habits.account.application;

import static java.time.Month.DECEMBER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.myracodes.habits.account.adapter.out.memory.InMemorySignInAccounts;
import io.github.myracodes.habits.account.application.port.SignInAccountsUnavailableException;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryCategoryRepository;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryCheckInRepository;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryHabitRepository;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryPauseRepository;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryPreferencesRepository;
import io.github.myracodes.habits.habit.domain.Category;
import io.github.myracodes.habits.habit.domain.CategoryColour;
import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.CheckInId;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.Pause;
import io.github.myracodes.habits.habit.domain.PauseReason;
import io.github.myracodes.habits.habit.domain.Preferences;
import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class DeleteAccountUseCaseTest {

    private static final LocalDate DAY = LocalDate.of(2026, DECEMBER, 12);

    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();
    private final InMemoryCheckInRepository checkIns = new InMemoryCheckInRepository();
    private final InMemoryCategoryRepository categories = new InMemoryCategoryRepository();
    private final InMemoryPauseRepository pauses = new InMemoryPauseRepository();
    private final InMemoryPreferencesRepository preferences = new InMemoryPreferencesRepository();
    private final InMemorySignInAccounts accounts = new InMemorySignInAccounts();
    private final UserId user = new UserId(UUID.randomUUID());
    private final UserId otherUser = new UserId(UUID.randomUUID());
    private final UserId demoUser = new UserId(UUID.randomUUID());
    private final DeleteAccountUseCase deleteAccount = new DeleteAccountUseCase(
            habits, checkIns, categories, pauses, preferences, accounts, Optional.of(demoUser));

    @Test
    void deletesTheUsersDataAndAccount() {
        Habit water = storeHabitWithCheckIn(user);

        deleteAccount.delete(user);

        assertThat(habits.findAllOwnedBy(user)).isEmpty();
        assertThat(checkIns.findWithin(List.of(water.getId()), new DateRange(DAY, DAY))).isEmpty();
        assertThat(categories.findAllOwnedBy(user)).isEmpty();
        assertThat(pauses.findAllOwnedBy(user)).isEmpty();
        assertThat(preferences.findByOwner(user)).isEmpty();
        assertThat(accounts.exists(user)).isFalse();
    }

    @Test
    void keepsTheDataOfOtherUsers() {
        storeHabitWithCheckIn(user);
        Habit othersHabit = storeHabitWithCheckIn(otherUser);

        deleteAccount.delete(user);

        assertThat(habits.findAllOwnedBy(otherUser)).containsExactly(othersHabit);
        assertThat(checkIns.findWithin(List.of(othersHabit.getId()), new DateRange(DAY, DAY))).hasSize(1);
        assertThat(categories.findAllOwnedBy(otherUser)).hasSize(1);
        assertThat(pauses.findAllOwnedBy(otherUser)).hasSize(1);
        assertThat(preferences.findByOwner(otherUser)).isPresent();
        assertThat(accounts.exists(otherUser)).isTrue();
    }

    @Test
    void deletingTwiceGivesTheSameResult() {
        storeHabitWithCheckIn(user);
        deleteAccount.delete(user);

        deleteAccount.delete(user);

        assertThat(habits.findAllOwnedBy(user)).isEmpty();
        assertThat(accounts.exists(user)).isFalse();
    }

    @Test
    void refusesToDeleteTheDemoAccount() {
        Habit demoHabit = storeHabitWithCheckIn(demoUser);

        assertThatThrownBy(() -> deleteAccount.delete(demoUser)).isInstanceOf(DemoAccountException.class);

        assertThat(habits.findAllOwnedBy(demoUser)).containsExactly(demoHabit);
        assertThat(accounts.exists(demoUser)).isTrue();
    }

    @Test
    void deletesTheDataBeforeTheAccountSoThatAFailureCanBeFinishedLater() {
        storeHabitWithCheckIn(user);
        accounts.makeUnavailableFor(user);

        assertThatThrownBy(() -> deleteAccount.delete(user))
                .isInstanceOf(SignInAccountsUnavailableException.class);

        assertThat(habits.findAllOwnedBy(user)).isEmpty();
        assertThat(accounts.exists(user)).isTrue();
    }

    private Habit storeHabitWithCheckIn(UserId owner) {
        Category health = Category.create(owner, "Health", CategoryColour.MINT, 0);
        categories.save(health);
        Habit water = Habit.create(owner, "Drink water", Frequency.daily(3));
        water.putIn(health.getId());
        habits.save(water);
        checkIns.save(new CheckIn(CheckInId.newId(), water.getId(), DAY));
        pauses.save(Pause.create(owner, PauseReason.HOLIDAY, new DateRange(DAY, DAY)));
        preferences.save(owner, new Preferences(false));
        return water;
    }

}
