package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.PauseReason;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/**
 * Body of {@code PUT /api/pauses/{pauseId}}.
 *
 * @param reason an unknown one is refused when the JSON is read, with 400
 * @param start the first day of the pause
 * @param end its last day, included: the same as the first one for a single day
 */
public record SavePauseRequest(@NotNull PauseReason reason, @NotNull LocalDate start, @NotNull LocalDate end) {

    /** The days of the pause. An end before the start is refused here, by the domain, with 400. */
    DateRange range() {
        return new DateRange(start, end);
    }

}
