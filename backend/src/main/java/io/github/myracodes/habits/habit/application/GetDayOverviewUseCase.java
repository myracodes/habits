package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.CategoryRepository;
import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.application.port.PauseRepository;
import io.github.myracodes.habits.habit.application.port.PreferencesRepository;
import io.github.myracodes.habits.habit.domain.Category;
import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.CheckInCount;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.Experience;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.habit.domain.Pause;
import io.github.myracodes.habits.habit.domain.Preferences;
import io.github.myracodes.habits.habit.domain.Progress;
import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.List;

/**
 * All the user's habits with their progress on a given day and what they achieved (streak, points, badges),
 * sorted by name, the experience they earned, their categories, in their order, their pauses and their
 * preferences: the data of the "Today" screen, which groups the habits by category.
 *
 * <p>Habits not due that day are there too, with nothing to do: the app leaves them out of the day,
 * but their streaks, points and badges still count.
 */
public class GetDayOverviewUseCase {

    private final HabitRepository habits;
    private final CheckInRepository checkIns;
    private final CategoryRepository categories;
    private final PauseRepository pauses;
    private final PreferencesRepository preferences;

    public GetDayOverviewUseCase(
            HabitRepository habits,
            CheckInRepository checkIns,
            CategoryRepository categories,
            PauseRepository pauses,
            PreferencesRepository preferences) {
        this.habits = habits;
        this.checkIns = checkIns;
        this.categories = categories;
        this.pauses = pauses;
        this.preferences = preferences;
    }

    public DayOverview overviewOn(UserId user, LocalDate day) {
        List<Habit> userHabits = habits.findAllOwnedBy(user);
        // One query for every habit, rather than one per habit.
        List<HabitId> habitIds = userHabits.stream().map(Habit::getId).toList();
        List<CheckIn> recentCheckIns = checkIns.findWithin(habitIds, currentPeriods(userHabits, day));
        // The whole history, for the achievements: one count per habit and day, a few thousand after years.
        List<CheckInCount> history = checkIns.countPerDay(habitIds);
        List<Pause> userPauses = pauses.findAllOwnedBy(user).stream()
                .sorted(Pause.BY_START)
                .toList();
        List<HabitProgress> lines = userHabits.stream()
                .sorted(Habit.BY_NAME)
                .map(habit -> {
                    Progress progress = habit.progressOn(day, recentCheckIns);
                    return new HabitProgress(habit, progress, habit.achievementsUpTo(progress, history, userPauses));
                })
                .toList();
        int points = lines.stream().mapToInt(line -> line.achievements().points()).sum();
        List<Category> userCategories = categories.findAllOwnedBy(user).stream()
                .sorted(Category.BY_POSITION)
                .toList();
        Preferences userPreferences = preferences.findByOwner(user).orElse(Preferences.DEFAULT);
        return new DayOverview(lines, new Experience(points), userCategories, userPauses, userPreferences);
    }

    /**
     * The range covering the period of each habit that contains this day. Not just the longest one: a
     * week can start in the month, or the year, before. A whole year is only read for a yearly habit.
     */
    private static DateRange currentPeriods(List<Habit> habits, LocalDate day) {
        DateRange range = new DateRange(day, day);
        for (Habit habit : habits) {
            range = range.spanWith(habit.getFrequency().cadence().periodContaining(day));
        }
        return range;
    }

}
