package io.github.myracodes.habits.habit.adapter.out.memory;

import io.github.myracodes.habits.habit.application.port.PauseRepository;
import io.github.myracodes.habits.habit.domain.Pause;
import io.github.myracodes.habits.habit.domain.PauseId;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Test adapter for the {@link PauseRepository} port that keeps pauses in memory. Like
 * {@link InMemoryHabitRepository}, it stores and returns copies, as a database would.
 */
public class InMemoryPauseRepository implements PauseRepository {

    private final Map<PauseId, Pause> pausesById = new HashMap<>();

    @Override
    public Optional<Pause> findById(PauseId id) {
        return Optional.ofNullable(pausesById.get(id)).map(InMemoryPauseRepository::copyOf);
    }

    @Override
    public List<Pause> findAllOwnedBy(UserId owner) {
        return pausesById.values().stream()
                .filter(pause -> pause.isOwnedBy(owner))
                .map(InMemoryPauseRepository::copyOf)
                .toList();
    }

    @Override
    public void save(Pause pause) {
        Pause stored = pausesById.get(pause.getId());
        if (stored != null && !stored.isOwnedBy(pause.getOwnerId())) {
            return;
        }
        pausesById.put(pause.getId(), copyOf(pause));
    }

    @Override
    public void deleteById(PauseId id) {
        pausesById.remove(id);
    }

    private static Pause copyOf(Pause pause) {
        return new Pause(pause.getId(), pause.getOwnerId(), pause.getReason(), pause.getRange());
    }

}
