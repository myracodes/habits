package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.application.HabitHistory;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * One habit of the history.
 *
 * @param archivedOn the last day an archived habit was followed, null while it is followed
 * @param days the days of the range with check-ins, oldest first
 * @param periods every period overlapping the range, oldest first, from the one of the first check-in,
 *     up to the archive
 */
public record HabitHistoryResponse(
        UUID id,
        String name,
        FrequencyDto frequency,
        LocalDate archivedOn,
        List<DayResponse> days,
        List<PeriodResponse> periods) {

    static HabitHistoryResponse from(HabitHistory line) {
        return new HabitHistoryResponse(
                line.habit().getId().value(),
                line.habit().getName(),
                FrequencyDto.from(line.habit().getFrequency()),
                line.habit().getArchivedOn().orElse(null),
                line.history().days().stream().map(DayResponse::from).toList(),
                line.history().periods().stream().map(PeriodResponse::from).toList());
    }

}
