package io.github.myracodes.habits.habit.application;

import static java.time.Month.DECEMBER;
import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryPauseRepository;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.Pause;
import io.github.myracodes.habits.habit.domain.PauseId;
import io.github.myracodes.habits.habit.domain.PauseReason;
import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class DeletePauseUseCaseTest {

    private static final LocalDate DAY = LocalDate.of(2026, DECEMBER, 24);

    private final InMemoryPauseRepository pauses = new InMemoryPauseRepository();
    private final DeletePauseUseCase deletePause = new DeletePauseUseCase(pauses);
    private final UserId user = new UserId(UUID.randomUUID());

    @Test
    void deletesOnlyThatPause() {
        Pause holiday = storePause(PauseReason.HOLIDAY);
        Pause sickDay = storePause(PauseReason.SICKNESS);

        deletePause.delete(user, holiday.getId());

        assertThat(pauses.findAllOwnedBy(user)).containsExactly(sickDay);
    }

    @Test
    void deletingAnUnknownPauseDoesNothing() {
        Pause holiday = storePause(PauseReason.HOLIDAY);

        deletePause.delete(user, PauseId.newId());

        assertThat(pauses.findAllOwnedBy(user)).containsExactly(holiday);
    }

    @Test
    void deletingAnotherUsersPauseDoesNothing() {
        Pause holiday = storePause(PauseReason.HOLIDAY);

        deletePause.delete(new UserId(UUID.randomUUID()), holiday.getId());

        assertThat(pauses.findAllOwnedBy(user)).containsExactly(holiday);
    }

    private Pause storePause(PauseReason reason) {
        Pause pause = Pause.create(user, reason, new DateRange(DAY, DAY));
        pauses.save(pause);
        return pause;
    }

}
