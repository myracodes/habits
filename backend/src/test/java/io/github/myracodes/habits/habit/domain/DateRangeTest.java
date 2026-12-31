package io.github.myracodes.habits.habit.domain;

import static java.time.Month.DECEMBER;
import static java.time.Month.JANUARY;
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
    void spanWithCoversBothRanges() {
        DateRange tenDaysBefore = new DateRange(MONDAY.minusDays(10), MONDAY.minusDays(1));

        assertThat(tenDaysBefore.spanWith(week)).isEqualTo(new DateRange(MONDAY.minusDays(10), SUNDAY));
        assertThat(week.spanWith(tenDaysBefore)).isEqualTo(new DateRange(MONDAY.minusDays(10), SUNDAY));
    }

    @Test
    void spanWithARangeInsideKeepsTheOuterRange() {
        DateRange wednesday = new DateRange(MONDAY.plusDays(2), MONDAY.plusDays(2));

        assertThat(week.spanWith(wednesday)).isEqualTo(week);
    }

    @Test
    void overlapsARangeWithADayInCommon() {
        assertThat(week.overlaps(week)).isTrue();
        assertThat(week.overlaps(new DateRange(MONDAY.minusDays(3), MONDAY))).isTrue();
        assertThat(week.overlaps(new DateRange(SUNDAY, SUNDAY.plusDays(3)))).isTrue();
        assertThat(week.overlaps(new DateRange(MONDAY.plusDays(2), MONDAY.plusDays(2)))).as("inside").isTrue();
        assertThat(week.overlaps(new DateRange(MONDAY.minusDays(1), SUNDAY.plusDays(1)))).as("around").isTrue();
    }

    @Test
    void doesNotOverlapTheRangesJustBeforeAndAfter() {
        assertThat(week.overlaps(new DateRange(MONDAY.minusDays(3), MONDAY.minusDays(1)))).isFalse();
        assertThat(week.overlaps(new DateRange(SUNDAY.plusDays(1), SUNDAY.plusDays(3)))).isFalse();
    }

    @Test
    void lengthCountsBothEnds() {
        assertThat(week.length()).isEqualTo(7);
        assertThat(new DateRange(MONDAY, MONDAY).length()).isEqualTo(1);
        assertThat(new DateRange(LocalDate.of(2028, JANUARY, 1), LocalDate.of(2028, DECEMBER, 31)).length())
                .as("a leap year")
                .isEqualTo(366);
    }

    @Test
    void rejectsAnEndBeforeTheStart() {
        assertThatThrownBy(() -> new DateRange(SUNDAY, MONDAY))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("must not be before");
    }

}
