package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.application.CheckInHabitUseCase;
import io.github.myracodes.habits.habit.application.UndoCheckInUseCase;
import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.CheckInId;
import io.github.myracodes.habits.habit.domain.HabitId;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/check-ins")
public class CheckInController {

    private final CheckInHabitUseCase checkInHabit;
    private final UndoCheckInUseCase undoCheckIn;

    public CheckInController(CheckInHabitUseCase checkInHabit, UndoCheckInUseCase undoCheckIn) {
        this.checkInHabit = checkInHabit;
        this.undoCheckIn = undoCheckIn;
    }

    /** Records a check-in. Sending the same check-in again is accepted and changes nothing. */
    @PutMapping("/{checkInId}")
    public CheckInResponse checkIn(@PathVariable UUID checkInId, @Valid @RequestBody CheckInRequest request) {
        CheckIn checkIn = checkInHabit.checkIn(new CheckInId(checkInId), new HabitId(request.habitId()), request.date());
        return CheckInResponse.from(checkIn);
    }

    @DeleteMapping("/{checkInId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void undo(@PathVariable UUID checkInId) {
        undoCheckIn.undo(new CheckInId(checkInId));
    }

}
