package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.application.ArchiveHabitUseCase;
import io.github.myracodes.habits.habit.application.DeleteHabitUseCase;
import io.github.myracodes.habits.habit.application.GetHabitUseCase;
import io.github.myracodes.habits.habit.application.RestoreHabitUseCase;
import io.github.myracodes.habits.habit.application.SaveHabitUseCase;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.user.domain.UserId;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * The habits of the signed-in user. Spring gives each method the user who sends the request,
 * read from its token (see SecurityConfiguration).
 */
@RestController
@RequestMapping("/api/habits")
public class HabitController {

    private final GetHabitUseCase getHabit;
    private final SaveHabitUseCase saveHabit;
    private final DeleteHabitUseCase deleteHabit;
    private final ArchiveHabitUseCase archiveHabit;
    private final RestoreHabitUseCase restoreHabit;

    public HabitController(
            GetHabitUseCase getHabit,
            SaveHabitUseCase saveHabit,
            DeleteHabitUseCase deleteHabit,
            ArchiveHabitUseCase archiveHabit,
            RestoreHabitUseCase restoreHabit) {
        this.getHabit = getHabit;
        this.saveHabit = saveHabit;
        this.deleteHabit = deleteHabit;
        this.archiveHabit = archiveHabit;
        this.restoreHabit = restoreHabit;
    }

    @GetMapping("/{habitId}")
    public HabitResponse get(@AuthenticationPrincipal UserId user, @PathVariable UUID habitId) {
        return HabitResponse.from(getHabit.get(user, new HabitId(habitId)));
    }

    /**
     * Creates or updates a habit. PUT rather than POST: the id is chosen by the phone,
     * so the request can be sent again safely, e.g. after a network error.
     */
    @PutMapping("/{habitId}")
    public HabitResponse save(
            @AuthenticationPrincipal UserId user,
            @PathVariable UUID habitId,
            @Valid @RequestBody SaveHabitRequest request) {
        Habit habit = saveHabit.save(
                user, new HabitId(habitId), request.name(), request.frequency().toDomain(), request.category());
        return HabitResponse.from(habit);
    }

    @DeleteMapping("/{habitId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal UserId user, @PathVariable UUID habitId) {
        deleteHabit.delete(user, new HabitId(habitId));
    }

    /**
     * Archives a habit. The archive is a resource of the habit: PUT puts it there, DELETE takes it away,
     * and both can be sent again safely.
     */
    @PutMapping("/{habitId}/archive")
    public HabitResponse archive(
            @AuthenticationPrincipal UserId user,
            @PathVariable UUID habitId,
            @Valid @RequestBody ArchiveHabitRequest request) {
        return HabitResponse.from(archiveHabit.archive(user, new HabitId(habitId), request.day()));
    }

    /** Restores an archived habit: it is followed again. */
    @DeleteMapping("/{habitId}/archive")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void restore(@AuthenticationPrincipal UserId user, @PathVariable UUID habitId) {
        restoreHabit.restore(user, new HabitId(habitId));
    }

}
