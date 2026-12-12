package io.github.myracodes.habits.habit.adapter.out;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.Cadence;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

/**
 * Contract of the {@link HabitRepository} port: what every adapter must do.
 * Each adapter has a test class that extends this one, so the in-memory adapter used by the
 * use case tests is checked against the same rules as PostgreSQL.
 *
 * <p>With PostgreSQL, other tests may have stored habits too: assertions never assume an empty storage.
 */
public abstract class HabitRepositoryContract {

    protected abstract HabitRepository habits();

    @Test
    void findsASavedHabitById() {
        Habit habit = Habit.create("Drink water", Frequency.daily(3));

        habits().save(habit);

        Habit found = habits().findById(habit.getId()).orElseThrow();
        assertThat(found.getName()).isEqualTo("Drink water");
        assertThat(found.getFrequency()).isEqualTo(Frequency.daily(3));
    }

    @ParameterizedTest
    @EnumSource(Cadence.class)
    void storesEveryCadence(Cadence cadence) {
        Habit habit = Habit.create("Exercise", new Frequency(2, cadence));

        habits().save(habit);

        assertThat(habits().findById(habit.getId()).orElseThrow().getFrequency()).isEqualTo(new Frequency(2, cadence));
    }

    @Test
    void storesANameOfMaximumLength() {
        String longestName = "a".repeat(Habit.MAX_NAME_LENGTH);
        Habit habit = Habit.create(longestName, Frequency.daily(1));

        habits().save(habit);

        assertThat(habits().findById(habit.getId()).orElseThrow().getName()).isEqualTo(longestName);
    }

    @Test
    void findsNothingForAnUnknownId() {
        assertThat(habits().findById(HabitId.newId())).isEmpty();
    }

    @Test
    void savingAgainReplacesTheStoredHabit() {
        Habit habit = Habit.create("Sing", Frequency.weekly(1));
        habits().save(habit);

        habit.rename("Singing practice");
        habit.changeFrequency(Frequency.weekly(2));
        habits().save(habit);

        Habit found = habits().findById(habit.getId()).orElseThrow();
        assertThat(found.getName()).isEqualTo("Singing practice");
        assertThat(found.getFrequency()).isEqualTo(Frequency.weekly(2));
    }

    @Test
    void changingAFoundHabitChangesNothingUntilItIsSaved() {
        Habit habit = Habit.create("Sing", Frequency.weekly(1));
        habits().save(habit);

        habits().findById(habit.getId()).orElseThrow().rename("Something else");

        assertThat(habits().findById(habit.getId()).orElseThrow().getName()).isEqualTo("Sing");
    }

    @Test
    void findAllIncludesEverySavedHabit() {
        Habit water = Habit.create("Drink water", Frequency.daily(3));
        Habit exercise = Habit.create("Exercise", Frequency.daily(1));
        habits().save(water);
        habits().save(exercise);

        assertThat(habits().findAll()).contains(water, exercise);
    }

    @Test
    void deleteRemovesTheHabit() {
        Habit habit = Habit.create("Sing", Frequency.weekly(1));
        habits().save(habit);

        habits().deleteById(habit.getId());

        assertThat(habits().findById(habit.getId())).isEmpty();
    }

    @Test
    void deletingAnUnknownHabitDoesNothing() {
        assertThatCode(() -> habits().deleteById(HabitId.newId())).doesNotThrowAnyException();
    }

}
