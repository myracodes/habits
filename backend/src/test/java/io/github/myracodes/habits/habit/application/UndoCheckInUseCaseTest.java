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
import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class UndoCheckInUseCaseTest {

    private static final LocalDate DAY = LocalDate.of(2026, DECEMBER, 12);
    private static final DateRange THE_DAY = new DateRange(DAY, DAY);

    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();
    private final InMemoryCheckInRepository checkIns = new InMemoryCheckInRepository();
    private final UndoCheckInUseCase undoCheckIn = new UndoCheckInUseCase(habits, checkIns);
    private final UserId user = new UserId(UUID.randomUUID());
    private final Habit piano = Habit.create(user, "Piano", Frequency.daily(1));

    @BeforeEach
    void storeTheHabit() {
        habits.save(piano);
    }

    @Test
    void removesTheCheckIn() {
        CheckIn checkIn = new CheckIn(CheckInId.newId(), piano.getId(), DAY);
        checkIns.save(checkIn);

        undoCheckIn.undo(user, checkIn.id());

        assertThat(checkIns.findById(checkIn.id())).isEmpty();
    }

    @Test
    void undoingAnUnknownCheckInDoesNothing() {
        checkIns.save(new CheckIn(CheckInId.newId(), piano.getId(), DAY));

        undoCheckIn.undo(user, CheckInId.newId());

        assertThat(checkIns.findWithin(List.of(piano.getId()), THE_DAY)).hasSize(1);
    }

    @Test
    void undoingACheckInOfAnotherUsersHabitDoesNothing() {
        CheckIn checkIn = new CheckIn(CheckInId.newId(), piano.getId(), DAY);
        checkIns.save(checkIn);

        undoCheckIn.undo(new UserId(UUID.randomUUID()), checkIn.id());

        assertThat(checkIns.findById(checkIn.id())).contains(checkIn);
    }

}
