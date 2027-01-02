package io.github.myracodes.habits.habit.application;

import static io.github.myracodes.habits.habit.domain.Badge.Kind.CHECK_INS;
import static io.github.myracodes.habits.habit.domain.Badge.Kind.STREAK;
import static java.time.Month.DECEMBER;
import static java.time.Month.JANUARY;
import static java.time.Month.NOVEMBER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryCategoryRepository;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryCheckInRepository;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryHabitRepository;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryPauseRepository;
import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryPreferencesRepository;
import io.github.myracodes.habits.habit.domain.Achievements;
import io.github.myracodes.habits.habit.domain.Badge;
import io.github.myracodes.habits.habit.domain.Category;
import io.github.myracodes.habits.habit.domain.CategoryColour;
import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.CheckInId;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.Experience;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.Pause;
import io.github.myracodes.habits.habit.domain.PauseReason;
import io.github.myracodes.habits.habit.domain.Preferences;
import io.github.myracodes.habits.user.domain.UserId;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class GetDayOverviewUseCaseTest {

    // The week of Tuesday 1 December 2026 starts on Monday 30 November, in the previous month.
    private static final LocalDate TUESDAY_DECEMBER_1 = LocalDate.of(2026, DECEMBER, 1);
    private static final LocalDate MONDAY_NOVEMBER_30 = LocalDate.of(2026, NOVEMBER, 30);

    private final InMemoryHabitRepository habits = new InMemoryHabitRepository();
    private final InMemoryCheckInRepository checkIns = new InMemoryCheckInRepository();
    private final InMemoryCategoryRepository categories = new InMemoryCategoryRepository();
    private final InMemoryPauseRepository pauses = new InMemoryPauseRepository();
    private final InMemoryPreferencesRepository preferences = new InMemoryPreferencesRepository();
    private final GetDayOverviewUseCase getDayOverview =
            new GetDayOverviewUseCase(habits, checkIns, categories, pauses, preferences);
    private final UserId user = new UserId(UUID.randomUUID());

    @Test
    void isEmptyWhenThereAreNoHabits() {
        DayOverview overview = getDayOverview.overviewOn(user, TUESDAY_DECEMBER_1);

        assertThat(overview.habits()).isEmpty();
        assertThat(overview.experience()).isEqualTo(new Experience(0));
        assertThat(overview.categories()).isEmpty();
        assertThat(overview.pauses()).isEmpty();
    }

    @Test
    void givesTheUsersCategoriesInTheirOrder() {
        categories.save(Category.create(user, "Leisure", CategoryColour.ROSE, 1));
        categories.save(Category.create(user, "Health", CategoryColour.MINT, 0));
        categories.save(Category.create(new UserId(UUID.randomUUID()), "Work", CategoryColour.SKY, 0));

        List<Category> overview = getDayOverview.overviewOn(user, TUESDAY_DECEMBER_1).categories();

        assertThat(overview).extracting(Category::getName).containsExactly("Health", "Leisure");
    }

    @Test
    void givesTheUsersPausesPastAndToComeOldestFirst() {
        Pause nextHoliday = pause(user, TUESDAY_DECEMBER_1.plusDays(20), TUESDAY_DECEMBER_1.plusDays(27));
        Pause sickDay = pause(user, MONDAY_NOVEMBER_30, MONDAY_NOVEMBER_30);
        pause(new UserId(UUID.randomUUID()), TUESDAY_DECEMBER_1, TUESDAY_DECEMBER_1);

        List<Pause> overview = getDayOverview.overviewOn(user, TUESDAY_DECEMBER_1).pauses();

        assertThat(overview).containsExactly(sickDay, nextHoliday);
    }

    @Test
    void givesThePreferencesOfTheUserOrTheDefaultOnes() {
        preferences.save(new UserId(UUID.randomUUID()), new Preferences(false));

        assertThat(getDayOverview.overviewOn(user, TUESDAY_DECEMBER_1).preferences())
                .isEqualTo(Preferences.DEFAULT);

        preferences.save(user, new Preferences(false));

        assertThat(getDayOverview.overviewOn(user, TUESDAY_DECEMBER_1).preferences())
                .isEqualTo(new Preferences(false));
    }

    @Test
    void keepsTheStreaksOverThePausesOfTheUserOnly() {
        Habit piano = Habit.create(user, "Piano", Frequency.daily(1));
        habits.save(piano);
        checkIn(piano, TUESDAY_DECEMBER_1.minusDays(3));
        checkIn(piano, TUESDAY_DECEMBER_1.minusDays(2));
        pause(new UserId(UUID.randomUUID()), MONDAY_NOVEMBER_30, MONDAY_NOVEMBER_30);

        assertThat(streakOnDecember1()).isZero();

        pause(user, MONDAY_NOVEMBER_30, MONDAY_NOVEMBER_30);

        assertThat(streakOnDecember1()).isEqualTo(2);
    }

    @Test
    void sortsHabitsByNameIgnoringCase() {
        habits.save(Habit.create(user, "Sing", Frequency.weekly(1)));
        habits.save(Habit.create(user, "drink water", Frequency.daily(3)));
        habits.save(Habit.create(user, "Exercise", Frequency.daily(1)));

        List<HabitProgress> overview = getDayOverview.overviewOn(user, TUESDAY_DECEMBER_1).habits();

        assertThat(overview)
                .extracting(line -> line.habit().getName())
                .containsExactly("drink water", "Exercise", "Sing");
    }

    @Test
    void givesTheProgressOfEachHabitOnTheDay() {
        Habit water = Habit.create(user, "Drink water", Frequency.daily(3));
        Habit exercise = Habit.create(user, "Exercise", Frequency.daily(1));
        habits.save(water);
        habits.save(exercise);
        checkIn(water, TUESDAY_DECEMBER_1);
        checkIn(water, TUESDAY_DECEMBER_1);
        checkIn(water, MONDAY_NOVEMBER_30);

        List<HabitProgress> overview = getDayOverview.overviewOn(user, TUESDAY_DECEMBER_1).habits();

        assertThat(overview)
                .extracting(line -> line.progress().done())
                .containsExactly(2, 0);
    }

    @Test
    void countsWeeklyCheckInsMadeInThePreviousMonth() {
        Habit singing = Habit.create(user, "Sing", Frequency.weekly(1));
        habits.save(singing);
        checkIn(singing, MONDAY_NOVEMBER_30);

        List<HabitProgress> overview = getDayOverview.overviewOn(user, TUESDAY_DECEMBER_1).habits();

        assertThat(overview.getFirst().progress().isCompleted()).isTrue();
    }

    @Test
    void countsYearlyCheckInsMadeMonthsBefore() {
        Habit checkup = Habit.create(user, "See the dentist", Frequency.yearly(2));
        habits.save(checkup);
        checkIn(checkup, LocalDate.of(2025, DECEMBER, 31));
        checkIn(checkup, LocalDate.of(2026, JANUARY, 1));

        HabitProgress line = getDayOverview.overviewOn(user, TUESDAY_DECEMBER_1).habits().getFirst();

        assertThat(line.progress().done()).isEqualTo(1);
        assertThat(line.achievements().totalCheckIns()).isEqualTo(2);
    }

    @Test
    void givesTheStreakOfEachHabit() {
        Habit piano = Habit.create(user, "Piano", Frequency.daily(1));
        Habit exercise = Habit.create(user, "Exercise", Frequency.daily(1));
        habits.save(piano);
        habits.save(exercise);
        // Six days in a row, from 26 November: before the week and the month of the day, the whole history counts.
        TUESDAY_DECEMBER_1.minusDays(5)
                .datesUntil(TUESDAY_DECEMBER_1.plusDays(1))
                .forEach(day -> checkIn(piano, day));

        List<HabitProgress> overview = getDayOverview.overviewOn(user, TUESDAY_DECEMBER_1).habits();

        assertThat(overview)
                .extracting(line -> line.habit().getName(), line -> line.achievements().streak())
                .containsExactly(tuple("Exercise", 0), tuple("Piano", 6));
    }

    @Test
    void givesThePointsOfEachHabitAndTheExperienceTheyAddUpTo() {
        Habit piano = Habit.create(user, "Piano", Frequency.daily(1));
        Habit water = Habit.create(user, "Drink water", Frequency.daily(3));
        habits.save(piano);
        habits.save(water);
        // 30 points a day for the piano, from 26 November: before the periods of the day, the whole history counts.
        TUESDAY_DECEMBER_1.minusDays(5)
                .datesUntil(TUESDAY_DECEMBER_1.plusDays(1))
                .forEach(day -> checkIn(piano, day));
        checkIn(water, TUESDAY_DECEMBER_1);

        DayOverview overview = getDayOverview.overviewOn(user, TUESDAY_DECEMBER_1);

        assertThat(overview.habits())
                .extracting(line -> line.habit().getName(), line -> line.achievements().points())
                .containsExactly(tuple("Drink water", 10), tuple("Piano", 180));
        assertThat(overview.experience()).isEqualTo(new Experience(190));
    }

    @Test
    void givesTheBadgesOfEachHabit() {
        Habit piano = Habit.create(user, "Piano", Frequency.daily(1));
        habits.save(piano);
        // A week in a row, from 25 November: before the periods of the day, the whole history counts.
        TUESDAY_DECEMBER_1.minusDays(6)
                .datesUntil(TUESDAY_DECEMBER_1.plusDays(1))
                .forEach(day -> checkIn(piano, day));

        DayOverview overview = getDayOverview.overviewOn(user, TUESDAY_DECEMBER_1);

        Achievements achievements = overview.habits().getFirst().achievements();

        assertThat(achievements.bestStreak()).isEqualTo(7);
        assertThat(achievements.totalCheckIns()).isEqualTo(7);
        assertThat(achievements.badges()).containsExactly(new Badge(STREAK, 7), new Badge(CHECK_INS, 1));
    }

    @Test
    void keepsTheHabitsNotDueThatDayWithTheirStreakAndPoints() {
        // Due on Mondays only: Tuesday 1 December is not one of them.
        Habit yoga = Habit.create(user, "Yoga", Frequency.daily(1, Set.of(DayOfWeek.MONDAY)));
        habits.save(yoga);
        checkIn(yoga, MONDAY_NOVEMBER_30.minusWeeks(1));
        checkIn(yoga, MONDAY_NOVEMBER_30);

        DayOverview overview = getDayOverview.overviewOn(user, TUESDAY_DECEMBER_1);

        HabitProgress line = overview.habits().getFirst();
        assertThat(line.progress().done()).isZero();
        assertThat(line.achievements().streak()).isEqualTo(2);
        // Two Mondays, 30 points each.
        assertThat(overview.experience()).isEqualTo(new Experience(60));
    }

    @Test
    void leavesOutTheHabitsOfOtherUsers() {
        habits.save(Habit.create(user, "Piano", Frequency.daily(1)));
        habits.save(Habit.create(new UserId(UUID.randomUUID()), "Duolingo", Frequency.daily(1)));

        List<HabitProgress> overview = getDayOverview.overviewOn(user, TUESDAY_DECEMBER_1).habits();

        assertThat(overview)
                .extracting(line -> line.habit().getName())
                .containsExactly("Piano");
    }

    private int streakOnDecember1() {
        return getDayOverview.overviewOn(user, TUESDAY_DECEMBER_1).habits().getFirst().achievements().streak();
    }

    private Pause pause(UserId owner, LocalDate start, LocalDate end) {
        Pause pause = Pause.create(owner, PauseReason.HOLIDAY, new DateRange(start, end));
        pauses.save(pause);
        return pause;
    }

    private void checkIn(Habit habit, LocalDate date) {
        checkIns.save(new CheckIn(CheckInId.newId(), habit.getId(), date));
    }

}
