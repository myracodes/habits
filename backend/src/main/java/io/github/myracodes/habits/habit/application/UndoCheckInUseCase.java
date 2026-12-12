package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.domain.CheckInId;

/**
 * Removes a check-in, e.g. after a tap by mistake.
 * Idempotent: undoing a check-in that no longer exists does nothing.
 */
public class UndoCheckInUseCase {

    private final CheckInRepository checkIns;

    public UndoCheckInUseCase(CheckInRepository checkIns) {
        this.checkIns = checkIns;
    }

    public void undo(CheckInId id) {
        checkIns.deleteById(id);
    }

}
