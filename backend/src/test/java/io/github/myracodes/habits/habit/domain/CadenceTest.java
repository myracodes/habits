package io.github.myracodes.habits.habit.domain;

import static io.github.myracodes.habits.habit.domain.Cadence.DAILY;
import static io.github.myracodes.habits.habit.domain.Cadence.MONTHLY;
import static io.github.myracodes.habits.habit.domain.Cadence.WEEKLY;
import static io.github.myracodes.habits.habit.domain.Cadence.YEARLY;
import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class CadenceTest {

    @ParameterizedTest(name = "{0}")
    @CsvSource(textBlock = """
            'a day is its own period',                              DAILY,   2026-12-12, 2026-12-12, 2026-12-12
            'a Saturday belongs to the week from Monday to Sunday', WEEKLY,  2026-12-12, 2026-12-07, 2026-12-13
            'a Monday starts its week',                             WEEKLY,  2026-12-07, 2026-12-07, 2026-12-13
            'a Sunday ends its week',                               WEEKLY,  2026-12-13, 2026-12-07, 2026-12-13
            'a week can span two years',                            WEEKLY,  2026-12-31, 2026-12-28, 2027-01-03
            'a month runs from its first to its last day',          MONTHLY, 2026-12-12, 2026-12-01, 2026-12-31
            'February has 28 days in 2026',                         MONTHLY, 2026-02-10, 2026-02-01, 2026-02-28
            'February has 29 days in a leap year',                  MONTHLY, 2028-02-10, 2028-02-01, 2028-02-29
            'a year runs from January to December',                 YEARLY,  2026-12-12, 2026-01-01, 2026-12-31
            'the first of January starts its year',                 YEARLY,  2027-01-01, 2027-01-01, 2027-12-31
            """)
    void findsThePeriodContainingADay(String description, Cadence cadence, LocalDate day,
            LocalDate expectedStart, LocalDate expectedEnd) {
        assertThat(cadence.periodContaining(day)).isEqualTo(new DateRange(expectedStart, expectedEnd));
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(textBlock = """
            'the day before a day',                    DAILY,   2026-12-12, 2026-12-12, 2026-12-11, 2026-12-11
            'the week before a week',                  WEEKLY,  2026-12-07, 2026-12-13, 2026-11-30, 2026-12-06
            'the month before, with its own length',   MONTHLY, 2026-03-01, 2026-03-31, 2026-02-01, 2026-02-28
            'the period before can be in another year', MONTHLY, 2027-01-01, 2027-01-31, 2026-12-01, 2026-12-31
            'the year before a year',                  YEARLY,  2026-01-01, 2026-12-31, 2025-01-01, 2025-12-31
            """)
    void findsThePeriodBeforeAPeriod(String description, Cadence cadence, LocalDate start, LocalDate end,
            LocalDate expectedStart, LocalDate expectedEnd) {
        assertThat(cadence.periodBefore(new DateRange(start, end)))
                .isEqualTo(new DateRange(expectedStart, expectedEnd));
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(textBlock = """
            'the day after a day',                    DAILY,   2026-12-12, 2026-12-12, 2026-12-13, 2026-12-13
            'the week after a week',                  WEEKLY,  2026-12-07, 2026-12-13, 2026-12-14, 2026-12-20
            'the month after, with its own length',   MONTHLY, 2026-01-01, 2026-01-31, 2026-02-01, 2026-02-28
            'the period after can be in another year', MONTHLY, 2026-12-01, 2026-12-31, 2027-01-01, 2027-01-31
            'the year after a year',                  YEARLY,  2026-01-01, 2026-12-31, 2027-01-01, 2027-12-31
            """)
    void findsThePeriodAfterAPeriod(String description, Cadence cadence, LocalDate start, LocalDate end,
            LocalDate expectedStart, LocalDate expectedEnd) {
        assertThat(cadence.periodAfter(new DateRange(start, end)))
                .isEqualTo(new DateRange(expectedStart, expectedEnd));
    }

    @Test
    void theDailyPeriodsOfARangeAreItsDays() {
        assertThat(DAILY.periodsOverlapping(range("2026-12-07", "2026-12-09"))).containsExactly(
                range("2026-12-07", "2026-12-07"),
                range("2026-12-08", "2026-12-08"),
                range("2026-12-09", "2026-12-09"));
    }

    @Test
    void theWeeklyPeriodsOfARangeAreWholeWeeks() {
        // From a Wednesday to the next Tuesday.
        assertThat(WEEKLY.periodsOverlapping(range("2026-12-09", "2026-12-15"))).containsExactly(
                range("2026-12-07", "2026-12-13"),
                range("2026-12-14", "2026-12-20"));
    }

    @Test
    void theMonthlyPeriodsOfARangeAreWholeMonths() {
        assertThat(MONTHLY.periodsOverlapping(range("2026-12-15", "2027-02-10"))).containsExactly(
                range("2026-12-01", "2026-12-31"),
                range("2027-01-01", "2027-01-31"),
                range("2027-02-01", "2027-02-28"));
    }

    @Test
    void aRangeInsideAPeriodOverlapsThatPeriodOnly() {
        assertThat(MONTHLY.periodsOverlapping(range("2026-12-07", "2026-12-13")))
                .containsExactly(range("2026-12-01", "2026-12-31"));
        assertThat(YEARLY.periodsOverlapping(range("2026-12-07", "2026-12-13")))
                .containsExactly(range("2026-01-01", "2026-12-31"));
    }

    private static DateRange range(String start, String end) {
        return new DateRange(LocalDate.parse(start), LocalDate.parse(end));
    }

}
