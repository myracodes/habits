package io.github.myracodes.habits.habit.application;

import static java.time.Month.DECEMBER;
import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryCheckInRepository;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryHabitRepository;
import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.CheckInId;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class DeleteHabitUseCaseTest {

    private static final LocalDate DAY = LocalDate.of(2026, DECEMBER, 12);

    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();
    private final InMemoryCheckInRepository checkIns = new InMemoryCheckInRepository();
    private final DeleteHabitUseCase deleteHabit = new DeleteHabitUseCase(habits, checkIns);

    @Test
    void deletesTheHabitAndOnlyItsCheckIns() {
        Habit water = Habit.create("Drink water", Frequency.daily(3));
        Habit exercise = Habit.create("Exercise", Frequency.daily(1));
        habits.save(water);
        habits.save(exercise);
        checkIns.save(new CheckIn(CheckInId.newId(), water.getId(), DAY));
        CheckIn exerciseCheckIn = new CheckIn(CheckInId.newId(), exercise.getId(), DAY);
        checkIns.save(exerciseCheckIn);

        deleteHabit.delete(water.getId());

        assertThat(habits.findAll()).containsExactly(exercise);
        assertThat(checkIns.findWithin(new DateRange(DAY, DAY))).containsExactly(exerciseCheckIn);
    }

    @Test
    void deletingAnUnknownHabitDoesNothing() {
        Habit exercise = Habit.create("Exercise", Frequency.daily(1));
        habits.save(exercise);

        deleteHabit.delete(HabitId.newId());

        assertThat(habits.findAll()).containsExactly(exercise);
    }

}
