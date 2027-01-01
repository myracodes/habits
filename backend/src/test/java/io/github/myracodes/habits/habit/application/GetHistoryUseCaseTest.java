package io.github.myracodes.habits.habit.application;

import static java.time.Month.DECEMBER;
import static java.time.Month.JANUARY;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryCheckInRepository;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryHabitRepository;
import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.CheckInId;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.History;
import io.github.myracodes.habits.habit.domain.PeriodSummary;
import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class GetHistoryUseCaseTest {

    private static final LocalDate MONDAY = LocalDate.of(2026, DECEMBER, 7);
    private static final DateRange WEEK = new DateRange(MONDAY, MONDAY.plusDays(6));

    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();
    private final InMemoryCheckInRepository checkIns = new InMemoryCheckInRepository();
    private final GetHistoryUseCase getHistory = new GetHistoryUseCase(habits, checkIns);
    private final UserId user = new UserId(UUID.randomUUID());

    @Test
    void isEmptyWithoutHabits() {
        assertThat(getHistory.historyDuring(user, WEEK)).isEmpty();
    }

    @Test
    void givesWhatEachHabitDidSortedByName() {
        Habit water = Habit.create(user, "drink water", Frequency.daily(3));
        Habit singing = Habit.create(user, "Sing", Frequency.weekly(1));
        Habit exercise = Habit.create(user, "Exercise", Frequency.daily(1));
        habits.save(water);
        habits.save(singing);
        habits.save(exercise);
        checkIn(water, MONDAY);
        checkIn(water, MONDAY);
        checkIn(singing, MONDAY.plusDays(3));

        List<HabitHistory> history = getHistory.historyDuring(user, WEEK);

        // Water: one day with check-ins, and its 7 days from the first one. Exercise: never checked in.
        assertThat(history)
                .extracting(
                        line -> line.habit().getName(),
                        line -> line.history().days().size(),
                        line -> line.history().periods().size())
                .containsExactly(
                        tuple("drink water", 1, 7),
                        tuple("Exercise", 0, 0),
                        tuple("Sing", 1, 1));
    }

    @Test
    void countsTheWholeYearOfAYearlyHabitOverAWeek() {
        Habit checkup = Habit.create(user, "See the dentist", Frequency.yearly(1));
        habits.save(checkup);
        LocalDate newYearsDay = LocalDate.of(2026, JANUARY, 1);
        checkIn(checkup, newYearsDay);

        History history = getHistory.historyDuring(user, WEEK).getFirst().history();

        DateRange year = new DateRange(newYearsDay, LocalDate.of(2026, DECEMBER, 31));
        assertThat(history.periods()).containsExactly(new PeriodSummary(year, 1, 1));
        assertThat(history.days()).isEmpty();
    }

    @Test
    void leavesOutTheHabitsOfOtherUsers() {
        habits.save(Habit.create(user, "Piano", Frequency.daily(1)));
        habits.save(Habit.create(new UserId(UUID.randomUUID()), "Duolingo", Frequency.daily(1)));

        assertThat(getHistory.historyDuring(user, WEEK))
                .extracting(line -> line.habit().getName())
                .containsExactly("Piano");
    }

    @Test
    void keepsTheHabitsArchivedDuringTheRangeAndLeavesOutThoseArchivedBefore() {
        Habit piano = Habit.create(user, "Piano", Frequency.daily(1));
        piano.archive(MONDAY);
        Habit duolingo = Habit.create(user, "Duolingo", Frequency.daily(1));
        duolingo.archive(MONDAY.minusDays(1));
        habits.save(piano);
        habits.save(duolingo);
        checkIn(piano, MONDAY);
        checkIn(duolingo, MONDAY.minusDays(1));

        assertThat(getHistory.historyDuring(user, WEEK))
                .extracting(line -> line.habit().getName(), line -> line.history().periods().size())
                .containsExactly(tuple("Piano", 1));
    }

    @Test
    void acceptsAYear() {
        DateRange leapYear = new DateRange(LocalDate.of(2028, JANUARY, 1), LocalDate.of(2028, DECEMBER, 31));

        assertThat(getHistory.historyDuring(user, leapYear)).isEmpty();
    }

    @Test
    void rejectsMoreThanAYear() {
        DateRange tooLong = new DateRange(LocalDate.of(2026, JANUARY, 1), LocalDate.of(2027, JANUARY, 2));

        assertThatThrownBy(() -> getHistory.historyDuring(user, tooLong))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at most 366 days");
    }

    private void checkIn(Habit habit, LocalDate date) {
        checkIns.save(new CheckIn(CheckInId.newId(), habit.getId(), date));
    }

}
