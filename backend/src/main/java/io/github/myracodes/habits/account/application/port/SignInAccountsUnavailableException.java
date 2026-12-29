package io.github.myracodes.habits.account.application.port;

/** The sign-in accounts cannot be reached or changed for now: the same request may succeed later. */
public class SignInAccountsUnavailableException extends RuntimeException {

    public SignInAccountsUnavailableException(String message) {
        super(message);
    }

    public SignInAccountsUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }

}
