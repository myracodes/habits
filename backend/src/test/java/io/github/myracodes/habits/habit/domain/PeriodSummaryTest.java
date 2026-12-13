package io.github.myracodes.habits.habit.domain;

import static java.time.Month.DECEMBER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class PeriodSummaryTest {

    private static final DateRange WEEK =
            new DateRange(LocalDate.of(2026, DECEMBER, 7), LocalDate.of(2026, DECEMBER, 13));

    @Test
    void isCompletedOnceTheTargetIsReached() {
        assertThat(new PeriodSummary(WEEK, 2, 2).isCompleted()).isTrue();
        assertThat(new PeriodSummary(WEEK, 3, 2).isCompleted()).isTrue();
    }

    @Test
    void isNotCompletedBelowTheTarget() {
        assertThat(new PeriodSummary(WEEK, 1, 2).isCompleted()).isFalse();
        assertThat(new PeriodSummary(WEEK, 0, 2).isCompleted()).isFalse();
    }

    @Test
    void rejectsANegativeNumberOfCheckIns() {
        assertThatThrownBy(() -> new PeriodSummary(WEEK, -1, 2))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("negative");
    }

    @Test
    void rejectsATargetBelowOne() {
        assertThatThrownBy(() -> new PeriodSummary(WEEK, 0, 0))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at least 1");
    }

}
