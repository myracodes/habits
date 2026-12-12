package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.Cadence;
import io.github.myracodes.habits.habit.domain.Frequency;
import jakarta.validation.constraints.NotNull;

/**
 * JSON shape of a frequency, in requests and responses: {"times": 3, "cadence": "DAILY"}.
 */
public record FrequencyDto(int times, @NotNull Cadence cadence) {

    static FrequencyDto from(Frequency frequency) {
        return new FrequencyDto(frequency.times(), frequency.cadence());
    }

    Frequency toDomain() {
        return new Frequency(times, cadence);
    }

}
