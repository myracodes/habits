package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.domain.CheckInId;

/**
 * A check-in id was sent again with different data. Sending the same check-in twice is fine,
 * but reusing its id for another check-in is a bug on the caller's side.
 */
public class CheckInConflictException extends RuntimeException {

    public CheckInConflictException(CheckInId id) {
        super("Check-in " + id.value() + " already exists with different data");
    }

}
