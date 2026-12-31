package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.application.DeletePauseUseCase;
import io.github.myracodes.habits.habit.application.SavePauseUseCase;
import io.github.myracodes.habits.habit.domain.Pause;
import io.github.myracodes.habits.habit.domain.PauseId;
import io.github.myracodes.habits.user.domain.UserId;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * The pauses of the signed-in user: holidays and sick days. Like the categories, the app reads them
 * with the day overview ({@code GET /api/days/{date}}): no list of its own.
 */
@RestController
@RequestMapping("/api/pauses")
public class PauseController {

    private final SavePauseUseCase savePause;
    private final DeletePauseUseCase deletePause;

    public PauseController(SavePauseUseCase savePause, DeletePauseUseCase deletePause) {
        this.savePause = savePause;
        this.deletePause = deletePause;
    }

    /** Creates or updates a pause, with an id chosen by the phone, like a habit. */
    @PutMapping("/{pauseId}")
    public PauseResponse save(
            @AuthenticationPrincipal UserId user,
            @PathVariable UUID pauseId,
            @Valid @RequestBody SavePauseRequest request) {
        Pause pause = savePause.save(user, new PauseId(pauseId), request.reason(), request.range());
        return PauseResponse.from(pause);
    }

    @DeleteMapping("/{pauseId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal UserId user, @PathVariable UUID pauseId) {
        deletePause.delete(user, new PauseId(pauseId));
    }

}
