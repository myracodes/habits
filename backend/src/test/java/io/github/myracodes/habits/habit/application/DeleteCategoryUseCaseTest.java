package io.github.myracodes.habits.habit.application;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryCategoryRepository;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryHabitRepository;
import io.github.myracodes.habits.habit.domain.Category;
import io.github.myracodes.habits.habit.domain.CategoryColour;
import io.github.myracodes.habits.habit.domain.CategoryId;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class DeleteCategoryUseCaseTest {

    private final InMemoryCategoryRepository categories = new InMemoryCategoryRepository();
    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();
    private final DeleteCategoryUseCase deleteCategory = new DeleteCategoryUseCase(categories, habits);
    private final UserId user = new UserId(UUID.randomUUID());

    @Test
    void deletesOnlyThatCategory() {
        Category health = Category.create(user, "Health", CategoryColour.MINT, 0);
        Category leisure = Category.create(user, "Leisure", CategoryColour.ROSE, 1);
        categories.save(health);
        categories.save(leisure);

        deleteCategory.delete(user, health.getId());

        assertThat(categories.findAllOwnedBy(user)).containsExactly(leisure);
    }

    @Test
    void keepsItsHabitsInNoCategory() {
        Category health = Category.create(user, "Health", CategoryColour.MINT, 0);
        Category leisure = Category.create(user, "Leisure", CategoryColour.ROSE, 1);
        categories.save(health);
        categories.save(leisure);
        Habit vitamins = habitIn(health, "Vitamins");
        Habit piano = habitIn(leisure, "Piano");

        deleteCategory.delete(user, health.getId());

        assertThat(habits.findById(vitamins.getId()).orElseThrow().getCategoryId()).isEmpty();
        assertThat(habits.findById(piano.getId()).orElseThrow().getCategoryId()).contains(leisure.getId());
    }

    @Test
    void deletingAnotherUsersCategoryLeavesItsHabitsInIt() {
        Category health = Category.create(user, "Health", CategoryColour.MINT, 0);
        categories.save(health);
        Habit vitamins = habitIn(health, "Vitamins");

        deleteCategory.delete(new UserId(UUID.randomUUID()), health.getId());

        assertThat(habits.findById(vitamins.getId()).orElseThrow().getCategoryId()).contains(health.getId());
    }

    @Test
    void deletingAnUnknownCategoryDoesNothing() {
        Category health = Category.create(user, "Health", CategoryColour.MINT, 0);
        categories.save(health);

        deleteCategory.delete(user, CategoryId.newId());

        assertThat(categories.findAllOwnedBy(user)).containsExactly(health);
    }

    @Test
    void deletingAnotherUsersCategoryDoesNothing() {
        Category health = Category.create(user, "Health", CategoryColour.MINT, 0);
        categories.save(health);

        deleteCategory.delete(new UserId(UUID.randomUUID()), health.getId());

        assertThat(categories.findAllOwnedBy(user)).containsExactly(health);
    }

    private Habit habitIn(Category category, String name) {
        Habit habit = Habit.create(user, name, Frequency.daily(1));
        habit.putIn(category.getId());
        habits.save(habit);
        return habit;
    }

}
