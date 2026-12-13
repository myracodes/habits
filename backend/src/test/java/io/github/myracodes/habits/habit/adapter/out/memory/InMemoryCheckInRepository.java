package io.github.myracodes.habits.habit.adapter.out.memory;

import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.CheckInCount;
import io.github.myracodes.habits.habit.domain.CheckInId;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.HabitId;
import java.time.LocalDate;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Test adapter for the {@link CheckInRepository} port that keeps check-ins in memory.
 * Check-ins are immutable records, so they can be stored as they are, without copies.
 */
public class InMemoryCheckInRepository implements CheckInRepository {

    private final Map<CheckInId, CheckIn> checkInsById = new HashMap<>();

    @Override
    public Optional<CheckIn> findById(CheckInId id) {
        return Optional.ofNullable(checkInsById.get(id));
    }

    @Override
    public List<CheckIn> findWithin(Collection<HabitId> habitIds, DateRange range) {
        return checkInsById.values().stream()
                .filter(checkIn -> habitIds.contains(checkIn.habitId()))
                .filter(checkIn -> range.contains(checkIn.date()))
                .toList();
    }

    @Override
    public List<CheckInCount> countPerDay(Collection<HabitId> habitIds) {
        // A record declared inside a method: a key made of two values, with equals and hashCode for free.
        record HabitAndDay(HabitId habitId, LocalDate date) {
        }
        Map<HabitAndDay, Long> counts = checkInsById.values().stream()
                .filter(checkIn -> habitIds.contains(checkIn.habitId()))
                .collect(Collectors.groupingBy(
                        checkIn -> new HabitAndDay(checkIn.habitId(), checkIn.date()),
                        Collectors.counting()));
        return counts.entrySet().stream()
                .map(entry -> new CheckInCount(
                        entry.getKey().habitId(), entry.getKey().date(), Math.toIntExact(entry.getValue())))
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

}
