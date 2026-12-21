package io.github.myracodes.habits.habit.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryCategoryRepository;
import io.github.myracodes.habits.habit.domain.Category;
import io.github.myracodes.habits.habit.domain.CategoryColour;
import io.github.myracodes.habits.habit.domain.CategoryId;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class SaveCategoryUseCaseTest {

    private final InMemoryCategoryRepository categories = new InMemoryCategoryRepository();
    private final SaveCategoryUseCase saveCategory = new SaveCategoryUseCase(categories);
    private final UserId user = new UserId(UUID.randomUUID());

    @Test
    void createsACategoryOfTheUserWithTheGivenId() {
        CategoryId id = CategoryId.newId();

        saveCategory.save(user, id, "Health", CategoryColour.MINT, 0);

        Category stored = categories.findById(id).orElseThrow();
        assertThat(stored.getOwnerId()).isEqualTo(user);
        assertThat(stored.getName()).isEqualTo("Health");
        assertThat(stored.getColour()).isEqualTo(CategoryColour.MINT);
        assertThat(stored.getPosition()).isZero();
    }

    @Test
    void updatesAnExistingCategory() {
        CategoryId id = CategoryId.newId();
        saveCategory.save(user, id, "Health", CategoryColour.MINT, 0);

        saveCategory.save(user, id, "Body", CategoryColour.SKY, 2);

        assertThat(categories.findAllOwnedBy(user)).hasSize(1);
        Category stored = categories.findById(id).orElseThrow();
        assertThat(stored.getName()).isEqualTo("Body");
        assertThat(stored.getColour()).isEqualTo(CategoryColour.SKY);
        assertThat(stored.getPosition()).isEqualTo(2);
    }

    @Test
    void savingTheSameCategoryTwiceStoresItOnce() {
        CategoryId id = CategoryId.newId();

        saveCategory.save(user, id, "Health", CategoryColour.MINT, 0);
        saveCategory.save(user, id, "Health", CategoryColour.MINT, 0);

        assertThat(categories.findAllOwnedBy(user)).hasSize(1);
    }

    @Test
    void anInvalidUpdateChangesNothing() {
        CategoryId id = CategoryId.newId();
        saveCategory.save(user, id, "Health", CategoryColour.MINT, 0);

        assertThatThrownBy(() -> saveCategory.save(user, id, "Body", CategoryColour.SKY, -1))
                .isInstanceOf(IllegalArgumentException.class);

        Category stored = categories.findById(id).orElseThrow();
        assertThat(stored.getName()).isEqualTo("Health");
        assertThat(stored.getColour()).isEqualTo(CategoryColour.MINT);
    }

    @Test
    void cannotChangeAnotherUsersCategory() {
        CategoryId id = CategoryId.newId();
        saveCategory.save(user, id, "Health", CategoryColour.MINT, 0);
        UserId otherUser = new UserId(UUID.randomUUID());

        assertThatThrownBy(() -> saveCategory.save(otherUser, id, "Taken", CategoryColour.ROSE, 0))
                .isInstanceOf(CategoryNotFoundException.class);

        assertThat(categories.findById(id).orElseThrow().getName()).isEqualTo("Health");
        assertThat(categories.findAllOwnedBy(otherUser)).isEmpty();
    }

}
