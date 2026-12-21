package io.github.myracodes.habits.habit.adapter.in.web;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/**
 * Body of {@code PUT /api/habits/{habitId}/archive}.
 * The day is the phone's local day when the user archived the habit: the last day it was followed.
 */
public record ArchiveHabitRequest(@NotNull LocalDate day) {
}
