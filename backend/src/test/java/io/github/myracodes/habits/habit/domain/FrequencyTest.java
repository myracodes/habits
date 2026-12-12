package io.github.myracodes.habits.habit.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class FrequencyTest {

    @Test
    void factoryMethodsSetTheCadence() {
        assertThat(Frequency.daily(3)).isEqualTo(new Frequency(3, Cadence.DAILY));
        assertThat(Frequency.weekly(1)).isEqualTo(new Frequency(1, Cadence.WEEKLY));
        assertThat(Frequency.monthly(2)).isEqualTo(new Frequency(2, Cadence.MONTHLY));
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

}
