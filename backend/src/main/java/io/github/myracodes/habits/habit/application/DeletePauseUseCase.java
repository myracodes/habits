package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.PauseRepository;
import io.github.myracodes.habits.habit.domain.PauseId;
import io.github.myracodes.habits.user.domain.UserId;

/**
 * Deletes a pause of the user: what they missed during it breaks their streaks again.
 * Idempotent: deleting a pause that no longer exists does nothing. So does deleting another user's
 * pause, which does not exist for this user.
 */
public class DeletePauseUseCase {

    private final PauseRepository pauses;

    public DeletePauseUseCase(PauseRepository pauses) {
        this.pauses = pauses;
    }

    public void delete(UserId user, PauseId id) {
        pauses.findById(id)
                .filter(pause -> pause.isOwnedBy(user))
                .ifPresent(pause -> pauses.deleteById(pause.getId()));
    }

}
