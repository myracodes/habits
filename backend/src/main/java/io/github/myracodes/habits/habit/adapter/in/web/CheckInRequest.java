package io.github.myracodes.habits.habit.adapter.in.web;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Body of {@code PUT /api/check-ins/{checkInId}}.
 * The date is the phone's local day at the time of the tap, not the day the server receives it.
 */
public record CheckInRequest(@NotNull UUID habitId, @NotNull LocalDate date) {
}
