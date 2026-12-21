package io.github.myracodes.habits.habit.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.myracodes.habits.user.domain.UserId;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class CategoryTest {

    private final UserId owner = new UserId(UUID.randomUUID());

    @Test
    void createGeneratesAnIdAndTrimsTheName() {
        Category category = Category.create(owner, "  Health  ", CategoryColour.MINT, 0);

        assertThat(category.getId()).isNotNull();
        assertThat(category.getName()).isEqualTo("Health");
        assertThat(category.getColour()).isEqualTo(CategoryColour.MINT);
        assertThat(category.getPosition()).isZero();
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "   "})
    void rejectsABlankName(String blankName) {
        assertThatThrownBy(() -> Category.create(owner, blankName, CategoryColour.MINT, 0))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("blank");
    }

    @Test
    void acceptsANameOfMaximumLength() {
        String longestName = "a".repeat(Category.MAX_NAME_LENGTH);

        assertThat(Category.create(owner, longestName, CategoryColour.MINT, 0).getName()).isEqualTo(longestName);
    }

    @Test
    void rejectsANameThatIsTooLong() {
        String tooLongName = "a".repeat(Category.MAX_NAME_LENGTH + 1);

        assertThatThrownBy(() -> Category.create(owner, tooLongName, CategoryColour.MINT, 0))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at most");
    }

    @Test
    void rejectsANegativePosition() {
        assertThatThrownBy(() -> Category.create(owner, "Health", CategoryColour.MINT, -1))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("position");
    }

    @Test
    void keepsItsIdentityWhenRenamedRecolouredAndMoved() {
        Category category = Category.create(owner, "Health", CategoryColour.MINT, 0);
        Category sameCategory = new Category(category.getId(), owner, "Health", CategoryColour.MINT, 0);

        category.rename("Body");
        category.recolour(CategoryColour.SKY);
        category.moveTo(3);

        assertThat(category.getName()).isEqualTo("Body");
        assertThat(category.getColour()).isEqualTo(CategoryColour.SKY);
        assertThat(category.getPosition()).isEqualTo(3);
        assertThat(category).isEqualTo(sameCategory);
    }

    @Test
    void anInvalidChangeIsRefused() {
        Category category = Category.create(owner, "Health", CategoryColour.MINT, 0);

        assertThatThrownBy(() -> category.rename(" ")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> category.moveTo(-1)).isInstanceOf(IllegalArgumentException.class);

        assertThat(category.getName()).isEqualTo("Health");
        assertThat(category.getPosition()).isZero();
    }

    @Test
    void sortsByPositionThenByNameIgnoringCase() {
        Category leisure = Category.create(owner, "Leisure", CategoryColour.ROSE, 1);
        Category health = Category.create(owner, "Health", CategoryColour.MINT, 0);
        Category home = Category.create(owner, "home", CategoryColour.SKY, 1);

        assertThat(List.of(leisure, health, home).stream().sorted(Category.BY_POSITION))
                .extracting(Category::getName)
                .containsExactly("Health", "home", "Leisure");
    }

}
