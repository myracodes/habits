package io.github.myracodes.habits.habit.application.port;

import io.github.myracodes.habits.habit.domain.Category;
import io.github.myracodes.habits.habit.domain.CategoryId;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.List;
import java.util.Optional;

/** Port: what the use cases need to store categories, like {@link HabitRepository} for habits. */
public interface CategoryRepository {

    /** The category with this id, whoever owns it: the use cases check the owner. */
    Optional<Category> findById(CategoryId id);

    List<Category> findAllOwnedBy(UserId owner);

    /**
     * Creates the category, or replaces the stored one with the same id.
     * Never changes the owner: a category with the same id but another owner is left as it is.
     */
    void save(Category category);

    /** Does nothing if there is no category with this id. */
    void deleteById(CategoryId id);

}
