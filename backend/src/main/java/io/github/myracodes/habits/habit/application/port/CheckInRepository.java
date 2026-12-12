package io.github.myracodes.habits.habit.application.port;

import io.github.myracodes.habits.habit.domain.CheckIn;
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

    void save(CheckIn checkIn);

    /** Does nothing if there is no check-in with this id. */
    void deleteById(CheckInId id);

    void deleteByHabitId(HabitId habitId);

}
