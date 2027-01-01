package io.github.myracodes.habits.habit.adapter.out;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

import io.github.myracodes.habits.habit.application.port.CategoryRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.Cadence;
import io.github.myracodes.habits.habit.domain.Category;
import io.github.myracodes.habits.habit.domain.CategoryColour;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.habit.domain.MonthRange;
import io.github.myracodes.habits.user.domain.UserId;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.Month;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

/**
 * Contract of the {@link HabitRepository} port: what every adapter must do.
 * Each adapter has a test class that extends this one, so the in-memory adapter used by the
 * use case tests is checked against the same rules as PostgreSQL.
 *
 * <p>With PostgreSQL, other tests may have stored habits too: each test has its own random users,
 * and assertions never assume an empty storage.
 */
public abstract class HabitRepositoryContract {

    private final UserId owner = new UserId(UUID.randomUUID());
    private final UserId otherUser = new UserId(UUID.randomUUID());

    protected abstract HabitRepository habits();

    /** Where the categories of the habits are: in PostgreSQL, a habit's category must exist. */
    protected abstract CategoryRepository categories();

    @Test
    void findsASavedHabitById() {
        Habit habit = Habit.create(owner, "Drink water", Frequency.daily(3));

        habits().save(habit);

        Habit found = habits().findById(habit.getId()).orElseThrow();
        assertThat(found.getOwnerId()).isEqualTo(owner);
        assertThat(found.getName()).isEqualTo("Drink water");
        assertThat(found.getFrequency()).isEqualTo(Frequency.daily(3));
    }

    @ParameterizedTest
    @EnumSource(Cadence.class)
    void storesEveryCadence(Cadence cadence) {
        Habit habit = Habit.create(owner, "Exercise", new Frequency(2, cadence));

        habits().save(habit);

        assertThat(habits().findById(habit.getId()).orElseThrow().getFrequency()).isEqualTo(new Frequency(2, cadence));
    }

    @Test
    void storesTheDaysADailyHabitIsDue() {
        Frequency sundaysAndWednesdays = Frequency.daily(1, Set.of(DayOfWeek.SUNDAY, DayOfWeek.WEDNESDAY));
        Habit habit = Habit.create(owner, "Vitamins", sundaysAndWednesdays);

        habits().save(habit);

        assertThat(habits().findById(habit.getId()).orElseThrow().getFrequency()).isEqualTo(sundaysAndWednesdays);
    }

    @Test
    void savingAgainReplacesTheDays() {
        Habit habit = Habit.create(owner, "Vitamins", Frequency.daily(1));
        habits().save(habit);

        habit.changeFrequency(Frequency.daily(1, Set.of(DayOfWeek.SUNDAY)));
        habits().save(habit);

        assertThat(habits().findById(habit.getId()).orElseThrow().getFrequency().days())
                .containsExactly(DayOfWeek.SUNDAY);
    }

    @Test
    void storesTheMonthsOfAYearlyHabit() {
        Frequency fromFebruaryToApril = Frequency.yearly(1, new MonthRange(Month.FEBRUARY, Month.APRIL));
        Habit habit = Habit.create(owner, "See the dentist", fromFebruaryToApril);

        habits().save(habit);

        assertThat(habits().findById(habit.getId()).orElseThrow().getFrequency()).isEqualTo(fromFebruaryToApril);
    }

    @Test
    void savingAgainReplacesTheMonths() {
        Habit habit = Habit.create(owner, "See the dentist", Frequency.yearly(1));
        habits().save(habit);

        MonthRange march = new MonthRange(Month.MARCH, Month.MARCH);
        habit.changeFrequency(Frequency.yearly(1, march));
        habits().save(habit);

        assertThat(habits().findById(habit.getId()).orElseThrow().getFrequency().months()).isEqualTo(march);
    }

    @Test
    void storesANameOfMaximumLength() {
        String longestName = "a".repeat(Habit.MAX_NAME_LENGTH);
        Habit habit = Habit.create(owner, longestName, Frequency.daily(1));

        habits().save(habit);

        assertThat(habits().findById(habit.getId()).orElseThrow().getName()).isEqualTo(longestName);
    }

    @Test
    void storesTheCategoryOfAHabit() {
        Habit habit = Habit.create(owner, "Vitamins", Frequency.daily(1));
        Category health = savedCategory("Health");
        habit.putIn(health.getId());

        habits().save(habit);

        assertThat(habits().findById(habit.getId()).orElseThrow().getCategoryId()).contains(health.getId());
    }

