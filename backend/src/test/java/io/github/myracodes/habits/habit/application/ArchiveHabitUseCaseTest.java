package io.github.myracodes.habits.habit.application;

import static java.time.Month.DECEMBER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryHabitRepository;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ArchiveHabitUseCaseTest {

    private static final LocalDate DAY = LocalDate.of(2026, DECEMBER, 12);

    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();
    private final ArchiveHabitUseCase archiveHabit = new ArchiveHabitUseCase(habits);
    private final RestoreHabitUseCase restoreHabit = new RestoreHabitUseCase(habits);
    private final UserId user = new UserId(UUID.randomUUID());
    private final Habit piano = Habit.create(user, "Piano", Frequency.daily(1));

    @BeforeEach
    void storeTheHabit() {
        habits.save(piano);
    }

    @Test
    void archivesTheHabitOnTheDayGiven() {
        Habit archived = archiveHabit.archive(user, piano.getId(), DAY);

        assertThat(archived.getArchivedOn()).contains(DAY);
        assertThat(archivedOn(piano)).contains(DAY);
    }

    @Test
    void archivingAgainKeepsTheFirstDay() {
        archiveHabit.archive(user, piano.getId(), DAY);

        Habit archived = archiveHabit.archive(user, piano.getId(), DAY.plusDays(1));

        assertThat(archived.getArchivedOn()).contains(DAY);
        assertThat(archivedOn(piano)).contains(DAY);
    }

    @Test
    void rejectsAnUnknownHabit() {
        assertThatThrownBy(() -> archiveHabit.archive(user, HabitId.newId(), DAY))
                .isInstanceOf(HabitNotFoundException.class);
    }

    @Test
    void rejectsAnotherUsersHabit() {
        UserId otherUser = new UserId(UUID.randomUUID());

        assertThatThrownBy(() -> archiveHabit.archive(otherUser, piano.getId(), DAY))
                .isInstanceOf(HabitNotFoundException.class);

        assertThat(archivedOn(piano)).isEmpty();
    }

    @Test
    void restoresAnArchivedHabit() {
        archiveHabit.archive(user, piano.getId(), DAY);

        restoreHabit.restore(user, piano.getId());

        assertThat(archivedOn(piano)).isEmpty();
    }

    @Test
    void restoringAFollowedOrUnknownHabitDoesNothing() {
        restoreHabit.restore(user, piano.getId());
        restoreHabit.restore(user, HabitId.newId());

        assertThat(archivedOn(piano)).isEmpty();
    }

    @Test
    void restoringAnotherUsersHabitDoesNothing() {
        archiveHabit.archive(user, piano.getId(), DAY);

        restoreHabit.restore(new UserId(UUID.randomUUID()), piano.getId());

        assertThat(archivedOn(piano)).contains(DAY);
    }

    private Optional<LocalDate> archivedOn(Habit habit) {
        return habits.findById(habit.getId()).orElseThrow().getArchivedOn();
    }

}
