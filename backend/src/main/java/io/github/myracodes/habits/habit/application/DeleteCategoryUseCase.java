package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.CategoryRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.CategoryId;
import io.github.myracodes.habits.user.domain.UserId;

/**
 * Deletes a category of the user. Its habits stay, in no category.
 * Idempotent: deleting a category that no longer exists does nothing. So does deleting another
 * user's category, which does not exist for this user.
 */
public class DeleteCategoryUseCase {

    private final CategoryRepository categories;
    private final HabitRepository habits;

    public DeleteCategoryUseCase(CategoryRepository categories, HabitRepository habits) {
        this.categories = categories;
        this.habits = habits;
    }

    public void delete(UserId user, CategoryId id) {
        if (categories.findById(id).filter(category -> category.isOwnedBy(user)).isEmpty()) {
            return;
        }
        habits.findAllOwnedBy(user).stream()
                .filter(habit -> habit.isIn(id))
                .forEach(habit -> {
                    habit.takeOutOfCategory();
                    habits.save(habit);
                });
        categories.deleteById(id);
    }

}
