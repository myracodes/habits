package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.user.domain.UserId;

/**
 * Follows an archived habit of the user again. The periods it was archived count as missed: its streak
 * starts again, its best streak, points and badges stay.
 * Idempotent: restoring a followed habit does nothing. So does restoring a habit that does not exist,
 * or another user's, which does not exist for this user: like a deletion, removing the archive of
 * nothing leaves nothing to do.
 */
public class RestoreHabitUseCase {

    private final HabitRepository habits;

    public RestoreHabitUseCase(HabitRepository habits) {
        this.habits = habits;
    }

    public void restore(UserId user, HabitId id) {
        habits.findById(id)
                .filter(habit -> habit.isOwnedBy(user) && habit.isArchived())
                .ifPresent(habit -> {
                    habit.restore();
                    habits.save(habit);
                });
    }

}
