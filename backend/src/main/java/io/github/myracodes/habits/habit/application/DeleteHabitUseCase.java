package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.HabitId;

/**
 * Deletes a habit and all its check-ins.
 * Idempotent: deleting a habit that no longer exists does nothing.
 */
public class DeleteHabitUseCase {

    private final HabitRepository habits;
    private final CheckInRepository checkIns;

    public DeleteHabitUseCase(HabitRepository habits, CheckInRepository checkIns) {
        this.habits = habits;
        this.checkIns = checkIns;
    }

    public void delete(HabitId id) {
        checkIns.deleteByHabitId(id);
        habits.deleteById(id);
    }

}
