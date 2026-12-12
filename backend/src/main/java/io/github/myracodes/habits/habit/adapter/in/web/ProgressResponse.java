package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.Progress;
import java.time.LocalDate;

public record ProgressResponse(int done, int target, boolean completed, LocalDate periodStart, LocalDate periodEnd) {

    static ProgressResponse from(Progress progress) {
        return new ProgressResponse(
                progress.done(),
                progress.target(),
                progress.isCompleted(),
                progress.period().start(),
                progress.period().end());
    }

}
