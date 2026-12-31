package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.PauseRepository;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.Pause;
import io.github.myracodes.habits.habit.domain.PauseId;
import io.github.myracodes.habits.habit.domain.PauseReason;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.Optional;

/**
 * Creates a pause of the user, or updates it if it already exists: its reason and its days.
 * Idempotent: saving the same pause twice gives the same result as saving it once.
 */
public class SavePauseUseCase {

    private final PauseRepository pauses;

    public SavePauseUseCase(PauseRepository pauses) {
        this.pauses = pauses;
    }

    public Pause save(UserId user, PauseId id, PauseReason reason, DateRange range) {
        Optional<Pause> existing = pauses.findById(id);
        Pause pause;
        if (existing.isPresent()) {
            pause = existing.get();
            // Another user's pause: to this user, it does not exist, and its id cannot be reused.
            if (!pause.isOwnedBy(user)) {
                throw new PauseNotFoundException(id);
            }
            pause.changeReason(reason);
            pause.moveTo(range);
        } else {
            pause = new Pause(id, user, reason, range);
        }
        pauses.save(pause);
        return pause;
    }

}
