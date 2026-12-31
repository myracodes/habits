package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.Pause;
import io.github.myracodes.habits.habit.domain.PauseReason;
import java.time.LocalDate;
import java.util.UUID;

/** A pause, from its first day to its last one, both included. */
public record PauseResponse(UUID id, PauseReason reason, LocalDate start, LocalDate end) {

    static PauseResponse from(Pause pause) {
        return new PauseResponse(
                pause.getId().value(), pause.getReason(), pause.getRange().start(), pause.getRange().end());
    }

}
