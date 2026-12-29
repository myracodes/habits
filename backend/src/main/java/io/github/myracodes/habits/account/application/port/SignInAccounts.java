package io.github.myracodes.habits.account.application.port;

import io.github.myracodes.habits.user.domain.UserId;

/**
 * Port: the accounts users sign in with, with their e-mail and password. They are kept by Supabase
 * Auth, not by this API's database.
 */
public interface SignInAccounts {

    /**
     * Deletes the user's account: they can no longer sign in. Does nothing if there is none.
     *
     * @throws SignInAccountsUnavailableException if the account could not be deleted for now
     */
    void delete(UserId user);

}
