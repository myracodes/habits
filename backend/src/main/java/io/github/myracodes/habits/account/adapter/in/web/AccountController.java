package io.github.myracodes.habits.account.adapter.in.web;

import io.github.myracodes.habits.account.application.DeleteAccountUseCase;
import io.github.myracodes.habits.account.application.DemoAccountException;
import io.github.myracodes.habits.account.application.port.SignInAccountsUnavailableException;
import io.github.myracodes.habits.user.domain.UserId;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The signed-in user's account. */
@RestController
@RequestMapping("/api/account")
public class AccountController {

    private final DeleteAccountUseCase deleteAccount;

    public AccountController(DeleteAccountUseCase deleteAccount) {
        this.deleteAccount = deleteAccount;
    }

    /** Deletes the account and all its data, for good. 204, also when it was already done. */
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal UserId user) {
        deleteAccount.delete(user);
    }

    @ExceptionHandler(DemoAccountException.class)
    public ProblemDetail demoAccount(DemoAccountException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, exception.getMessage());
    }

    // The data may already be deleted: the same request, sent again later, finishes the work.
    @ExceptionHandler(SignInAccountsUnavailableException.class)
    public ProblemDetail signInAccountsUnavailable(SignInAccountsUnavailableException exception) {
        return ProblemDetail.forStatusAndDetail(
                HttpStatus.SERVICE_UNAVAILABLE, "The account could not be deleted for now: try again later");
    }

}
