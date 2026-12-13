package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.Progress;

/**
 * A habit with its progress over the current period, and its streak: one line of the "Today" screen.
 *
 * @param streak periods in a row where the target was reached, see {@link Habit#streak}
 */
public record HabitProgress(Habit habit, Progress progress, int streak) {
}
