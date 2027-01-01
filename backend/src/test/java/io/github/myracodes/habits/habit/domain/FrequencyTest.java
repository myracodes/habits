package io.github.myracodes.habits.habit.domain;

import static java.time.DayOfWeek.MONDAY;
import static java.time.DayOfWeek.SUNDAY;
import static java.time.DayOfWeek.THURSDAY;
import static java.time.DayOfWeek.TUESDAY;
import static java.time.Month.APRIL;
import static java.time.Month.DECEMBER;
import static java.time.Month.FEBRUARY;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;

class FrequencyTest {

    // Sunday 13 December 2026, and the days around it.
    private static final LocalDate SUNDAY_13 = LocalDate.of(2026, DECEMBER, 13);
    private static final LocalDate MONDAY_7 = SUNDAY_13.minusDays(6);
    private static final LocalDate SUNDAY_6 = SUNDAY_13.minusDays(7);

    @Test
    void factoryMethodsSetTheCadence() {
        assertThat(Frequency.daily(3)).isEqualTo(new Frequency(3, Cadence.DAILY));
        assertThat(Frequency.weekly(1)).isEqualTo(new Frequency(1, Cadence.WEEKLY));
        assertThat(Frequency.monthly(2)).isEqualTo(new Frequency(2, Cadence.MONTHLY));
        assertThat(Frequency.yearly(1)).isEqualTo(new Frequency(1, Cadence.YEARLY));
    }

    @ParameterizedTest
    @ValueSource(ints = {0, -1})
    void rejectsLessThanOnce(int times) {
        assertThatThrownBy(() -> Frequency.daily(times))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at least 1");
    }

    @Test
    void rejectsAMissingCadence() {
        assertThatThrownBy(() -> new Frequency(1, null))
                .isInstanceOf(NullPointerException.class);
    }

    @ParameterizedTest
    @EnumSource(Cadence.class)
    void isDueEveryDayUnlessDaysAreChosen(Cadence cadence) {
        Frequency frequency = new Frequency(1, cadence);

        assertThat(frequency.days()).isEqualTo(Frequency.EVERY_DAY);
        assertThat(MONDAY_7.datesUntil(MONDAY_7.plusWeeks(1))).allMatch(frequency::isDueOn);
    }

    @Test
    void aDailyHabitIsDueOnTheChosenDaysOnly() {
        Frequency sundays = Frequency.daily(1, Set.of(SUNDAY));

        assertThat(sundays.isDueOn(SUNDAY_13)).isTrue();
        assertThat(sundays.isDueOn(MONDAY_7)).isFalse();
    }

    @Test
    void keepsTheDaysFromMondayToSunday() {
        assertThat(Frequency.daily(1, Set.of(SUNDAY, TUESDAY, MONDAY)).days())
                .containsExactly(MONDAY, TUESDAY, SUNDAY);
    }

    @Test
    void theSameDaysMakeTheSameFrequency() {
        assertThat(Frequency.daily(1, Set.of(SUNDAY))).isEqualTo(Frequency.daily(1, EnumSet.of(SUNDAY)));
        assertThat(Frequency.daily(1, EnumSet.allOf(DayOfWeek.class))).isEqualTo(Frequency.daily(1));
    }

    @Test
    void itsDaysCannotBeChangedAfterwards() {
        Set<DayOfWeek> days = EnumSet.of(SUNDAY);
        Frequency frequency = Frequency.daily(1, days);

        days.add(MONDAY);

        assertThat(frequency.days()).containsExactly(SUNDAY);
        assertThatThrownBy(() -> frequency.days().add(MONDAY))
                .isInstanceOf(UnsupportedOperationException.class);
    }

    @Test
    void rejectsNoDay() {
        assertThatThrownBy(() -> Frequency.daily(1, Set.of()))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("days must not be empty");
    }

    @ParameterizedTest
    @EnumSource(value = Cadence.class, names = {"WEEKLY", "MONTHLY", "YEARLY"})
    void daysCanOnlyBeChosenForADailyHabit(Cadence cadence) {
        assertThatThrownBy(() -> new Frequency(2, cadence, Set.of(TUESDAY, THURSDAY), MonthRange.WHOLE_YEAR))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("only be chosen for a daily habit");
    }

    @ParameterizedTest
    @EnumSource(Cadence.class)
    void isForTheWholeYearUnlessMonthsAreChosen(Cadence cadence) {
        assertThat(new Frequency(1, cadence).months()).isEqualTo(MonthRange.WHOLE_YEAR);
    }

    @Test
    void aYearlyHabitMayHaveItsMonths() {
        MonthRange spring = new MonthRange(FEBRUARY, APRIL);

        assertThat(Frequency.yearly(1, spring).months()).isEqualTo(spring);
        assertThat(Frequency.yearly(1, spring)).isNotEqualTo(Frequency.yearly(1));
    }

    @Test
    void aYearlyHabitIsDueOutsideItsMonthsToo() {
        // Sunday 13 December: its months only tell when to show it, they do not change what counts.
        assertThat(Frequency.yearly(1, new MonthRange(FEBRUARY, APRIL)).isDueOn(SUNDAY_13)).isTrue();
    }

    @ParameterizedTest
    @EnumSource(value = Cadence.class, names = {"DAILY", "WEEKLY", "MONTHLY"})
    void monthsCanOnlyBeChosenForAYearlyHabit(Cadence cadence) {
        MonthRange spring = new MonthRange(FEBRUARY, APRIL);

        assertThatThrownBy(() -> new Frequency(1, cadence, Frequency.EVERY_DAY, spring))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("only be chosen for a yearly habit");
    }

    @Test
    void rejectsMissingMonths() {
        assertThatThrownBy(() -> Frequency.yearly(1, null)).isInstanceOf(NullPointerException.class);
    }

    @Test
    void thePeriodBeforeIsTheDayBeforeThatIsDue() {
        Frequency sundays = Frequency.daily(1, Set.of(SUNDAY));
        Frequency tuesdaysAndThursdays = Frequency.daily(1, Set.of(TUESDAY, THURSDAY));
        LocalDate tuesday8 = MONDAY_7.plusDays(1);
        LocalDate thursday3 = MONDAY_7.minusDays(4);

        assertThat(sundays.periodBefore(day(SUNDAY_13))).isEqualTo(day(SUNDAY_6));
        // From a day that is not due too: the day overview of a Monday.
        assertThat(sundays.periodBefore(day(MONDAY_7))).isEqualTo(day(SUNDAY_6));
        assertThat(tuesdaysAndThursdays.periodBefore(day(tuesday8))).isEqualTo(day(thursday3));
    }

    @Test
    void thePeriodBeforeIsUnchangedWhenEveryDayIsDue() {
        assertThat(Frequency.daily(1).periodBefore(day(SUNDAY_13))).isEqualTo(day(SUNDAY_13.minusDays(1)));
        assertThat(Frequency.weekly(1).periodBefore(new DateRange(MONDAY_7, SUNDAY_13)))
                .isEqualTo(new DateRange(MONDAY_7.minusWeeks(1), SUNDAY_6));
    }

    @Test
    void periodsOverlappingARangeAreTheDaysThatAreDue() {
        Frequency tuesdaysAndThursdays = Frequency.daily(1, Set.of(TUESDAY, THURSDAY));

        assertThat(tuesdaysAndThursdays.periodsOverlapping(new DateRange(MONDAY_7, SUNDAY_13)))
                .containsExactly(day(MONDAY_7.plusDays(1)), day(MONDAY_7.plusDays(3)));
    }

    private static DateRange day(LocalDate day) {
        return new DateRange(day, day);
    }

}
