package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.application.HabitProgress;
import java.util.UUID;

/**
 * One habit of the day overview.
 *
 * @param streak periods in a row where the target was reached, the current one included once completed
 * @param points experience points earned with this habit
 */
public record HabitProgressResponse(
        UUID id, String name, FrequencyDto frequency, ProgressResponse progress, int streak, int points) {

    static HabitProgressResponse from(HabitProgress habitProgress) {
        return new HabitProgressResponse(
                habitProgress.habit().getId().value(),
                habitProgress.habit().getName(),
                FrequencyDto.from(habitProgress.habit().getFrequency()),
                ProgressResponse.from(habitProgress.progress()),
                habitProgress.streak(),
                habitProgress.points());
    }

}
