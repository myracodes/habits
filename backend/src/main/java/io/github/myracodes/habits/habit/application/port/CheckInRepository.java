package io.github.myracodes.habits.habit.application.port;

import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.CheckInCount;
import io.github.myracodes.habits.habit.domain.CheckInId;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.HabitId;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * Port: what the use cases need to store check-ins.
 */
public interface CheckInRepository {

    Optional<CheckIn> findById(CheckInId id);

    /** Check-ins of these habits whose date is within the range. */
    List<CheckIn> findWithin(Collection<HabitId> habitIds, DateRange range);

    /**
     * How many times each of these habits was checked in, on each day it was: their whole history,
     * one count per habit and day.
     */
    List<CheckInCount> countPerDay(Collection<HabitId> habitIds);

    void save(CheckIn checkIn);

    /** Does nothing if there is no check-in with this id. */
    void deleteById(CheckInId id);

    void deleteByHabitId(HabitId habitId);

}
