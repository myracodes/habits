package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.application.HabitHistory;
import io.github.myracodes.habits.habit.domain.DateRange;
import java.time.LocalDate;
import java.util.List;

public record HistoryResponse(LocalDate from, LocalDate to, List<HabitHistoryResponse> habits) {

    static HistoryResponse from(DateRange range, List<HabitHistory> habits) {
        return new HistoryResponse(
                range.start(),
                range.end(),
                habits.stream().map(HabitHistoryResponse::from).toList());
    }

}
