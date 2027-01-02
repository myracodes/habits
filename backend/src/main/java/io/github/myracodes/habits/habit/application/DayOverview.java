package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.domain.Category;
import io.github.myracodes.habits.habit.domain.Experience;
import io.github.myracodes.habits.habit.domain.Pause;
import io.github.myracodes.habits.habit.domain.Preferences;
import java.util.List;

/**
 * The data of the "Today" screen: the user's habits, sorted by name, the experience they earned, the
 * user's categories, in their order, their pauses and their preferences.
 *
 * @param experience the points of all the habits, and the level they give
 * @param pauses all of them, past and to come, the oldest first: the app needs them for its streaks
 *     and its calendars
 */
public record DayOverview(
        List<HabitProgress> habits,
        Experience experience,
        List<Category> categories,
        List<Pause> pauses,
        Preferences preferences) {
}
