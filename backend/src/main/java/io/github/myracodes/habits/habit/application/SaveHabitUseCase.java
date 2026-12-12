package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import java.util.Optional;

/**
 * Creates a habit, or updates it if it already exists.
 * Idempotent: saving the same habit twice gives the same result as saving it once.
 */
public class SaveHabitUseCase {

    private final HabitRepository habits;

    public SaveHabitUseCase(HabitRepository habits) {
        this.habits = habits;
    }

    public Habit save(HabitId id, String name, Frequency frequency) {
        Optional<Habit> existing = habits.findById(id);
        Habit habit;
        if (existing.isPresent()) {
            habit = existing.get();
            habit.rename(name);
            habit.changeFrequency(frequency);
        } else {
            habit = new Habit(id, name, frequency);
        }
        habits.save(habit);
        return habit;
    }

}
