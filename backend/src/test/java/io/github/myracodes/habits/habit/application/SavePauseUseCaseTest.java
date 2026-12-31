package io.github.myracodes.habits.habit.application;

import static java.time.Month.DECEMBER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryPauseRepository;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.Pause;
import io.github.myracodes.habits.habit.domain.PauseId;
import io.github.myracodes.habits.habit.domain.PauseReason;
import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class SavePauseUseCaseTest {

    private static final LocalDate FIRST_DAY = LocalDate.of(2026, DECEMBER, 24);
    private static final DateRange WEEK = new DateRange(FIRST_DAY, FIRST_DAY.plusDays(6));

    private final InMemoryPauseRepository pauses = new InMemoryPauseRepository();
    private final SavePauseUseCase savePause = new SavePauseUseCase(pauses);
    private final UserId user = new UserId(UUID.randomUUID());

    @Test
    void createsAPauseOfTheUserWithTheGivenId() {
        PauseId id = PauseId.newId();

        savePause.save(user, id, PauseReason.HOLIDAY, WEEK);

        Pause stored = pauses.findById(id).orElseThrow();
        assertThat(stored.getOwnerId()).isEqualTo(user);
        assertThat(stored.getReason()).isEqualTo(PauseReason.HOLIDAY);
        assertThat(stored.getRange()).isEqualTo(WEEK);
    }

    @Test
    void updatesAnExistingPause() {
        PauseId id = PauseId.newId();
        savePause.save(user, id, PauseReason.HOLIDAY, WEEK);
        DateRange shorter = new DateRange(FIRST_DAY, FIRST_DAY.plusDays(1));

        savePause.save(user, id, PauseReason.SICKNESS, shorter);

        assertThat(pauses.findAllOwnedBy(user)).hasSize(1);
        Pause stored = pauses.findById(id).orElseThrow();
        assertThat(stored.getReason()).isEqualTo(PauseReason.SICKNESS);
        assertThat(stored.getRange()).isEqualTo(shorter);
    }

    @Test
    void savingTheSamePauseTwiceStoresItOnce() {
        PauseId id = PauseId.newId();

        savePause.save(user, id, PauseReason.HOLIDAY, WEEK);
        savePause.save(user, id, PauseReason.HOLIDAY, WEEK);

        assertThat(pauses.findAllOwnedBy(user)).hasSize(1);
    }

    @Test
    void anInvalidUpdateChangesNothing() {
        PauseId id = PauseId.newId();
        savePause.save(user, id, PauseReason.HOLIDAY, WEEK);
        DateRange tooLong = new DateRange(FIRST_DAY, FIRST_DAY.plusYears(2));

        assertThatThrownBy(() -> savePause.save(user, id, PauseReason.SICKNESS, tooLong))
                .isInstanceOf(IllegalArgumentException.class);

        Pause stored = pauses.findById(id).orElseThrow();
        assertThat(stored.getReason()).isEqualTo(PauseReason.HOLIDAY);
        assertThat(stored.getRange()).isEqualTo(WEEK);
    }

    @Test
    void cannotChangeAnotherUsersPause() {
        PauseId id = PauseId.newId();
        savePause.save(user, id, PauseReason.HOLIDAY, WEEK);
        UserId otherUser = new UserId(UUID.randomUUID());

        assertThatThrownBy(() -> savePause.save(otherUser, id, PauseReason.SICKNESS, WEEK))
                .isInstanceOf(PauseNotFoundException.class);

        assertThat(pauses.findById(id).orElseThrow().getReason()).isEqualTo(PauseReason.HOLIDAY);
        assertThat(pauses.findAllOwnedBy(otherUser)).isEmpty();
    }

}
