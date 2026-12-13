package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.domain.Achievements;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.Progress;

/**
 * A habit with its progress over the current period, and what it achieved so far: one line of the "Today" screen.
 */
public record HabitProgress(Habit habit, Progress progress, Achievements achievements) {
}
