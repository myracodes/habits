package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.CategoryRepository;
import io.github.myracodes.habits.habit.domain.CategoryId;
import io.github.myracodes.habits.user.domain.UserId;

/**
 * Deletes a category of the user.
 * Idempotent: deleting a category that no longer exists does nothing. So does deleting another
 * user's category, which does not exist for this user.
 */
public class DeleteCategoryUseCase {

    private final CategoryRepository categories;

    public DeleteCategoryUseCase(CategoryRepository categories) {
        this.categories = categories;
    }

    public void delete(UserId user, CategoryId id) {
        if (categories.findById(id).filter(category -> category.isOwnedBy(user)).isEmpty()) {
            return;
        }
        categories.deleteById(id);
    }

}
