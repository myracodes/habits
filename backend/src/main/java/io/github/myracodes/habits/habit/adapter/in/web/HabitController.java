package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.application.DeleteHabitUseCase;
import io.github.myracodes.habits.habit.application.GetHabitUseCase;
import io.github.myracodes.habits.habit.application.SaveHabitUseCase;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/habits")
public class HabitController {

    private final GetHabitUseCase getHabit;
    private final SaveHabitUseCase saveHabit;
    private final DeleteHabitUseCase deleteHabit;

    public HabitController(GetHabitUseCase getHabit, SaveHabitUseCase saveHabit, DeleteHabitUseCase deleteHabit) {
        this.getHabit = getHabit;
        this.saveHabit = saveHabit;
        this.deleteHabit = deleteHabit;
    }

    @GetMapping("/{habitId}")
    public HabitResponse get(@PathVariable UUID habitId) {
        return HabitResponse.from(getHabit.get(new HabitId(habitId)));
    }

    /**
     * Creates or updates a habit. PUT rather than POST: the id is chosen by the phone,
     * so the request can be sent again safely, e.g. after a network error.
     */
    @PutMapping("/{habitId}")
    public HabitResponse save(@PathVariable UUID habitId, @Valid @RequestBody SaveHabitRequest request) {
        Habit habit = saveHabit.save(new HabitId(habitId), request.name(), request.frequency().toDomain());
        return HabitResponse.from(habit);
    }

    @DeleteMapping("/{habitId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID habitId) {
        deleteHabit.delete(new HabitId(habitId));
    }

}
