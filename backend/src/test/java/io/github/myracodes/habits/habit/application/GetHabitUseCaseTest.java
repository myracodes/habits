package io.github.myracodes.habits.habit.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryHabitRepository;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class GetHabitUseCaseTest {

    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();
    private final GetHabitUseCase getHabit = new GetHabitUseCase(habits);
    private final UserId user = new UserId(UUID.randomUUID());

    @Test
    void givesTheSavedHabit() {
        Habit water = Habit.create(user, "Drink water", Frequency.daily(3));
        habits.save(water);

        Habit found = getHabit.get(user, water.getId());

        assertThat(found).isEqualTo(water);
        assertThat(found.getName()).isEqualTo("Drink water");
        assertThat(found.getFrequency()).isEqualTo(Frequency.daily(3));
    }

    @Test
    void failsWhenTheHabitDoesNotExist() {
        HabitId unknown = HabitId.newId();

        assertThatThrownBy(() -> getHabit.get(user, unknown))
                .isInstanceOf(HabitNotFoundException.class)
                .hasMessageContaining(unknown.value().toString());
    }

    @Test
    void failsWhenTheHabitBelongsToAnotherUser() {
        Habit water = Habit.create(user, "Drink water", Frequency.daily(3));
        habits.save(water);
        UserId otherUser = new UserId(UUID.randomUUID());

        assertThatThrownBy(() -> getHabit.get(otherUser, water.getId()))
                .isInstanceOf(HabitNotFoundException.class);
    }

}
