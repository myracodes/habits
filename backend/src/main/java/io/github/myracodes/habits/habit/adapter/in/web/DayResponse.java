package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.CheckInCount;
import java.time.LocalDate;

/** How many times a habit was checked in on one day. */
public record DayResponse(LocalDate date, int done) {

    static DayResponse from(CheckInCount count) {
        return new DayResponse(count.date(), count.count());
    }

}
