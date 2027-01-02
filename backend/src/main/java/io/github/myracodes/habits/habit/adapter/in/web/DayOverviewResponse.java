package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.application.DayOverview;
import java.time.LocalDate;
import java.util.List;

public record DayOverviewResponse(
        LocalDate date,
        List<HabitProgressResponse> habits,
        ExperienceResponse experience,
        List<CategoryResponse> categories,
        List<PauseResponse> pauses,
        PreferencesDto preferences) {

    static DayOverviewResponse from(LocalDate date, DayOverview overview) {
        return new DayOverviewResponse(
                date,
                overview.habits().stream().map(HabitProgressResponse::from).toList(),
                ExperienceResponse.from(overview.experience()),
                overview.categories().stream().map(CategoryResponse::from).toList(),
                overview.pauses().stream().map(PauseResponse::from).toList(),
                PreferencesDto.from(overview.preferences()));
    }

}
