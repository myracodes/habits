package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.Progress;

/**
 * A habit with its progress over the current period, its streak and its points: one line of the "Today" screen.
 *
 * @param streak periods in a row where the target was reached, see {@link Habit#streak}
 * @param points experience points earned with this habit, see {@link Habit#points}
 */
public record HabitProgress(Habit habit, Progress progress, int streak, int points) {
}
