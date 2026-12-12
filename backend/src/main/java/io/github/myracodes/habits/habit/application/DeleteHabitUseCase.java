package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.user.domain.UserId;

/**
 * Deletes a habit of the user and all its check-ins.
 * Idempotent: deleting a habit that no longer exists does nothing. So does deleting
 * another user's habit, which does not exist for this user.
 */
public class DeleteHabitUseCase {

    private final HabitRepository habits;
    private final CheckInRepository checkIns;

    public DeleteHabitUseCase(HabitRepository habits, CheckInRepository checkIns) {
        this.habits = habits;
        this.checkIns = checkIns;
    }

    public void delete(UserId user, HabitId id) {
        if (habits.findById(id).filter(habit -> habit.isOwnedBy(user)).isEmpty()) {
            return;
        }
        checkIns.deleteByHabitId(id);
        habits.deleteById(id);
    }

}