    @Test
    void savingAgainMovesTheHabitToAnotherCategoryOrToNone() {
        Habit habit = Habit.create(owner, "Piano", Frequency.daily(1));
        habit.putIn(savedCategory("Leisure").getId());
        habits().save(habit);

        Category music = savedCategory("Music");
        habit.putIn(music.getId());
        habits().save(habit);
        assertThat(habits().findById(habit.getId()).orElseThrow().getCategoryId()).contains(music.getId());

        habit.takeOutOfCategory();
        habits().save(habit);
        assertThat(habits().findById(habit.getId()).orElseThrow().getCategoryId()).isEmpty();
    }

    @Test
    void storesTheDayAHabitWasArchived() {
        Habit habit = Habit.create(owner, "Piano", Frequency.daily(1));
        habit.archive(LocalDate.of(2026, 12, 12));

        habits().save(habit);

        assertThat(habits().findById(habit.getId()).orElseThrow().getArchivedOn())
                .contains(LocalDate.of(2026, 12, 12));
    }

    @Test
    void savingAgainRestoresAnArchivedHabit() {
        Habit habit = Habit.create(owner, "Piano", Frequency.daily(1));
        habit.archive(LocalDate.of(2026, 12, 12));
        habits().save(habit);

        habit.restore();
        habits().save(habit);

        assertThat(habits().findById(habit.getId()).orElseThrow().isArchived()).isFalse();
    }

    @Test
    void findsNothingForAnUnknownId() {
        assertThat(habits().findById(HabitId.newId())).isEmpty();
    }

    @Test
    void savingAgainReplacesTheStoredHabit() {
        Habit habit = Habit.create(owner, "Sing", Frequency.weekly(1));
        habits().save(habit);

        habit.rename("Singing practice");
        habit.changeFrequency(Frequency.weekly(2));
        habits().save(habit);

        Habit found = habits().findById(habit.getId()).orElseThrow();
        assertThat(found.getName()).isEqualTo("Singing practice");
        assertThat(found.getFrequency()).isEqualTo(Frequency.weekly(2));
    }

    @Test
    void savingWithTheIdOfAnotherUsersHabitChangesNothing() {
        Habit habit = Habit.create(owner, "Sing", Frequency.weekly(1));
        habits().save(habit);

        habits().save(new Habit(habit.getId(), otherUser, "Something else", Frequency.daily(1)));

        Habit found = habits().findById(habit.getId()).orElseThrow();
        assertThat(found.getOwnerId()).isEqualTo(owner);
        assertThat(found.getName()).isEqualTo("Sing");
        assertThat(found.getFrequency()).isEqualTo(Frequency.weekly(1));
    }

    @Test
    void changingAFoundHabitChangesNothingUntilItIsSaved() {
        Habit habit = Habit.create(owner, "Sing", Frequency.weekly(1));
        habits().save(habit);

        habits().findById(habit.getId()).orElseThrow().rename("Something else");

        assertThat(habits().findById(habit.getId()).orElseThrow().getName()).isEqualTo("Sing");
    }

    @Test
    void findAllOwnedByFindsOnlyTheHabitsOfThatUser() {
        Habit water = Habit.create(owner, "Drink water", Frequency.daily(3));
        Habit exercise = Habit.create(owner, "Exercise", Frequency.daily(1));
        Habit otherUsersHabit = Habit.create(otherUser, "Piano", Frequency.daily(1));
        habits().save(water);
        habits().save(exercise);
        habits().save(otherUsersHabit);

        assertThat(habits().findAllOwnedBy(owner)).containsExactlyInAnyOrder(water, exercise);
    }

    @Test
    void findAllOwnedByFindsNothingForAUserWithoutHabits() {
        assertThat(habits().findAllOwnedBy(new UserId(UUID.randomUUID()))).isEmpty();
    }

    @Test
    void deleteRemovesTheHabit() {
        Habit habit = Habit.create(owner, "Sing", Frequency.weekly(1));
        habits().save(habit);

        habits().deleteById(habit.getId());

        assertThat(habits().findById(habit.getId())).isEmpty();
    }

    @Test
    void deletingAnUnknownHabitDoesNothing() {
        assertThatCode(() -> habits().deleteById(HabitId.newId())).doesNotThrowAnyException();
    }

    private Category savedCategory(String name) {
        Category category = Category.create(owner, name, CategoryColour.MINT, 0);
        categories().save(category);
        return category;
    }

}
