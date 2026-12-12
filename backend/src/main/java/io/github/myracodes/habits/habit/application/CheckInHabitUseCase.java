package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.CheckInId;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.Optional;

/**
 * Records that one of the user's habits was done on a given day.
 * Idempotent: the phone may send the same check-in again (e.g. after a network error),
 * and it is recorded only once.
 */
public class CheckInHabitUseCase {

    private final HabitRepository habits;
    private final CheckInRepository checkIns;

    public CheckInHabitUseCase(HabitRepository habits, CheckInRepository checkIns) {
        this.habits = habits;
        this.checkIns = checkIns;
    }

    public CheckIn checkIn(UserId user, CheckInId id, HabitId habitId, LocalDate date) {
        if (habits.findById(habitId).filter(habit -> habit.isOwnedBy(user)).isEmpty()) {
            throw new HabitNotFoundException(habitId);
        }
        CheckIn requested = new CheckIn(id, habitId, date);
        Optional<CheckIn> existing = checkIns.findById(id);
        if (existing.isPresent()) {
            if (!existing.get().equals(requested)) {
                throw new CheckInConflictException(id);
            }
            return existing.get();
        }
        checkIns.save(requested);
        return requested;
    }

}
