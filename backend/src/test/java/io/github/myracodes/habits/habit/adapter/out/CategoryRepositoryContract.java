package io.github.myracodes.habits.habit.adapter.out;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

import io.github.myracodes.habits.habit.application.port.CategoryRepository;
import io.github.myracodes.habits.habit.domain.Category;
import io.github.myracodes.habits.habit.domain.CategoryColour;
import io.github.myracodes.habits.habit.domain.CategoryId;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

/**
 * Contract of the {@link CategoryRepository} port, extended once per adapter, like
 * {@link HabitRepositoryContract}: each test has its own random users.
 */
public abstract class CategoryRepositoryContract {

    private final UserId owner = new UserId(UUID.randomUUID());
    private final UserId otherUser = new UserId(UUID.randomUUID());

    protected abstract CategoryRepository categories();

    @Test
    void findsASavedCategoryById() {
        Category category = Category.create(owner, "Health", CategoryColour.MINT, 2);

        categories().save(category);

        Category found = categories().findById(category.getId()).orElseThrow();
        assertThat(found.getOwnerId()).isEqualTo(owner);
        assertThat(found.getName()).isEqualTo("Health");
        assertThat(found.getColour()).isEqualTo(CategoryColour.MINT);
        assertThat(found.getPosition()).isEqualTo(2);
    }

    @ParameterizedTest
    @EnumSource(CategoryColour.class)
    void storesEveryColour(CategoryColour colour) {
        Category category = Category.create(owner, "Health", colour, 0);

        categories().save(category);

        assertThat(categories().findById(category.getId()).orElseThrow().getColour()).isEqualTo(colour);
    }

    @Test
    void storesANameOfMaximumLength() {
        String longestName = "a".repeat(Category.MAX_NAME_LENGTH);
        Category category = Category.create(owner, longestName, CategoryColour.MINT, 0);

        categories().save(category);

        assertThat(categories().findById(category.getId()).orElseThrow().getName()).isEqualTo(longestName);
    }

    @Test
    void findsNothingForAnUnknownId() {
        assertThat(categories().findById(CategoryId.newId())).isEmpty();
    }

    @Test
    void savingAgainUpdatesTheCategory() {
        Category category = Category.create(owner, "Health", CategoryColour.MINT, 0);
        categories().save(category);

        category.rename("Body");
        category.recolour(CategoryColour.SKY);
        category.moveTo(1);
        categories().save(category);

        Category found = categories().findById(category.getId()).orElseThrow();
        assertThat(found.getName()).isEqualTo("Body");
        assertThat(found.getColour()).isEqualTo(CategoryColour.SKY);
        assertThat(found.getPosition()).isEqualTo(1);
        assertThat(categories().findAllOwnedBy(owner)).hasSize(1);
    }

    @Test
    void findsOnlyTheCategoriesOfTheOwner() {
        Category health = Category.create(owner, "Health", CategoryColour.MINT, 0);
        Category leisure = Category.create(otherUser, "Leisure", CategoryColour.ROSE, 0);
        categories().save(health);
        categories().save(leisure);

        assertThat(categories().findAllOwnedBy(owner)).containsExactly(health);
    }

    @Test
    void neverChangesTheCategoryOfAnotherOwner() {
        Category category = Category.create(owner, "Health", CategoryColour.MINT, 0);
        categories().save(category);

        categories().save(new Category(category.getId(), otherUser, "Taken", CategoryColour.ROSE, 5));

        Category found = categories().findById(category.getId()).orElseThrow();
        assertThat(found.getOwnerId()).isEqualTo(owner);
        assertThat(found.getName()).isEqualTo("Health");
    }

    @Test
    void deletesACategory() {
        Category category = Category.create(owner, "Health", CategoryColour.MINT, 0);
        categories().save(category);

        categories().deleteById(category.getId());

        assertThat(categories().findById(category.getId())).isEmpty();
    }

    @Test
    void deletingAnUnknownCategoryDoesNothing() {
        assertThatCode(() -> categories().deleteById(CategoryId.newId())).doesNotThrowAnyException();
    }

}
