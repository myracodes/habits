package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.user.domain.UserId;

/**
 * Gives one habit of the user, e.g. to fill the form that edits it.
 */
public class GetHabitUseCase {

    private final HabitRepository habits;

    public GetHabitUseCase(HabitRepository habits) {
        this.habits = habits;
    }

    public Habit get(UserId user, HabitId id) {
        return habits.findById(id)
                .filter(habit -> habit.isOwnedBy(user))
                .orElseThrow(() -> new HabitNotFoundException(id));
    }

}
