package io.github.myracodes.habits.habit.application.port;

import io.github.myracodes.habits.habit.domain.Pause;
import io.github.myracodes.habits.habit.domain.PauseId;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.List;
import java.util.Optional;

/** Port: what the use cases need to store pauses, like {@link HabitRepository} for habits. */
public interface PauseRepository {

    /** The pause with this id, whoever owns it: the use cases check the owner. */
    Optional<Pause> findById(PauseId id);

    List<Pause> findAllOwnedBy(UserId owner);

    /**
     * Creates the pause, or replaces the stored one with the same id.
     * Never changes the owner: a pause with the same id but another owner is left as it is.
     */
    void save(Pause pause);

    /** Does nothing if there is no pause with this id. */
    void deleteById(PauseId id);

}
