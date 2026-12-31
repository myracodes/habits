package io.github.myracodes.habits.habit.adapter.out;

import static java.time.Month.DECEMBER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

import io.github.myracodes.habits.habit.application.port.PauseRepository;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.Pause;
import io.github.myracodes.habits.habit.domain.PauseId;
import io.github.myracodes.habits.habit.domain.PauseReason;
import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

/**
 * Contract of the {@link PauseRepository} port, extended once per adapter, like
 * {@link HabitRepositoryContract}: each test has its own random users.
 */
public abstract class PauseRepositoryContract {

    private static final LocalDate FIRST_DAY = LocalDate.of(2026, DECEMBER, 24);
    private static final DateRange WEEK = new DateRange(FIRST_DAY, FIRST_DAY.plusDays(6));

    private final UserId owner = new UserId(UUID.randomUUID());
    private final UserId otherUser = new UserId(UUID.randomUUID());

    protected abstract PauseRepository pauses();

    @ParameterizedTest
    @EnumSource(PauseReason.class)
    void findsASavedPauseByIdWhateverItsReason(PauseReason reason) {
        Pause pause = Pause.create(owner, reason, WEEK);

        pauses().save(pause);

        Pause found = pauses().findById(pause.getId()).orElseThrow();
        assertThat(found.getOwnerId()).isEqualTo(owner);
        assertThat(found.getReason()).isEqualTo(reason);
        assertThat(found.getRange()).isEqualTo(WEEK);
    }

    @Test
    void storesAPauseOfASingleDay() {
        DateRange oneDay = new DateRange(FIRST_DAY, FIRST_DAY);
        Pause pause = Pause.create(owner, PauseReason.SICKNESS, oneDay);

        pauses().save(pause);

        assertThat(pauses().findById(pause.getId()).orElseThrow().getRange()).isEqualTo(oneDay);
    }

    @Test
    void findsNothingForAnUnknownId() {
        assertThat(pauses().findById(PauseId.newId())).isEmpty();
    }

    @Test
    void savingAgainUpdatesThePause() {
        Pause pause = Pause.create(owner, PauseReason.HOLIDAY, WEEK);
        pauses().save(pause);
        DateRange moved = new DateRange(FIRST_DAY.minusDays(1), FIRST_DAY.plusDays(2));

        pause.changeReason(PauseReason.SICKNESS);
        pause.moveTo(moved);
        pauses().save(pause);

        Pause found = pauses().findById(pause.getId()).orElseThrow();
        assertThat(found.getReason()).isEqualTo(PauseReason.SICKNESS);
        assertThat(found.getRange()).isEqualTo(moved);
        assertThat(pauses().findAllOwnedBy(owner)).hasSize(1);
    }

    @Test
    void findsOnlyThePausesOfTheOwner() {
        Pause own = Pause.create(owner, PauseReason.HOLIDAY, WEEK);
        pauses().save(own);
        pauses().save(Pause.create(otherUser, PauseReason.HOLIDAY, WEEK));

        assertThat(pauses().findAllOwnedBy(owner)).containsExactly(own);
    }

    @Test
    void neverChangesThePauseOfAnotherOwner() {
        Pause pause = Pause.create(owner, PauseReason.HOLIDAY, WEEK);
        pauses().save(pause);

        pauses().save(new Pause(
                pause.getId(), otherUser, PauseReason.SICKNESS, new DateRange(FIRST_DAY, FIRST_DAY)));

        Pause found = pauses().findById(pause.getId()).orElseThrow();
        assertThat(found.getOwnerId()).isEqualTo(owner);
        assertThat(found.getReason()).isEqualTo(PauseReason.HOLIDAY);
        assertThat(found.getRange()).isEqualTo(WEEK);
    }

    @Test
    void deletesOnlyThatPause() {
        Pause deleted = Pause.create(owner, PauseReason.HOLIDAY, WEEK);
        Pause kept = Pause.create(owner, PauseReason.SICKNESS, WEEK);
        pauses().save(deleted);
        pauses().save(kept);

        pauses().deleteById(deleted.getId());

        assertThat(pauses().findAllOwnedBy(owner)).containsExactly(kept);
    }

    @Test
    void deletingAnUnknownPauseDoesNothing() {
        assertThatCode(() -> pauses().deleteById(PauseId.newId())).doesNotThrowAnyException();
    }

}
