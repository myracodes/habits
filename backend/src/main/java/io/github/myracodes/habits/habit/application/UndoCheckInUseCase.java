package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.CheckInId;
import io.github.myracodes.habits.user.domain.UserId;

/**
 * Removes a check-in of one of the user's habits, e.g. after a tap by mistake.
 * Idempotent: undoing a check-in that no longer exists does nothing. So does undoing
 * a check-in of another user's habit.
 */
public class UndoCheckInUseCase {

    private final HabitRepository habits;
    private final CheckInRepository checkIns;

    public UndoCheckInUseCase(HabitRepository habits, CheckInRepository checkIns) {
        this.habits = habits;
        this.checkIns = checkIns;
    }

    public void undo(UserId user, CheckInId id) {
        boolean ownedByUser = checkIns.findById(id)
                .map(CheckIn::habitId)
                .flatMap(habits::findById)
                .filter(habit -> habit.isOwnedBy(user))
                .isPresent();
        if (ownedByUser) {
            checkIns.deleteById(id);
        }
    }

}
