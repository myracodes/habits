package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.Habit;
import java.util.UUID;

public record HabitResponse(UUID id, String name, FrequencyDto frequency) {

    static HabitResponse from(Habit habit) {
        return new HabitResponse(habit.getId().value(), habit.getName(), FrequencyDto.from(habit.getFrequency()));
    }

}
