package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.History;

/** One habit of the history, with what it did during the range. */
public record HabitHistory(Habit habit, History history) {
}
