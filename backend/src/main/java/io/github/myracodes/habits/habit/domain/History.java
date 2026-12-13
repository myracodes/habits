package io.github.myracodes.habits.habit.domain;

import java.util.List;

/**
 * What a habit did over a range of days, see {@link Habit#historyDuring}.
 *
 * @param days how many times the habit was checked in, for each day of the range with check-ins,
 *     oldest first
 * @param periods the result of each period overlapping the range, oldest first, from the period of
 *     the habit's first check-in
 */
public record History(List<CheckInCount> days, List<PeriodSummary> periods) {

    public History {
        // Copies that cannot be changed: the record stays immutable.
        days = List.copyOf(days);
        periods = List.copyOf(periods);
    }

}
