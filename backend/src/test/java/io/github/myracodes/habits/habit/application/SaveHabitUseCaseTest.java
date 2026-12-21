package io.github.myracodes.habits.habit.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryCategoryRepository;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryHabitRepository;
import io.github.myracodes.habits.habit.domain.Category;
import io.github.myracodes.habits.habit.domain.CategoryColour;
import io.github.myracodes.habits.habit.domain.CategoryId;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class SaveHabitUseCaseTest {

    private static final Optional<CategoryId> NO_CATEGORY = Optional.empty();

    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();
    private final InMemoryCategoryRepository categories = new InMemoryCategoryRepository();
    private final SaveHabitUseCase saveHabit = new SaveHabitUseCase(habits, categories);
    private final UserId user = new UserId(UUID.randomUUID());

    @Test
    void createsAHabitOfTheUserWithTheGivenId() {
        HabitId id = HabitId.newId();

        saveHabit.save(user, id, "Drink water", Frequency.daily(3), NO_CATEGORY);

        Habit stored = habits.findById(id).orElseThrow();
        assertThat(stored.getOwnerId()).isEqualTo(user);
        assertThat(stored.getName()).isEqualTo("Drink water");
        assertThat(stored.getFrequency()).isEqualTo(Frequency.daily(3));
    }

    @Test
    void updatesAnExistingHabit() {
        HabitId id = HabitId.newId();
        saveHabit.save(user, id, "Sing", Frequency.weekly(1), NO_CATEGORY);

        saveHabit.save(user, id, "Singing practice", Frequency.weekly(2), NO_CATEGORY);

        assertThat(habits.findAllOwnedBy(user)).hasSize(1);
        Habit stored = habits.findById(id).orElseThrow();
        assertThat(stored.getName()).isEqualTo("Singing practice");
        assertThat(stored.getFrequency()).isEqualTo(Frequency.weekly(2));
    }

    @Test
    void savingTheSameHabitTwiceStoresItOnce() {
        HabitId id = HabitId.newId();

        saveHabit.save(user, id, "Exercise", Frequency.daily(1), NO_CATEGORY);
        saveHabit.save(user, id, "Exercise", Frequency.daily(1), NO_CATEGORY);

        assertThat(habits.findAllOwnedBy(user)).hasSize(1);
    }

    @Test
    void anInvalidUpdateChangesNothing() {
        HabitId id = HabitId.newId();
        saveHabit.save(user, id, "Sing", Frequency.weekly(1), NO_CATEGORY);

        assertThatThrownBy(() -> saveHabit.save(user, id, " ", Frequency.weekly(2), NO_CATEGORY))
                .isInstanceOf(IllegalArgumentException.class);

        Habit stored = habits.findById(id).orElseThrow();
        assertThat(stored.getName()).isEqualTo("Sing");
        assertThat(stored.getFrequency()).isEqualTo(Frequency.weekly(1));
    }

    @Test
    void cannotChangeAnotherUsersHabit() {
        HabitId id = HabitId.newId();
        saveHabit.save(user, id, "Sing", Frequency.weekly(1), NO_CATEGORY);
        UserId otherUser = new UserId(UUID.randomUUID());

        assertThatThrownBy(() -> saveHabit.save(otherUser, id, "Something else", Frequency.daily(1), NO_CATEGORY))
                .isInstanceOf(HabitNotFoundException.class);

        Habit stored = habits.findById(id).orElseThrow();
        assertThat(stored.getOwnerId()).isEqualTo(user);
        assertThat(stored.getName()).isEqualTo("Sing");
        assertThat(habits.findAllOwnedBy(otherUser)).isEmpty();
    }

    @Test
    void putsTheHabitInACategoryOfTheUser() {
        Category health = category(user, "Health");
        HabitId id = HabitId.newId();

        saveHabit.save(user, id, "Vitamins", Frequency.daily(1), Optional.of(health.getId()));

        assertThat(habits.findById(id).orElseThrow().getCategoryId()).contains(health.getId());
    }

    @Test
    void movesTheHabitToAnotherCategoryOrToNone() {
        Category health = category(user, "Health");
        Category leisure = category(user, "Leisure");
        HabitId id = HabitId.newId();
        saveHabit.save(user, id, "Piano", Frequency.daily(1), Optional.of(health.getId()));

        saveHabit.save(user, id, "Piano", Frequency.daily(1), Optional.of(leisure.getId()));
        assertThat(habits.findById(id).orElseThrow().getCategoryId()).contains(leisure.getId());

        saveHabit.save(user, id, "Piano", Frequency.daily(1), NO_CATEGORY);
        assertThat(habits.findById(id).orElseThrow().getCategoryId()).isEmpty();
    }

    @Test
    void refusesAnUnknownCategory() {
        HabitId id = HabitId.newId();

        assertThatThrownBy(() -> saveHabit.save(user, id, "Piano", Frequency.daily(1), Optional.of(CategoryId.newId())))
                .isInstanceOf(CategoryNotFoundException.class);

        assertThat(habits.findById(id)).isEmpty();
    }

    @Test
    void refusesAnotherUsersCategory() {
        Category theirs = category(new UserId(UUID.randomUUID()), "Health");
        HabitId id = HabitId.newId();
        saveHabit.save(user, id, "Piano", Frequency.daily(1), NO_CATEGORY);

        assertThatThrownBy(() -> saveHabit.save(user, id, "Piano", Frequency.daily(1), Optional.of(theirs.getId())))
                .isInstanceOf(CategoryNotFoundException.class);

        assertThat(habits.findById(id).orElseThrow().getCategoryId()).isEmpty();
    }

    private Category category(UserId owner, String name) {
        Category category = Category.create(owner, name, CategoryColour.MINT, 0);
        categories.save(category);
        return category;
    }

}
