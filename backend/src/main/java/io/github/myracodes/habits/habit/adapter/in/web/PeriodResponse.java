package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.PeriodSummary;
import java.time.LocalDate;

/** One period of a habit (a day, a week, a month or a year): its check-ins out of the target. */
public record PeriodResponse(LocalDate start, LocalDate end, int done, int target, boolean completed) {

    static PeriodResponse from(PeriodSummary summary) {
        return new PeriodResponse(
                summary.period().start(),
                summary.period().end(),
                summary.done(),
                summary.target(),
                summary.isCompleted());
    }

}
