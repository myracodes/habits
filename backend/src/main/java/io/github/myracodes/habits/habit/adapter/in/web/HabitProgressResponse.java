package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.application.HabitProgress;
import java.util.UUID;

public record HabitProgressResponse(UUID id, String name, FrequencyDto frequency, ProgressResponse progress) {

    static HabitProgressResponse from(HabitProgress habitProgress) {
        return new HabitProgressResponse(
                habitProgress.habit().getId().value(),
                habitProgress.habit().getName(),
                FrequencyDto.from(habitProgress.habit().getFrequency()),
                ProgressResponse.from(habitProgress.progress()));
    }

}
