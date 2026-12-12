package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.Optional;

/**
 * Creates a habit of the user, or updates it if it already exists.
 * Idempotent: saving the same habit twice gives the same result as saving it once.
 */
public class SaveHabitUseCase {

    private final HabitRepository habits;

    public SaveHabitUseCase(HabitRepository habits) {
        this.habits = habits;
    }

    public Habit save(UserId user, HabitId id, String name, Frequency frequency) {
        Optional<Habit> existing = habits.findById(id);
        Habit habit;
        if (existing.isPresent()) {
            habit = existing.get();
            // Another user's habit: to this user, it does not exist, and its id cannot be reused.
            if (!habit.isOwnedBy(user)) {
                throw new HabitNotFoundException(id);
            }
            habit.rename(name);
            habit.changeFrequency(frequency);
        } else {
            habit = new Habit(id, user, name, frequency);
        }
        habits.save(habit);
        return habit;
    }

}
