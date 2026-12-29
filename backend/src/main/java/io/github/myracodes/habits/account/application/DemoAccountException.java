package io.github.myracodes.habits.account.application;

/** The demo account is shared by every visitor: none of them may delete it. */
public class DemoAccountException extends RuntimeException {

    public DemoAccountException() {
        super("The demo account cannot be deleted");
    }

}
