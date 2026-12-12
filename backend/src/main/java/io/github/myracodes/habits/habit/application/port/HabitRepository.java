package io.github.myracodes.habits.habit.application.port;

import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import java.util.List;
import java.util.Optional;

/**
 * Port: what the use cases need to store habits.
 * The application only knows this interface; an adapter implements it (in memory, PostgreSQL...).
 */
public interface HabitRepository {

    Optional<Habit> findById(HabitId id);

    List<Habit> findAll();

    /** Creates the habit, or replaces the stored one with the same id. */
    void save(Habit habit);

    /** Does nothing if there is no habit with this id. */
    void deleteById(HabitId id);

}
