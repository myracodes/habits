package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.CheckInCount;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.List;

/**
 * The user's habits, sorted by name, with what they did during a range of days: their check-ins
 * day by day and the result of each period. The data of the week, month and year dashboards.
 *
 * <p>A habit archived before the range is left out: it was not followed during it.
 */
public class GetHistoryUseCase {

    /** A year, leap or not: enough for the yearly dashboard, and the answer stays small. */
    public static final int MAX_DAYS = 366;

    private final HabitRepository habits;
    private final CheckInRepository checkIns;

    public GetHistoryUseCase(HabitRepository habits, CheckInRepository checkIns) {
        this.habits = habits;
        this.checkIns = checkIns;
    }

    public List<HabitHistory> historyDuring(UserId user, DateRange range) {
        if (range.length() > MAX_DAYS) {
            throw new IllegalArgumentException(
                    "the range must be at most " + MAX_DAYS + " days, got " + range.length());
        }
        List<Habit> userHabits = habits.findAllOwnedBy(user);
        List<HabitId> habitIds = userHabits.stream().map(Habit::getId).toList();
        // The whole history: a period may start before the range, and the first check-in tells where
        // each habit's history starts.
        List<CheckInCount> checkInsPerDay = checkIns.countPerDay(habitIds);
        return userHabits.stream()
                .filter(habit -> habit.getArchivedOn().map(day -> !day.isBefore(range.start())).orElse(true))
                .sorted(Habit.BY_NAME)
                .map(habit -> new HabitHistory(habit, habit.historyDuring(range, checkInsPerDay)))
                .toList();
    }

}
