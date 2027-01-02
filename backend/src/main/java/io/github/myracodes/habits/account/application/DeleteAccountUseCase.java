package io.github.myracodes.habits.account.application;

import io.github.myracodes.habits.account.application.port.SignInAccounts;
import io.github.myracodes.habits.habit.application.port.CategoryRepository;
import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.application.port.PauseRepository;
import io.github.myracodes.habits.habit.application.port.PreferencesRepository;
import io.github.myracodes.habits.habit.domain.Category;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.Pause;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.Optional;

/**
 * Deletes the user's account and everything they stored: habits, check-ins, categories, pauses,
 * preferences.
 *
 * <p>The data go first, the sign-in account last. If something fails on the way, the user can still
 * sign in and ask again, and the request finishes the work: deleting is idempotent. In the other
 * order, a failure would leave data that nobody can sign in to delete.
 */
public class DeleteAccountUseCase {

    private final HabitRepository habits;
    private final CheckInRepository checkIns;
    private final CategoryRepository categories;
    private final PauseRepository pauses;
    private final PreferencesRepository preferences;
    private final SignInAccounts accounts;
    private final Optional<UserId> demoAccount;

    public DeleteAccountUseCase(
            HabitRepository habits,
            CheckInRepository checkIns,
            CategoryRepository categories,
            PauseRepository pauses,
            PreferencesRepository preferences,
            SignInAccounts accounts,
            Optional<UserId> demoAccount) {
        this.habits = habits;
        this.checkIns = checkIns;
        this.categories = categories;
        this.pauses = pauses;
        this.preferences = preferences;
        this.accounts = accounts;
        this.demoAccount = demoAccount;
    }

    public void delete(UserId user) {
        if (demoAccount.filter(user::equals).isPresent()) {
            throw new DemoAccountException();
        }
        for (Habit habit : habits.findAllOwnedBy(user)) {
            checkIns.deleteByHabitId(habit.getId());
            habits.deleteById(habit.getId());
        }
        for (Category category : categories.findAllOwnedBy(user)) {
            categories.deleteById(category.getId());
        }
        for (Pause pause : pauses.findAllOwnedBy(user)) {
            pauses.deleteById(pause.getId());
        }
        preferences.deleteByOwner(user);
        accounts.delete(user);
    }

}
