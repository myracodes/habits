package io.github.myracodes.habits.habit.adapter.out.memory;

import io.github.myracodes.habits.habit.application.port.CategoryRepository;
import io.github.myracodes.habits.habit.domain.Category;
import io.github.myracodes.habits.habit.domain.CategoryId;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Test adapter for the {@link CategoryRepository} port that keeps categories in memory. Like
 * {@link InMemoryHabitRepository}, it stores and returns copies, as a database would.
 */
public class InMemoryCategoryRepository implements CategoryRepository {

    private final Map<CategoryId, Category> categoriesById = new HashMap<>();

    @Override
    public Optional<Category> findById(CategoryId id) {
        return Optional.ofNullable(categoriesById.get(id)).map(InMemoryCategoryRepository::copyOf);
    }

    @Override
    public List<Category> findAllOwnedBy(UserId owner) {
        return categoriesById.values().stream()
                .filter(category -> category.isOwnedBy(owner))
                .map(InMemoryCategoryRepository::copyOf)
                .toList();
    }

    @Override
    public void save(Category category) {
        Category stored = categoriesById.get(category.getId());
        if (stored != null && !stored.isOwnedBy(category.getOwnerId())) {
            return;
        }
        categoriesById.put(category.getId(), copyOf(category));
    }

    @Override
    public void deleteById(CategoryId id) {
        categoriesById.remove(id);
    }

    private static Category copyOf(Category category) {
        return new Category(category.getId(), category.getOwnerId(), category.getName(), category.getColour(),
                category.getPosition());
    }

}
