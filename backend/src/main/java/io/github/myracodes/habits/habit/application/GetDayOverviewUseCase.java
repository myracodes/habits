package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.Cadence;
import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

/**
 * All the user's habits with their progress on a given day, sorted by name: the data of the "Today" screen.
 */
public class GetDayOverviewUseCase {

    private final HabitRepository habits;
    private final CheckInRepository checkIns;

    public GetDayOverviewUseCase(HabitRepository habits, CheckInRepository checkIns) {
        this.habits = habits;
        this.checkIns = checkIns;
    }

    public List<HabitProgress> overviewOn(UserId user, LocalDate day) {
        List<Habit> userHabits = habits.findAllOwnedBy(user);
        // One query for every habit, rather than one per habit.
        List<HabitId> habitIds = userHabits.stream().map(Habit::getId).toList();
        List<CheckIn> recentCheckIns = checkIns.findWithin(habitIds, allPeriodsContaining(day));
        return userHabits.stream()
                .sorted(Comparator.comparing(Habit::getName, String.CASE_INSENSITIVE_ORDER))
                .map(habit -> new HabitProgress(habit, habit.progressOn(day, recentCheckIns)))
                .toList();
    }

    /**
     * The range covering the day, week and month that contain this day.
     * Not just the month: a week can start in the previous month or end in the next one.
     */
    private static DateRange allPeriodsContaining(LocalDate day) {
        DateRange range = new DateRange(day, day);
        for (Cadence cadence : Cadence.values()) {
            range = range.spanWith(cadence.periodContaining(day));
        }
        return range;
    }

}
