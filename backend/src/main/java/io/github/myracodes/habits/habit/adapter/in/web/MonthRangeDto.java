package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.MonthRange;
import jakarta.validation.constraints.NotNull;
import java.time.Month;

/**
 * JSON shape of months in a row, both included, in requests and responses: {"first": 2, "last": 4} for
 * February to April. Jackson writes a Month as its number, from 1 to 12, as in an ISO day.
 */
public record MonthRangeDto(@NotNull Month first, @NotNull Month last) {

    static MonthRangeDto from(MonthRange months) {
        return new MonthRangeDto(months.first(), months.last());
    }

    MonthRange toDomain() {
        return new MonthRange(first, last);
    }

}
