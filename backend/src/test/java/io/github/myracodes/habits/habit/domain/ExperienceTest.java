package io.github.myracodes.habits.habit.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class ExperienceTest {

    @ParameterizedTest(name = "{0}")
    @CsvSource(textBlock = """
            'nothing without a check-in',                       0, 3,  0
            '10 points per check-in',                           2, 3, 20
            '20 more once the target is reached',               3, 3, 50
            'nothing more beyond the target',                   5, 3, 50
            'a single check-in can reach the target',           1, 1, 30
            """)
    void givesThePointsOfAPeriod(String description, int done, int target, int expectedPoints) {
        assertThat(Experience.pointsFor(done, target)).isEqualTo(expectedPoints);
    }

    @ParameterizedTest(name = "{0} points: level {1}")
    @CsvSource(textBlock = """
               0, 1,    0,  100
              99, 1,    0,  100
             100, 2,  100,  300
             299, 2,  100,  300
             300, 3,  300,  600
             600, 4,  600, 1000
            1000, 5, 1000, 1500
            """)
    void givesTheLevelOfThePoints(int points, int level, int levelStart, int nextLevelStart) {
        Experience experience = new Experience(points);

        assertThat(experience.level()).isEqualTo(level);
        assertThat(experience.levelStart()).isEqualTo(levelStart);
        assertThat(experience.nextLevelStart()).isEqualTo(nextLevelStart);
    }

    @Test
    void rejectsNegativePoints() {
        assertThatThrownBy(() -> new Experience(-1))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("negative");
    }

}
