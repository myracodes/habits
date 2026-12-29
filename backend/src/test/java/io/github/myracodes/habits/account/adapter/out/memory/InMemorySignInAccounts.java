package io.github.myracodes.habits.account.adapter.out.memory;

import io.github.myracodes.habits.account.application.port.SignInAccounts;
import io.github.myracodes.habits.account.application.port.SignInAccountsUnavailableException;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/** Sign-in accounts for the tests: every user has one until it is deleted. */
public class InMemorySignInAccounts implements SignInAccounts {

    private final Set<UserId> deleted = ConcurrentHashMap.newKeySet();
    private final Set<UserId> unavailable = ConcurrentHashMap.newKeySet();

    @Override
    public void delete(UserId user) {
        if (unavailable.contains(user)) {
            throw new SignInAccountsUnavailableException("Unavailable for this test");
        }
        deleted.add(user);
    }

    public boolean exists(UserId user) {
        return !deleted.contains(user);
    }

    /** From now on, deleting this user's account fails, as when Supabase does not answer. */
    public void makeUnavailableFor(UserId user) {
        unavailable.add(user);
    }

}
