package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.Cadence;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.MonthRange;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.time.DayOfWeek;
import java.util.Set;

/**
 * JSON shape of a frequency, in requests and responses:
 * {"times": 1, "cadence": "DAILY", "days": ["SATURDAY", "SUNDAY"], "months": {"first": 1, "last": 12}},
 * the days from Monday to Sunday.
 *
 * <p>A request may leave the days out: the habit is then due every day. It may leave the months out
 * too: all year round. The app sent neither before they existed, and a phone may still hold such a
 * change, saved while offline.
 */
public record FrequencyDto(
        int times, @NotNull Cadence cadence, Set<DayOfWeek> days, @Valid MonthRangeDto months) {

    static FrequencyDto from(Frequency frequency) {
        return new FrequencyDto(
                frequency.times(),
                frequency.cadence(),
                frequency.days(),
                MonthRangeDto.from(frequency.months()));
    }

    Frequency toDomain() {
        return new Frequency(
                times,
                cadence,
                days == null ? Frequency.EVERY_DAY : days,
                months == null ? MonthRange.WHOLE_YEAR : months.toDomain());
    }

}
