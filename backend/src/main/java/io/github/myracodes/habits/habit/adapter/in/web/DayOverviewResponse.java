package io.github.myracodes.habits.habit.adapter.in.web;

import java.time.LocalDate;
import java.util.List;

public record DayOverviewResponse(LocalDate date, List<HabitProgressResponse> habits) {
}
