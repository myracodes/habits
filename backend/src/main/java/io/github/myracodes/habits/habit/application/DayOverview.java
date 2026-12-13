package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.domain.Experience;
import java.util.List;

/**
 * The data of the "Today" screen: the user's habits, sorted by name, and the experience they earned.
 *
 * @param experience the points of all the habits, and the level they give
 */
public record DayOverview(List<HabitProgress> habits, Experience experience) {
}
