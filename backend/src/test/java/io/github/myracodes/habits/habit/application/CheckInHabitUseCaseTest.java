package io.github.myracodes.habits.habit.application;

import static java.time.Month.DECEMBER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryCheckInRepository;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryHabitRepository;
import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.CheckInId;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import java.time.LocalDate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class CheckInHabitUseCaseTest {

    private static final LocalDate DAY = LocalDate.of(2026, DECEMBER, 12);
    private static final DateRange THE_DAY = new DateRange(DAY, DAY);

    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();
    private final InMemoryCheckInRepository checkIns = new InMemoryCheckInRepository();
    private final CheckInHabitUseCase checkInHabit = new CheckInHabitUseCase(habits, checkIns);
    private final Habit water = Habit.create("Drink water", Frequency.daily(3));

    @BeforeEach
    void storeTheHabit() {
        habits.save(water);
    }

    @Test
    void recordsTheCheckIn() {
        CheckInId id = CheckInId.newId();

        checkInHabit.checkIn(id, water.getId(), DAY);

        assertThat(checkIns.findById(id)).contains(new CheckIn(id, water.getId(), DAY));
    }

    @Test
    void sendingTheSameCheckInTwiceRecordsItOnce() {
        CheckInId id = CheckInId.newId();

        checkInHabit.checkIn(id, water.getId(), DAY);
        checkInHabit.checkIn(id, water.getId(), DAY);

        assertThat(checkIns.findWithin(THE_DAY)).hasSize(1);
    }

    @Test
    void twoDifferentCheckInsOnTheSameDayAreBothRecorded() {
        checkInHabit.checkIn(CheckInId.newId(), water.getId(), DAY);
        checkInHabit.checkIn(CheckInId.newId(), water.getId(), DAY);

        assertThat(checkIns.findWithin(THE_DAY)).hasSize(2);
    }

    @Test
    void reusingAnIdForAnotherCheckInIsAConflict() {
        CheckInId id = CheckInId.newId();
        checkInHabit.checkIn(id, water.getId(), DAY);

        assertThatThrownBy(() -> checkInHabit.checkIn(id, water.getId(), DAY.plusDays(1)))
                .isInstanceOf(CheckInConflictException.class);

        assertThat(checkIns.findById(id)).contains(new CheckIn(id, water.getId(), DAY));
    }

    @Test
    void rejectsACheckInForAnUnknownHabit() {
        HabitId unknownHabitId = HabitId.newId();

        assertThatThrownBy(() -> checkInHabit.checkIn(CheckInId.newId(), unknownHabitId, DAY))
                .isInstanceOf(HabitNotFoundException.class);

        assertThat(checkIns.findWithin(THE_DAY)).isEmpty();
    }

}
