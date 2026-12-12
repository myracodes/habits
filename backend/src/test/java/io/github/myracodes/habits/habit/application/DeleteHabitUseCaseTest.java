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
import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class DeleteHabitUseCaseTest {

    private static final LocalDate DAY = LocalDate.of(2026, DECEMBER, 12);
    private static final DateRange THE_DAY = new DateRange(DAY, DAY);

    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();
    private final InMemoryCheckInRepository checkIns = new InMemoryCheckInRepository();
    private final DeleteHabitUseCase deleteHabit = new DeleteHabitUseCase(habits, checkIns);
    private final UserId user = new UserId(UUID.randomUUID());

    @Test
    void deletesTheHabitAndOnlyItsCheckIns() {
        Habit water = Habit.create(user, "Drink water", Frequency.daily(3));
        Habit exercise = Habit.create(user, "Exercise", Frequency.daily(1));
        habits.save(water);
        habits.save(exercise);
        checkIns.save(new CheckIn(CheckInId.newId(), water.getId(), DAY));
        CheckIn exerciseCheckIn = new CheckIn(CheckInId.newId(), exercise.getId(), DAY);
        checkIns.save(exerciseCheckIn);

        deleteHabit.delete(user, water.getId());

        assertThat(habits.findAllOwnedBy(user)).containsExactly(exercise);
        assertThat(checkIns.findWithin(List.of(water.getId(), exercise.getId()), THE_DAY))
                .containsExactly(exerciseCheckIn);
    }

    @Test
    void deletingAnUnknownHabitDoesNothing() {
        Habit exercise = Habit.create(user, "Exercise", Frequency.daily(1));
        habits.save(exercise);

        deleteHabit.delete(user, HabitId.newId());

        assertThat(habits.findAllOwnedBy(user)).containsExactly(exercise);
    }

    @Test
    void deletingAnotherUsersHabitDoesNothing() {
        Habit exercise = Habit.create(user, "Exercise", Frequency.daily(1));
        habits.save(exercise);
        CheckIn checkIn = new CheckIn(CheckInId.newId(), exercise.getId(), DAY);
        checkIns.save(checkIn);

        deleteHabit.delete(new UserId(UUID.randomUUID()), exercise.getId());

        assertThat(habits.findAllOwnedBy(user)).containsExactly(exercise);
        assertThat(checkIns.findById(checkIn.id())).contains(checkIn);
    }

}
