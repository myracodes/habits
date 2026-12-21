package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.CategoryId;
import io.github.myracodes.habits.habit.domain.Habit;
import java.util.UUID;

/** A habit. {@code categoryId} is null when the habit is in no category. */
public record HabitResponse(UUID id, String name, FrequencyDto frequency, UUID categoryId) {

    static HabitResponse from(Habit habit) {
        return new HabitResponse(
                habit.getId().value(),
                habit.getName(),
                FrequencyDto.from(habit.getFrequency()),
                habit.getCategoryId().map(CategoryId::value).orElse(null));
    }

}
