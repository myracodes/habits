package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.application.GetHistoryUseCase;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/history")
public class HistoryController {

    private final GetHistoryUseCase getHistory;

    public HistoryController(GetHistoryUseCase getHistory) {
        this.getHistory = getHistory;
    }

    /**
     * The user's habits with what they did from one day to another, both included, at most a year:
     * e.g. {@code /api/history?from=2026-12-07&to=2026-12-13}.
     */
    @GetMapping
    public HistoryResponse history(
            @AuthenticationPrincipal UserId user,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        // A range that ends before it starts is refused here, with a 400.
        DateRange range = new DateRange(from, to);
        return HistoryResponse.from(range, getHistory.historyDuring(user, range));
    }

}
