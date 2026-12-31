package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.domain.PauseId;

public class PauseNotFoundException extends RuntimeException {

    public PauseNotFoundException(PauseId id) {
        super("Pause " + id.value() + " not found");
    }

}
