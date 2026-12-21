package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.CategoryRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.CategoryId;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.Optional;

/**
 * Creates a habit of the user, or updates it if it already exists: its name, frequency and category.
 * Idempotent: saving the same habit twice gives the same result as saving it once.
 *
 * <p>The category must be one of the user's: another user's category does not exist for them.
 */
public class SaveHabitUseCase {

    private final HabitRepository habits;
    private final CategoryRepository categories;

    public SaveHabitUseCase(HabitRepository habits, CategoryRepository categories) {
        this.habits = habits;
        this.categories = categories;
    }

    public Habit save(UserId user, HabitId id, String name, Frequency frequency, Optional<CategoryId> category) {
        category.ifPresent(categoryId -> checkOwnedBy(user, categoryId));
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
        category.ifPresentOrElse(habit::putIn, habit::takeOutOfCategory);
        habits.save(habit);
        return habit;
    }

    private void checkOwnedBy(UserId user, CategoryId categoryId) {
        if (categories.findById(categoryId).filter(category -> category.isOwnedBy(user)).isEmpty()) {
            throw new CategoryNotFoundException(categoryId);
        }
    }

}
