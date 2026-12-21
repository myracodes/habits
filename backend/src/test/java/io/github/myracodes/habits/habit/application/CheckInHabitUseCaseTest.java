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
import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class CheckInHabitUseCaseTest {

    private static final LocalDate DAY = LocalDate.of(2026, DECEMBER, 12);
    private static final DateRange THE_DAY = new DateRange(DAY, DAY);

    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();
    private final InMemoryCheckInRepository checkIns = new InMemoryCheckInRepository();
    private final CheckInHabitUseCase checkInHabit = new CheckInHabitUseCase(habits, checkIns);
    private final UserId user = new UserId(UUID.randomUUID());
    private final Habit water = Habit.create(user, "Drink water", Frequency.daily(3));

    @BeforeEach
    void storeTheHabit() {
        habits.save(water);
    }

    @Test
    void recordsTheCheckIn() {
        CheckInId id = CheckInId.newId();

        checkInHabit.checkIn(user, id, water.getId(), DAY);

        assertThat(checkIns.findById(id)).contains(new CheckIn(id, water.getId(), DAY));
    }

    @Test
    void sendingTheSameCheckInTwiceRecordsItOnce() {
        CheckInId id = CheckInId.newId();

        checkInHabit.checkIn(user, id, water.getId(), DAY);
        checkInHabit.checkIn(user, id, water.getId(), DAY);

        assertThat(checkInsOfWaterOnTheDay()).hasSize(1);
    }

    @Test
    void twoDifferentCheckInsOnTheSameDayAreBothRecorded() {
        checkInHabit.checkIn(user, CheckInId.newId(), water.getId(), DAY);
        checkInHabit.checkIn(user, CheckInId.newId(), water.getId(), DAY);

        assertThat(checkInsOfWaterOnTheDay()).hasSize(2);
    }

    @Test
    void reusingAnIdForAnotherCheckInIsAConflict() {
        CheckInId id = CheckInId.newId();
        checkInHabit.checkIn(user, id, water.getId(), DAY);

        assertThatThrownBy(() -> checkInHabit.checkIn(user, id, water.getId(), DAY.plusDays(1)))
                .isInstanceOf(CheckInConflictException.class);

        assertThat(checkIns.findById(id)).contains(new CheckIn(id, water.getId(), DAY));
    }

    @Test
    void rejectsACheckInForAnArchivedHabit() {
        water.archive(DAY);
        habits.save(water);

        assertThatThrownBy(() -> checkInHabit.checkIn(user, CheckInId.newId(), water.getId(), DAY))
                .isInstanceOf(HabitArchivedException.class);

        assertThat(checkInsOfWaterOnTheDay()).isEmpty();
    }

    @Test
    void acceptsAgainACheckInRecordedBeforeTheHabitWasArchived() {
        CheckInId id = CheckInId.newId();
        checkInHabit.checkIn(user, id, water.getId(), DAY);
        water.archive(DAY);
        habits.save(water);

        checkInHabit.checkIn(user, id, water.getId(), DAY);

        assertThat(checkInsOfWaterOnTheDay()).hasSize(1);
    }

    @Test
    void rejectsACheckInForAnUnknownHabit() {
        HabitId unknownHabitId = HabitId.newId();

        assertThatThrownBy(() -> checkInHabit.checkIn(user, CheckInId.newId(), unknownHabitId, DAY))
                .isInstanceOf(HabitNotFoundException.class);

        assertThat(checkIns.findWithin(List.of(unknownHabitId), THE_DAY)).isEmpty();
    }

    @Test
    void rejectsACheckInForAnotherUsersHabit() {
        UserId otherUser = new UserId(UUID.randomUUID());

        assertThatThrownBy(() -> checkInHabit.checkIn(otherUser, CheckInId.newId(), water.getId(), DAY))
                .isInstanceOf(HabitNotFoundException.class);

        assertThat(checkInsOfWaterOnTheDay()).isEmpty();
    }

    private List<CheckIn> checkInsOfWaterOnTheDay() {
        return checkIns.findWithin(List.of(water.getId()), THE_DAY);
    }

}
