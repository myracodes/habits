package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.CategoryRepository;
import io.github.myracodes.habits.habit.domain.Category;
import io.github.myracodes.habits.habit.domain.CategoryColour;
import io.github.myracodes.habits.habit.domain.CategoryId;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.Optional;

/**
 * Creates a category of the user, or updates it if it already exists: its name, colour and position.
 * Idempotent: saving the same category twice gives the same result as saving it once.
 */
public class SaveCategoryUseCase {

    private final CategoryRepository categories;

    public SaveCategoryUseCase(CategoryRepository categories) {
        this.categories = categories;
    }

    public Category save(UserId user, CategoryId id, String name, CategoryColour colour, int position) {
        Optional<Category> existing = categories.findById(id);
        Category category;
        if (existing.isPresent()) {
            category = existing.get();
            // Another user's category: to this user, it does not exist, and its id cannot be reused.
            if (!category.isOwnedBy(user)) {
                throw new CategoryNotFoundException(id);
            }
            category.rename(name);
            category.recolour(colour);
            category.moveTo(position);
        } else {
            category = new Category(id, user, name, colour, position);
        }
        categories.save(category);
        return category;
    }

}
