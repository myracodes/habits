package io.github.myracodes.habits.habit.domain;

import static java.time.Month.DECEMBER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class ProgressTest {

    private static final LocalDate DAY = LocalDate.of(2026, DECEMBER, 12);
    private static final DateRange PERIOD = new DateRange(DAY, DAY);

    @Test
    void isNotCompletedBelowTheTarget() {
        Progress progress = new Progress(PERIOD, 2, 3);

        assertThat(progress.isCompleted()).isFalse();
        assertThat(progress.remaining()).isEqualTo(1);
    }

    @Test
    void isCompletedWhenTheTargetIsReached() {
        Progress progress = new Progress(PERIOD, 3, 3);

        assertThat(progress.isCompleted()).isTrue();
        assertThat(progress.remaining()).isZero();
    }

    @Test
    void staysCompletedAboveTheTarget() {
        Progress progress = new Progress(PERIOD, 4, 3);

        assertThat(progress.isCompleted()).isTrue();
        assertThat(progress.remaining()).isZero();
    }

    @Test
    void rejectsANegativeCount() {
        assertThatThrownBy(() -> new Progress(PERIOD, -1, 3))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void rejectsATargetBelowOne() {
        assertThatThrownBy(() -> new Progress(PERIOD, 0, 0))
                .isInstanceOf(IllegalArgumentException.class);
    }

}
