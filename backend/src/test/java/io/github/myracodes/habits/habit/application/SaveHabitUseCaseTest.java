package io.github.myracodes.habits.habit.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryHabitRepository;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import org.junit.jupiter.api.Test;

class SaveHabitUseCaseTest {

    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();
    private final SaveHabitUseCase saveHabit = new SaveHabitUseCase(habits);

    @Test
    void createsAHabitWithTheGivenId() {
        HabitId id = HabitId.newId();

        saveHabit.save(id, "Drink water", Frequency.daily(3));

        Habit stored = habits.findById(id).orElseThrow();
        assertThat(stored.getName()).isEqualTo("Drink water");
        assertThat(stored.getFrequency()).isEqualTo(Frequency.daily(3));
    }

    @Test
    void updatesAnExistingHabit() {
        HabitId id = HabitId.newId();
        saveHabit.save(id, "Sing", Frequency.weekly(1));

        saveHabit.save(id, "Singing practice", Frequency.weekly(2));

        assertThat(habits.findAll()).hasSize(1);
        Habit stored = habits.findById(id).orElseThrow();
        assertThat(stored.getName()).isEqualTo("Singing practice");
        assertThat(stored.getFrequency()).isEqualTo(Frequency.weekly(2));
    }

    @Test
    void savingTheSameHabitTwiceStoresItOnce() {
        HabitId id = HabitId.newId();

        saveHabit.save(id, "Exercise", Frequency.daily(1));
        saveHabit.save(id, "Exercise", Frequency.daily(1));

        assertThat(habits.findAll()).hasSize(1);
    }

    @Test
    void anInvalidUpdateChangesNothing() {
        HabitId id = HabitId.newId();
        saveHabit.save(id, "Sing", Frequency.weekly(1));

        assertThatThrownBy(() -> saveHabit.save(id, " ", Frequency.weekly(2)))
                .isInstanceOf(IllegalArgumentException.class);

        Habit stored = habits.findById(id).orElseThrow();
        assertThat(stored.getName()).isEqualTo("Sing");
        assertThat(stored.getFrequency()).isEqualTo(Frequency.weekly(1));
    }

}
