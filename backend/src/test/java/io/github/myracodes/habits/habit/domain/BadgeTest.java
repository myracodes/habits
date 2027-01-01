package io.github.myracodes.habits.habit.domain;

import static io.github.myracodes.habits.habit.domain.Badge.Kind.CHECK_INS;
import static io.github.myracodes.habits.habit.domain.Badge.Kind.STREAK;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class BadgeTest {

    @Test
    void earnsNothingWithoutCheckIns() {
        assertThat(Badge.earned(Cadence.DAILY, 0, 0)).isEmpty();
    }

    @Test
    void earnsAStreakBadgeForEachGoalTheBestStreakReached() {
        assertThat(Badge.earned(Cadence.DAILY, 45, 0))
                .containsExactly(new Badge(STREAK, 7), new Badge(STREAK, 30));
    }

    @Test
    void earnsACheckInBadgeForEachGoalReached() {
        assertThat(Badge.earned(Cadence.DAILY, 0, 100)).containsExactly(
                new Badge(CHECK_INS, 1),
                new Badge(CHECK_INS, 10),
                new Badge(CHECK_INS, 50),
                new Badge(CHECK_INS, 100));
    }

    @Test
    void listsStreaksFirst() {
        assertThat(Badge.earned(Cadence.DAILY, 7, 1))
                .containsExactly(new Badge(STREAK, 7), new Badge(CHECK_INS, 1));
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(textBlock = """
            'days: a week, a month, about a season and a year', DAILY,   7,  30, 100, 365
            'weeks: about a month, a season, half a year, a year', WEEKLY,  4, 12,  26,  52
            'months: a season, half a year, a year, two years', MONTHLY, 3,  6,  12,  24
            'years: from two, as one is not a streak yet',     YEARLY,  2,  3,   5,  10
            """)
    void setsStreakGoalsForEachCadence(String description, Cadence cadence, int first, int second, int third,
            int fourth) {
        assertThat(Badge.earned(cadence, 1000, 0))
                .extracting(Badge::goal)
                .containsExactly(first, second, third, fourth);
        assertThat(Badge.earned(cadence, first - 1, 0)).isEmpty();
    }

    @Test
    void rejectsAGoalBelowOne() {
        assertThatThrownBy(() -> new Badge(STREAK, 0))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at least 1");
    }

}
