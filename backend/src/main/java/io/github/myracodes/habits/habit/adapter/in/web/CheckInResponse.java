package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.CheckIn;
import java.time.LocalDate;
import java.util.UUID;

public record CheckInResponse(UUID id, UUID habitId, LocalDate date) {

    static CheckInResponse from(CheckIn checkIn) {
        return new CheckInResponse(checkIn.id().value(), checkIn.habitId().value(), checkIn.date());
    }

}
