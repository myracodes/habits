package io.github.myracodes.habits.habit.application;

import static java.time.Month.DECEMBER;
import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryCheckInRepository;
import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.CheckInId;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.HabitId;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class UndoCheckInUseCaseTest {

    private static final LocalDate DAY = LocalDate.of(2026, DECEMBER, 12);
    private static final DateRange THE_DAY = new DateRange(DAY, DAY);

    private final InMemoryCheckInRepository checkIns = new InMemoryCheckInRepository();
    private final UndoCheckInUseCase undoCheckIn = new UndoCheckInUseCase(checkIns);

    @Test
    void removesTheCheckIn() {
        CheckIn checkIn = new CheckIn(CheckInId.newId(), HabitId.newId(), DAY);
        checkIns.save(checkIn);

        undoCheckIn.undo(checkIn.id());

        assertThat(checkIns.findById(checkIn.id())).isEmpty();
    }

    @Test
    void undoingAnUnknownCheckInDoesNothing() {
        checkIns.save(new CheckIn(CheckInId.newId(), HabitId.newId(), DAY));

        undoCheckIn.undo(CheckInId.newId());

        assertThat(checkIns.findWithin(THE_DAY)).hasSize(1);
    }

}
