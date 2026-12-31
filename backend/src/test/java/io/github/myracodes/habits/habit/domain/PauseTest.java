package io.github.myracodes.habits.habit.domain;

import static java.time.Month.DECEMBER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class PauseTest {

    private static final LocalDate FIRST_DAY = LocalDate.of(2026, DECEMBER, 24);
    private static final DateRange HOLIDAY_WEEK = new DateRange(FIRST_DAY, FIRST_DAY.plusDays(6));

    private final UserId owner = new UserId(UUID.randomUUID());

    @Test
    void createGeneratesAnId() {
        Pause pause = Pause.create(owner, PauseReason.HOLIDAY, HOLIDAY_WEEK);

        assertThat(pause.getId()).isNotNull();
        assertThat(pause.getReason()).isEqualTo(PauseReason.HOLIDAY);
        assertThat(pause.getRange()).isEqualTo(HOLIDAY_WEEK);
        assertThat(pause.isOwnedBy(owner)).isTrue();
        assertThat(pause.isOwnedBy(new UserId(UUID.randomUUID()))).isFalse();
    }

    @Test
    void canLastASingleDay() {
        DateRange oneDay = new DateRange(FIRST_DAY, FIRST_DAY);

        assertThat(Pause.create(owner, PauseReason.SICKNESS, oneDay).getRange()).isEqualTo(oneDay);
    }

    @Test
    void canLastAYearButNoLonger() {
        DateRange longest = new DateRange(FIRST_DAY, FIRST_DAY.plusDays(Pause.MAX_DAYS - 1));
        DateRange tooLong = new DateRange(FIRST_DAY, FIRST_DAY.plusDays(Pause.MAX_DAYS));

        assertThat(Pause.create(owner, PauseReason.HOLIDAY, longest).getRange()).isEqualTo(longest);
        assertThatThrownBy(() -> Pause.create(owner, PauseReason.HOLIDAY, tooLong))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("a pause must be at most 366 days, got 367");
    }

    @Test
    void keepsItsIdentityWhenItsDaysAndReasonChange() {
        Pause pause = Pause.create(owner, PauseReason.HOLIDAY, HOLIDAY_WEEK);
        Pause samePause = new Pause(pause.getId(), owner, PauseReason.HOLIDAY, HOLIDAY_WEEK);
        DateRange shorter = new DateRange(FIRST_DAY, FIRST_DAY.plusDays(2));

        pause.moveTo(shorter);
        pause.changeReason(PauseReason.SICKNESS);

        assertThat(pause.getRange()).isEqualTo(shorter);
        assertThat(pause.getReason()).isEqualTo(PauseReason.SICKNESS);
        assertThat(pause).isEqualTo(samePause);
        assertThat(pause).isNotEqualTo(Pause.create(owner, PauseReason.SICKNESS, shorter));
    }

    @Test
    void keepsItsDaysWhenTheNewOnesAreInvalid() {
        Pause pause = Pause.create(owner, PauseReason.HOLIDAY, HOLIDAY_WEEK);

        assertThatThrownBy(() -> pause.moveTo(new DateRange(FIRST_DAY, FIRST_DAY.plusYears(2))))
                .isInstanceOf(IllegalArgumentException.class);

        assertThat(pause.getRange()).isEqualTo(HOLIDAY_WEEK);
    }

    @Test
    void sortsByFirstDay() {
        Pause later = Pause.create(owner, PauseReason.HOLIDAY, HOLIDAY_WEEK);
        Pause earlier = Pause.create(owner, PauseReason.SICKNESS, new DateRange(FIRST_DAY.minusDays(9), FIRST_DAY));

        assertThat(List.of(later, earlier).stream().sorted(Pause.BY_START)).containsExactly(earlier, later);
    }

}
