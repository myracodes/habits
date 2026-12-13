package io.github.myracodes.habits.habit.domain;

import static java.time.Month.DECEMBER;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class CheckInCountTest {

    @ParameterizedTest
    @ValueSource(ints = {0, -1})
    void rejectsACountBelowOne(int count) {
        // A day without check-ins has no count at all.
        assertThatThrownBy(() -> new CheckInCount(HabitId.newId(), LocalDate.of(2026, DECEMBER, 12), count))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at least 1");
    }

}
