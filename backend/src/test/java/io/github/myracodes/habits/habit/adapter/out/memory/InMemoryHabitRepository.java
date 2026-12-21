package io.github.myracodes.habits.habit.adapter.out.memory;

import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Test adapter for the {@link HabitRepository} port that keeps habits in memory: the use case tests
 * run in milliseconds, without a database. The contract tests check that it behaves like PostgreSQL.
 *
 * <p>It stores and returns copies, like a database would: a use case that changes a habit
 * but forgets to call {@code save()} fails its tests.
 */
public class InMemoryHabitRepository implements HabitRepository {

    private final Map<HabitId, Habit> habitsById = new HashMap<>();

    @Override
    public Optional<Habit> findById(HabitId id) {
        return Optional.ofNullable(habitsById.get(id)).map(InMemoryHabitRepository::copyOf);
    }

    @Override
    public List<Habit> findAllOwnedBy(UserId owner) {
        return habitsById.values().stream()
                .filter(habit -> habit.isOwnedBy(owner))
                .map(InMemoryHabitRepository::copyOf)
                .toList();
    }

    @Override
    public void save(Habit habit) {
        Habit stored = habitsById.get(habit.getId());
        if (stored != null && !stored.isOwnedBy(habit.getOwnerId())) {
            return;
        }
        habitsById.put(habit.getId(), copyOf(habit));
    }

    @Override
    public void deleteById(HabitId id) {
        habitsById.remove(id);
    }

    private static Habit copyOf(Habit habit) {
        Habit copy = new Habit(habit.getId(), habit.getOwnerId(), habit.getName(), habit.getFrequency());
        habit.getCategoryId().ifPresent(copy::putIn);
        habit.getArchivedOn().ifPresent(copy::archive);
        return copy;
    }

}
