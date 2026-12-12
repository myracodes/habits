package io.github.myracodes.habits.habit.domain;

import static java.time.Month.DECEMBER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;

class ProgressTest {

    private static final LocalDate MONDAY = LocalDate.of(2026, DECEMBER, 7);
    private static final LocalDate SATURDAY = LocalDate.of(2026, DECEMBER, 12);
    private static final LocalDate SUNDAY = LocalDate.of(2026, DECEMBER, 13);
    private static final DateRange WEEK = new DateRange(MONDAY, SUNDAY);
    private static final HabitId HABIT_ID = HabitId.newId();

    @Test
    void countsItsCheckIns() {
        Progress progress = new Progress(WEEK, checkInsOn(MONDAY, SATURDAY), 3);

        assertThat(progress.done()).isEqualTo(2);
    }

    @Test
    void isNotCompletedBelowTheTarget() {
        Progress progress = new Progress(WEEK, checkInsOn(MONDAY, SATURDAY), 3);

        assertThat(progress.isCompleted()).isFalse();
        assertThat(progress.remaining()).isEqualTo(1);
    }

    @Test
    void isCompletedWhenTheTargetIsReached() {
        Progress progress = new Progress(WEEK, checkInsOn(MONDAY, SATURDAY, SUNDAY), 3);

        assertThat(progress.isCompleted()).isTrue();
        assertThat(progress.remaining()).isZero();
    }

    @Test
    void staysCompletedAboveTheTarget() {
        Progress progress = new Progress(WEEK, checkInsOn(MONDAY, SATURDAY, SATURDAY, SUNDAY), 3);

        assertThat(progress.isCompleted()).isTrue();
        assertThat(progress.remaining()).isZero();
    }

    @Test
    void listsTheCheckInsOldestFirst() {
        Progress progress = new Progress(WEEK, checkInsOn(SUNDAY, MONDAY, SATURDAY), 3);

        assertThat(progress.checkIns())
                .extracting(CheckIn::date)
                .containsExactly(MONDAY, SATURDAY, SUNDAY);
    }

    @Test
    void cannotBeChangedThroughItsCheckIns() {
        Progress progress = new Progress(WEEK, checkInsOn(MONDAY), 3);

        assertThatThrownBy(() -> progress.checkIns().addAll(checkInsOn(SATURDAY)))
                .isInstanceOf(UnsupportedOperationException.class);
    }

    @Test
    void rejectsACheckInOutsideThePeriod() {
        assertThatThrownBy(() -> new Progress(WEEK, checkInsOn(SUNDAY.plusDays(1)), 3))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("outside the period");
    }

    @Test
    void rejectsATargetBelowOne() {
        assertThatThrownBy(() -> new Progress(WEEK, List.of(), 0))
                .isInstanceOf(IllegalArgumentException.class);
    }

    private static List<CheckIn> checkInsOn(LocalDate... dates) {
        return Arrays.stream(dates)
                .map(date -> new CheckIn(CheckInId.newId(), HABIT_ID, date))
                .toList();
    }

}
