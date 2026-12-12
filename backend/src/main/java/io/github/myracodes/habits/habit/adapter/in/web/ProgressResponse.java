package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.Progress;
import java.time.LocalDate;
import java.util.List;

/**
 * Progress of a habit over its current period. The check-ins are listed, oldest first,
 * so that the app can undo one of them.
 */
public record ProgressResponse(
        int done,
        int target,
        boolean completed,
        LocalDate periodStart,
        LocalDate periodEnd,
        List<CheckInResponse> checkIns) {

    static ProgressResponse from(Progress progress) {
        return new ProgressResponse(
                progress.done(),
                progress.target(),
                progress.isCompleted(),
                progress.period().start(),
                progress.period().end(),
                progress.checkIns().stream().map(CheckInResponse::from).toList());
    }

}
