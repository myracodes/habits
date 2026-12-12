package io.github.myracodes.habits.habit.application;

import static java.time.Month.DECEMBER;
import static java.time.Month.NOVEMBER;
import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryCheckInRepository;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryHabitRepository;
import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.CheckInId;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class GetDayOverviewUseCaseTest {

    // The week of Tuesday 1 December 2026 starts on Monday 30 November, in the previous month.
    private static final LocalDate TUESDAY_DECEMBER_1 = LocalDate.of(2026, DECEMBER, 1);
    private static final LocalDate MONDAY_NOVEMBER_30 = LocalDate.of(2026, NOVEMBER, 30);

    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();
    private final InMemoryCheckInRepository checkIns = new InMemoryCheckInRepository();
    private final GetDayOverviewUseCase getDayOverview = new GetDayOverviewUseCase(habits, checkIns);

    @Test
    void isEmptyWhenThereAreNoHabits() {
        assertThat(getDayOverview.overviewOn(TUESDAY_DECEMBER_1)).isEmpty();
    }

    @Test
    void sortsHabitsByNameIgnoringCase() {
        habits.save(Habit.create("Sing", Frequency.weekly(1)));
        habits.save(Habit.create("drink water", Frequency.daily(3)));
        habits.save(Habit.create("Exercise", Frequency.daily(1)));

        List<HabitProgress> overview = getDayOverview.overviewOn(TUESDAY_DECEMBER_1);

        assertThat(overview)
                .extracting(line -> line.habit().getName())
                .containsExactly("drink water", "Exercise", "Sing");
    }

    @Test
    void givesTheProgressOfEachHabitOnTheDay() {
        Habit water = Habit.create("Drink water", Frequency.daily(3));
        Habit exercise = Habit.create("Exercise", Frequency.daily(1));
        habits.save(water);
        habits.save(exercise);
        checkIn(water, TUESDAY_DECEMBER_1);
        checkIn(water, TUESDAY_DECEMBER_1);
        checkIn(water, MONDAY_NOVEMBER_30);

        List<HabitProgress> overview = getDayOverview.overviewOn(TUESDAY_DECEMBER_1);

        assertThat(overview)
                .extracting(line -> line.progress().done())
                .containsExactly(2, 0);
    }

    @Test
    void countsWeeklyCheckInsMadeInThePreviousMonth() {
        Habit singing = Habit.create("Sing", Frequency.weekly(1));
        habits.save(singing);
        checkIn(singing, MONDAY_NOVEMBER_30);

        List<HabitProgress> overview = getDayOverview.overviewOn(TUESDAY_DECEMBER_1);

        assertThat(overview.getFirst().progress().isCompleted()).isTrue();
    }

    private void checkIn(Habit habit, LocalDate date) {
        checkIns.save(new CheckIn(CheckInId.newId(), habit.getId(), date));
    }

}
