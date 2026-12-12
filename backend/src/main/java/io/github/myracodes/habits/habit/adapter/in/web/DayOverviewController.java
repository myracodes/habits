package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.application.GetDayOverviewUseCase;
import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/days")
public class DayOverviewController {

    private final GetDayOverviewUseCase getDayOverview;

    public DayOverviewController(GetDayOverviewUseCase getDayOverview) {
        this.getDayOverview = getDayOverview;
    }

    /** The user's habits with their progress on that day. The day is the phone's local day, e.g. 2026-12-12. */
    @GetMapping("/{date}")
    public DayOverviewResponse overview(
            @AuthenticationPrincipal UserId user,
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        List<HabitProgressResponse> habits = getDayOverview.overviewOn(user, date).stream()
                .map(HabitProgressResponse::from)
                .toList();
        return new DayOverviewResponse(date, habits);
    }

}
