package io.github.myracodes.habits.habit.adapter.out.memory;

import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Adapter for the {@link HabitRepository} port that keeps habits in memory: they are lost when the server stops.
 * Used by the tests, and as temporary storage until PostgreSQL arrives.
 *
 * <p>It stores and returns copies, like a database would: a use case that changes a habit
 * but forgets to call {@code save()} fails its tests.
 */
public class InMemoryHabitRepository implements HabitRepository {

    // Thread-safe map: the server handles several requests at the same time.
    private final Map<HabitId, Habit> habitsById = new ConcurrentHashMap<>();

    @Override
    public Optional<Habit> findById(HabitId id) {
        return Optional.ofNullable(habitsById.get(id)).map(InMemoryHabitRepository::copyOf);
    }

    @Override
    public List<Habit> findAll() {
        return habitsById.values().stream().map(InMemoryHabitRepository::copyOf).toList();
    }

    @Override
    public void save(Habit habit) {
        habitsById.put(habit.getId(), copyOf(habit));
    }

    @Override
    public void deleteById(HabitId id) {
        habitsById.remove(id);
    }

    private static Habit copyOf(Habit habit) {
        return new Habit(habit.getId(), habit.getName(), habit.getFrequency());
    }

}
