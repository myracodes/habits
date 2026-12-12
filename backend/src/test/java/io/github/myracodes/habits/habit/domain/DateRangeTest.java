package io.github.myracodes.habits.habit.domain;

import static java.time.Month.DECEMBER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class DateRangeTest {

    private static final LocalDate MONDAY = LocalDate.of(2026, DECEMBER, 7);
    private static final LocalDate SUNDAY = LocalDate.of(2026, DECEMBER, 13);

    private final DateRange week = new DateRange(MONDAY, SUNDAY);

    @Test
    void containsItsFirstDayLastDayAndDaysInBetween() {
        assertThat(week.contains(MONDAY)).isTrue();
        assertThat(week.contains(MONDAY.plusDays(3))).isTrue();
        assertThat(week.contains(SUNDAY)).isTrue();
    }

    @Test
    void doesNotContainDaysOutside() {
        assertThat(week.contains(MONDAY.minusDays(1))).isFalse();
        assertThat(week.contains(SUNDAY.plusDays(1))).isFalse();
    }

    @Test
    void canBeASingleDay() {
        assertThat(new DateRange(MONDAY, MONDAY).contains(MONDAY)).isTrue();
    }

    @Test
    void rejectsAnEndBeforeTheStart() {
        assertThatThrownBy(() -> new DateRange(SUNDAY, MONDAY))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("must not be before");
    }

}
