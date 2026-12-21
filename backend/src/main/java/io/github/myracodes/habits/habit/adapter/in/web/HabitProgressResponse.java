package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.application.HabitProgress;
import io.github.myracodes.habits.habit.domain.Achievements;
import io.github.myracodes.habits.habit.domain.CategoryId;
import java.util.List;
import java.util.UUID;

/**
 * One habit of the day overview, with what it achieved so far.
 *
 * @param categoryId the category of the habit, null when it is in none
 * @param streak periods in a row where the target was reached, the current one included once completed
 * @param bestStreak the longest streak so far
 * @param totalCheckIns check-ins so far
 * @param points experience points earned with this habit
 * @param badges the milestones reached, streaks first, smallest goals first
 */
public record HabitProgressResponse(
        UUID id,
        String name,
        FrequencyDto frequency,
        UUID categoryId,
        ProgressResponse progress,
        int streak,
        int bestStreak,
        int totalCheckIns,
        int points,
        List<BadgeResponse> badges) {

    static HabitProgressResponse from(HabitProgress habitProgress) {
        Achievements achievements = habitProgress.achievements();
        return new HabitProgressResponse(
                habitProgress.habit().getId().value(),
                habitProgress.habit().getName(),
                FrequencyDto.from(habitProgress.habit().getFrequency()),
                habitProgress.habit().getCategoryId().map(CategoryId::value).orElse(null),
                ProgressResponse.from(habitProgress.progress()),
                achievements.streak(),
                achievements.bestStreak(),
                achievements.totalCheckIns(),
                achievements.points(),
                achievements.badges().stream().map(BadgeResponse::from).toList());
    }

}
