package io.github.myracodes.habits.habit.domain;

import static java.time.Month.APRIL;
import static java.time.Month.DECEMBER;
import static java.time.Month.FEBRUARY;
import static java.time.Month.JANUARY;
import static java.time.Month.MARCH;
import static java.time.Month.NOVEMBER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class MonthRangeTest {

    @Test
    void theWholeYearGoesFromJanuaryToDecember() {
        assertThat(MonthRange.WHOLE_YEAR).isEqualTo(new MonthRange(JANUARY, DECEMBER));
    }

    @Test
    void mayBeASingleMonth() {
        assertThatCode(() -> new MonthRange(MARCH, MARCH)).doesNotThrowAnyException();
    }

    @Test
    void rejectsMonthsFromOneYearToTheNext() {
        assertThatThrownBy(() -> new MonthRange(NOVEMBER, FEBRUARY))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("last month must not be before the first one, got NOVEMBER to FEBRUARY");
    }

    @Test
    void rejectsAMissingMonth() {
        assertThatThrownBy(() -> new MonthRange(null, APRIL)).isInstanceOf(NullPointerException.class);
        assertThatThrownBy(() -> new MonthRange(APRIL, null)).isInstanceOf(NullPointerException.class);
    }

}
