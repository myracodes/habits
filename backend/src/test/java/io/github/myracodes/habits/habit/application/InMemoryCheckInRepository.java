package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.CheckInId;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.HabitId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Test adapter for the {@link CheckInRepository} port: keeps check-ins in a map.
 * Check-ins are immutable records, so they can be stored as they are, without copies.
 */
class InMemoryCheckInRepository implements CheckInRepository {

    private final Map<CheckInId, CheckIn> checkInsById = new HashMap<>();

    @Override
    public Optional<CheckIn> findById(CheckInId id) {
        return Optional.ofNullable(checkInsById.get(id));
    }

    @Override
    public List<CheckIn> findWithin(DateRange range) {
        return checkInsById.values().stream()
                .filter(checkIn -> range.contains(checkIn.date()))
                .toList();
    }

    @Override
    public void save(CheckIn checkIn) {
        checkInsById.put(checkIn.id(), checkIn);
    }

    @Override
    public void deleteById(CheckInId id) {
        checkInsById.remove(id);
    }

    @Override
    public void deleteByHabitId(HabitId habitId) {
        checkInsById.values().removeIf(checkIn -> checkIn.habitId().equals(habitId));
    }

    /** For assertions only: not part of the port. */
    int count() {
        return checkInsById.size();
    }

}
