package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.Progress;

/**
 * A habit with its progress over the current period: one line of the "Today" screen.
 */
public record HabitProgress(Habit habit, Progress progress) {
}
