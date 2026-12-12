package io.github.myracodes.habits.habit.application.port;

import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.List;
import java.util.Optional;

/**
 * Port: what the use cases need to store habits.
 * The application only knows this interface; an adapter implements it (in memory, PostgreSQL...).
 */
public interface HabitRepository {

    /** The habit with this id, whoever owns it: the use cases check the owner. */
    Optional<Habit> findById(HabitId id);

    List<Habit> findAllOwnedBy(UserId owner);

    /**
     * Creates the habit, or replaces the stored one with the same id.
     * Never changes the owner: a habit with the same id but another owner is left as it is.
     */
    void save(Habit habit);

    /** Does nothing if there is no habit with this id. */
    void deleteById(HabitId id);

}
