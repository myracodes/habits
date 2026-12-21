package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.CategoryId;
import io.github.myracodes.habits.habit.domain.Habit;
import java.time.LocalDate;
import java.util.UUID;

/**
 * A habit. {@code categoryId} is null when the habit is in no category; {@code archivedOn}, the last day
 * an archived habit was followed, is null while it is followed.
 */
public record HabitResponse(UUID id, String name, FrequencyDto frequency, UUID categoryId, LocalDate archivedOn) {

    static HabitResponse from(Habit habit) {
        return new HabitResponse(
                habit.getId().value(),
                habit.getName(),
                FrequencyDto.from(habit.getFrequency()),
                habit.getCategoryId().map(CategoryId::value).orElse(null),
                habit.getArchivedOn().orElse(null));
    }

}
