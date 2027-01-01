package io.github.myracodes.habits.habit.domain;

import static java.time.Month.APRIL;
import static java.time.Month.DECEMBER;
import static java.time.Month.FEBRUARY;
import static java.time.Month.JANUARY;
import static java.time.Month.MARCH;
import static java.time.Month.MAY;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

import io.github.myracodes.habits.user.domain.UserId;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class HabitTest {

    // Fixed dates, never LocalDate.now(): a test must give the same result every day.
    private static final LocalDate MONDAY = LocalDate.of(2026, DECEMBER, 7);
    private static final LocalDate SATURDAY = LocalDate.of(2026, DECEMBER, 12);
    private static final LocalDate PREVIOUS_SUNDAY = LocalDate.of(2026, DECEMBER, 6);
    private static final DateRange WEEK = new DateRange(MONDAY, MONDAY.plusDays(6));
    private static final Set<DayOfWeek> SUNDAY_ONLY = Set.of(DayOfWeek.SUNDAY);
    private static final Set<DayOfWeek> WEEKDAYS = EnumSet.range(DayOfWeek.MONDAY, DayOfWeek.FRIDAY);
    private static final List<Pause> NO_PAUSE = List.of();

    private final UserId owner = new UserId(UUID.randomUUID());

    @Test
    void createGeneratesAnIdAndTrimsTheName() {
        Habit habit = Habit.create(owner, "  Drink water  ", Frequency.daily(3));

        assertThat(habit.getId()).isNotNull();
        assertThat(habit.getName()).isEqualTo("Drink water");
        assertThat(habit.getFrequency()).isEqualTo(Frequency.daily(3));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "   "})
    void rejectsABlankName(String blankName) {
        assertThatThrownBy(() -> Habit.create(owner, blankName, Frequency.daily(1)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("blank");
    }

    @Test
    void acceptsANameOfMaximumLength() {
        String longestName = "a".repeat(Habit.MAX_NAME_LENGTH);

        assertThat(Habit.create(owner, longestName, Frequency.daily(1)).getName()).isEqualTo(longestName);
    }

    @Test
    void rejectsANameThatIsTooLong() {
        String tooLongName = "a".repeat(Habit.MAX_NAME_LENGTH + 1);

        assertThatThrownBy(() -> Habit.create(owner, tooLongName, Frequency.daily(1)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at most");
    }

    @Test
    void renameKeepsTheOldNameWhenTheNewOneIsInvalid() {
        Habit habit = Habit.create(owner, "Sing", Frequency.weekly(1));

        assertThatThrownBy(() -> habit.rename(" ")).isInstanceOf(IllegalArgumentException.class);
        assertThat(habit.getName()).isEqualTo("Sing");
    }

    @Test
    void canBeRenamedAndChangeFrequency() {
        Habit habit = Habit.create(owner, "Sing", Frequency.weekly(1));

        habit.rename("Singing practice");
        habit.changeFrequency(Frequency.weekly(2));

        assertThat(habit.getName()).isEqualTo("Singing practice");
        assertThat(habit.getFrequency()).isEqualTo(Frequency.weekly(2));
    }

    @Test
    void isInNoCategoryAtFirst() {
        Habit habit = Habit.create(owner, "Piano", Frequency.daily(1));

        assertThat(habit.getCategoryId()).isEmpty();
    }

    @Test
    void canBePutInACategoryMovedAndTakenOut() {
        Habit habit = Habit.create(owner, "Piano", Frequency.daily(1));
        CategoryId leisure = CategoryId.newId();
        CategoryId music = CategoryId.newId();

        habit.putIn(leisure);
        assertThat(habit.isIn(leisure)).isTrue();

        habit.putIn(music);
        assertThat(habit.getCategoryId()).contains(music);
        assertThat(habit.isIn(leisure)).isFalse();

        habit.takeOutOfCategory();
        assertThat(habit.getCategoryId()).isEmpty();
        assertThat(habit.isIn(music)).isFalse();
    }

    @Test
    void dailyProgressOnlyCountsTheGivenDay() {
        Habit water = Habit.create(owner, "Drink water", Frequency.daily(3));
        CheckIn morning = checkIn(water, SATURDAY);
        CheckIn evening = checkIn(water, SATURDAY);
        List<CheckIn> checkIns = List.of(morning, evening, checkIn(water, SATURDAY.minusDays(1)));

        Progress progress = water.progressOn(SATURDAY, checkIns);

        assertThat(progress.period()).isEqualTo(new DateRange(SATURDAY, SATURDAY));
        assertThat(progress.checkIns()).containsExactlyInAnyOrder(morning, evening);
        assertThat(progress.done()).isEqualTo(2);
        assertThat(progress.target()).isEqualTo(3);
        assertThat(progress.isCompleted()).isFalse();
    }

    @Test
    void weeklyProgressCountsTheWholeWeekFromMonday() {
        Habit singing = Habit.create(owner, "Sing", Frequency.weekly(1));
        List<CheckIn> checkIns = List.of(
                checkIn(singing, MONDAY),
                checkIn(singing, PREVIOUS_SUNDAY));

        Progress progress = singing.progressOn(SATURDAY, checkIns);

        assertThat(progress.done()).isEqualTo(1);
        assertThat(progress.isCompleted()).isTrue();
    }

    @Test
    void progressIgnoresCheckInsOfOtherHabits() {
        Habit water = Habit.create(owner, "Drink water", Frequency.daily(3));
        Habit sport = Habit.create(owner, "Exercise", Frequency.daily(1));
        List<CheckIn> checkIns = List.of(checkIn(sport, SATURDAY));

        assertThat(water.progressOn(SATURDAY, checkIns).done()).isZero();
    }

    @Test
    void streakCountsTheCompletedDaysInARowBeforeToday() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        List<CheckInCount> history = List.of(
                count(piano, MONDAY, 1),
                count(piano, SATURDAY.minusDays(3), 1),
                count(piano, SATURDAY.minusDays(2), 1),
                count(piano, SATURDAY.minusDays(1), 1));

        // Not done yet today: the day is not over, so the streak is not broken.
        assertThat(piano.streak(notStartedOn(piano, SATURDAY), history, NO_PAUSE)).isEqualTo(3);
    }

    @Test
    void streakIncludesTheCurrentPeriodOnceCompleted() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        List<CheckInCount> history = List.of(count(piano, SATURDAY.minusDays(1), 1));

        assertThat(piano.streak(completedOn(piano, SATURDAY), history, NO_PAUSE)).isEqualTo(2);
    }

    @Test
    void streakStartsAgainAfterAMissedPeriod() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        List<CheckInCount> history = List.of(count(piano, SATURDAY.minusDays(2), 1));

        assertThat(piano.streak(notStartedOn(piano, SATURDAY), history, NO_PAUSE)).isZero();
        assertThat(piano.streak(completedOn(piano, SATURDAY), history, NO_PAUSE)).isEqualTo(1);
    }

    @Test
    void aPeriodBelowTheTargetBreaksTheStreak() {
        Habit water = Habit.create(owner, "Drink water", Frequency.daily(3));
        List<CheckInCount> history = List.of(
                count(water, SATURDAY.minusDays(3), 3),
                count(water, SATURDAY.minusDays(2), 2),
                count(water, SATURDAY.minusDays(1), 4));

        assertThat(water.streak(notStartedOn(water, SATURDAY), history, NO_PAUSE)).isEqualTo(1);
    }

    @Test
    void weeklyStreakAddsUpTheCheckInsOfEachWeek() {
        Habit singing = Habit.create(owner, "Sing", Frequency.weekly(2));
        List<CheckInCount> history = List.of(
                // Week of 30 November: twice, on two days.
                count(singing, PREVIOUS_SUNDAY.minusDays(5), 1),
                count(singing, PREVIOUS_SUNDAY, 1),
                // Week of 23 November: twice on the same day.
                count(singing, PREVIOUS_SUNDAY.minusDays(9), 2),
                // Week of 16 November: once only.
                count(singing, PREVIOUS_SUNDAY.minusDays(14), 1));

        assertThat(singing.streak(notStartedOn(singing, SATURDAY), history, NO_PAUSE)).isEqualTo(2);
    }

    @Test
    void streakTakesTheCurrentPeriodFromItsProgressOnly() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        // The history may already hold today's check-ins: the progress given is the reference.
        List<CheckInCount> history = List.of(count(piano, SATURDAY, 1), count(piano, SATURDAY.minusDays(1), 1));

        assertThat(piano.streak(notStartedOn(piano, SATURDAY), history, NO_PAUSE)).isEqualTo(1);
    }

    @Test
    void streakIgnoresCheckInsOfOtherHabits() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        Habit sport = Habit.create(owner, "Exercise", Frequency.daily(1));
        List<CheckInCount> history = List.of(count(sport, SATURDAY.minusDays(1), 1));

        assertThat(piano.streak(notStartedOn(piano, SATURDAY), history, NO_PAUSE)).isZero();
    }

    @Test
    void streakJudgesPastPeriodsWithTheCurrentFrequency() {
        Habit water = Habit.create(owner, "Drink water", Frequency.daily(1));
        List<CheckInCount> history = List.of(count(water, SATURDAY.minusDays(1), 1));

        water.changeFrequency(Frequency.daily(2));

        assertThat(water.streak(notStartedOn(water, SATURDAY), history, NO_PAUSE)).isZero();
    }

    @Test
    void pointsAddUpEachPeriodUpToTheCurrentOne() {
        Habit water = Habit.create(owner, "Drink water", Frequency.daily(3));
        List<CheckInCount> history = List.of(
                count(water, SATURDAY.minusDays(2), 2),
                count(water, SATURDAY.minusDays(1), 3));
        Progress today = water.progressOn(SATURDAY, List.of(checkIn(water, SATURDAY)));

        // 20 two days ago, 30 + 20 for the completed day yesterday, 10 today.
        assertThat(water.points(today, history)).isEqualTo(80);
    }

    @Test
    void checkInsBeyondTheTargetBringNoPoints() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        List<CheckInCount> history = List.of(count(piano, SATURDAY.minusDays(1), 4));

        assertThat(piano.points(notStartedOn(piano, SATURDAY), history)).isEqualTo(30);
    }

    @Test
    void weeklyPointsAddUpTheCheckInsOfEachWeek() {
        Habit singing = Habit.create(owner, "Sing", Frequency.weekly(2));
        // The week before: once on Tuesday, once on Sunday, so it is completed.
        List<CheckInCount> history = List.of(
                count(singing, PREVIOUS_SUNDAY.minusDays(5), 1),
                count(singing, PREVIOUS_SUNDAY, 1));

        assertThat(singing.points(notStartedOn(singing, SATURDAY), history)).isEqualTo(40);
    }

    @Test
    void pointsTakeTheCurrentPeriodFromItsProgressOnly() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        // Today's and tomorrow's check-ins in the history: the progress given is the reference.
        List<CheckInCount> history = List.of(count(piano, SATURDAY, 1), count(piano, SATURDAY.plusDays(1), 1));

        assertThat(piano.points(notStartedOn(piano, SATURDAY), history)).isZero();
    }

    @Test
    void pointsIgnoreCheckInsOfOtherHabits() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        Habit sport = Habit.create(owner, "Exercise", Frequency.daily(1));
        List<CheckInCount> history = List.of(count(sport, SATURDAY.minusDays(1), 1));

        assertThat(piano.points(notStartedOn(piano, SATURDAY), history)).isZero();
    }

    @Test
    void bestStreakIsTheCurrentStreakWhenItIsTheLongest() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        List<CheckInCount> history = List.of(
                count(piano, SATURDAY.minusDays(5), 1),
                count(piano, SATURDAY.minusDays(2), 1),
                count(piano, SATURDAY.minusDays(1), 1));

        assertThat(piano.bestStreak(notStartedOn(piano, SATURDAY), history, NO_PAUSE)).isEqualTo(2);
        assertThat(piano.bestStreak(completedOn(piano, SATURDAY), history, NO_PAUSE)).isEqualTo(3);
    }

    @Test
    void bestStreakKeepsALongerStreakThatWasBroken() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        // Four days in a row, a day missed, then yesterday.
        List<CheckInCount> history = List.of(
                count(piano, SATURDAY.minusDays(6), 1),
                count(piano, SATURDAY.minusDays(5), 1),
                count(piano, SATURDAY.minusDays(4), 1),
                count(piano, SATURDAY.minusDays(3), 1),
                count(piano, SATURDAY.minusDays(1), 1));

        assertThat(piano.bestStreak(completedOn(piano, SATURDAY), history, NO_PAUSE)).isEqualTo(4);
    }

    @Test
    void bestStreakIsZeroWithoutCompletedPeriods() {
        Habit water = Habit.create(owner, "Drink water", Frequency.daily(3));
        List<CheckInCount> history = List.of(count(water, SATURDAY.minusDays(1), 2));

        assertThat(water.bestStreak(notStartedOn(water, SATURDAY), history, NO_PAUSE)).isZero();
    }

    @Test
    void totalCheckInsCountsEveryCheckInUpToTheCurrentPeriod() {
        Habit water = Habit.create(owner, "Drink water", Frequency.daily(3));
        Habit sport = Habit.create(owner, "Exercise", Frequency.daily(1));
        List<CheckInCount> history = List.of(
                count(water, SATURDAY.minusDays(10), 2),
                count(water, SATURDAY.minusDays(1), 5),
                // Today's and tomorrow's check-ins in the history: the progress given is the reference.
                count(water, SATURDAY, 3),
                count(water, SATURDAY.plusDays(1), 1),
                count(sport, SATURDAY.minusDays(1), 1));
        Progress today = water.progressOn(SATURDAY, List.of(checkIn(water, SATURDAY)));

        assertThat(water.totalCheckIns(today, history)).isEqualTo(8);
    }

    @Test
    void achievementsGatherTheStreaksCheckInsPointsAndBadges() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        List<CheckInCount> history = SATURDAY.minusDays(7)
                .datesUntil(SATURDAY)
                .map(day -> count(piano, day, 1))
                .toList();

        Achievements achievements = piano.achievementsUpTo(completedOn(piano, SATURDAY), history, NO_PAUSE);

        assertThat(achievements).isEqualTo(new Achievements(8, 8, 8, 240, List.of(
                new Badge(Badge.Kind.STREAK, 7),
                new Badge(Badge.Kind.CHECK_INS, 1))));
    }

    @Test
    void historyGivesTheCheckInsOfEachDayOfTheRange() {
        Habit water = Habit.create(owner, "Drink water", Frequency.daily(3));
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));

        History history = water.historyDuring(WEEK, List.of(
                count(water, SATURDAY, 2),
                count(piano, SATURDAY, 1),
                count(water, MONDAY, 3),
                count(water, PREVIOUS_SUNDAY, 1)));

        assertThat(history.days()).containsExactly(count(water, MONDAY, 3), count(water, SATURDAY, 2));
    }

    @Test
    void historyGivesEachDayOfADailyHabitFromItsFirstCheckIn() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        // Monday and Tuesday come before the first check-in: the habit was not followed yet.
        LocalDate wednesday = MONDAY.plusDays(2);

        History history = piano.historyDuring(
                WEEK, List.of(count(piano, wednesday, 1), count(piano, SATURDAY, 1)));

        assertThat(history.periods())
                .extracting(summary -> summary.period().start(), PeriodSummary::done, PeriodSummary::isCompleted)
                .containsExactly(
                        tuple(wednesday, 1, true),
                        tuple(wednesday.plusDays(1), 0, false),
                        tuple(wednesday.plusDays(2), 0, false),
                        tuple(SATURDAY, 1, true),
                        tuple(SATURDAY.plusDays(1), 0, false));
    }

    @Test
    void historyCountsWholePeriodsEvenBeyondTheRange() {
        Habit singing = Habit.create(owner, "Sing", Frequency.weekly(2));
        // From Wednesday: the week started on Monday, with a check-in.
        DateRange fromWednesday = new DateRange(MONDAY.plusDays(2), SATURDAY);

        History history = singing.historyDuring(
                fromWednesday, List.of(count(singing, MONDAY, 1), count(singing, SATURDAY, 1)));

        assertThat(history.periods()).containsExactly(new PeriodSummary(WEEK, 2, 2));
        assertThat(history.days()).containsExactly(count(singing, SATURDAY, 1));
    }

    @Test
    void historyStartsWithThePeriodOfTheFirstCheckIn() {
        Habit singing = Habit.create(owner, "Sing", Frequency.weekly(1));
        DateRange twoWeeks = new DateRange(MONDAY.minusWeeks(1), MONDAY.plusDays(6));

        History history = singing.historyDuring(twoWeeks, List.of(count(singing, SATURDAY, 1)));

        assertThat(history.periods()).containsExactly(new PeriodSummary(WEEK, 1, 1));
    }

    @Test
    void historyIsEmptyWithoutCheckIns() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        Habit water = Habit.create(owner, "Drink water", Frequency.daily(3));

        History history = piano.historyDuring(WEEK, List.of(count(water, MONDAY, 3)));

        assertThat(history.days()).isEmpty();
        assertThat(history.periods()).isEmpty();
    }

    @Test
    void historyJudgesPeriodsWithTheCurrentFrequency() {
        Habit singing = Habit.create(owner, "Sing", Frequency.weekly(2));
        List<CheckInCount> checkIns = List.of(count(singing, MONDAY, 1));

        assertThat(singing.historyDuring(WEEK, checkIns).periods())
                .extracting(PeriodSummary::isCompleted)
                .containsExactly(false);

        singing.changeFrequency(Frequency.weekly(1));

        assertThat(singing.historyDuring(WEEK, checkIns).periods())
                .extracting(PeriodSummary::isCompleted)
                .containsExactly(true);
    }

    @Test
    void isFollowedAtFirst() {
        Habit habit = Habit.create(owner, "Piano", Frequency.daily(1));

        assertThat(habit.isArchived()).isFalse();
        assertThat(habit.getArchivedOn()).isEmpty();
    }

    @Test
    void canBeArchivedThenRestored() {
        Habit habit = Habit.create(owner, "Piano", Frequency.daily(1));

        habit.archive(SATURDAY);
        assertThat(habit.isArchived()).isTrue();
        assertThat(habit.getArchivedOn()).contains(SATURDAY);

        habit.restore();
        assertThat(habit.isArchived()).isFalse();
        assertThat(habit.getArchivedOn()).isEmpty();
    }

    @Test
    void archivingAgainKeepsTheFirstDay() {
        Habit habit = Habit.create(owner, "Piano", Frequency.daily(1));
        habit.archive(MONDAY);

        habit.archive(SATURDAY);

        assertThat(habit.getArchivedOn()).contains(MONDAY);
    }

    @Test
    void historyStopsOnTheDayTheHabitWasArchived() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        LocalDate wednesday = MONDAY.plusDays(2);
        // Checked in on Wednesday, then archived: Thursday and later were not followed.
        piano.archive(wednesday);

        History history = piano.historyDuring(
                WEEK, List.of(count(piano, MONDAY, 1), count(piano, wednesday, 1), count(piano, SATURDAY, 1)));

        assertThat(history.periods())
                .extracting(summary -> summary.period().start())
                .containsExactly(MONDAY, MONDAY.plusDays(1), wednesday);
        assertThat(history.days()).containsExactly(count(piano, MONDAY, 1), count(piano, wednesday, 1));
    }

    @Test
    void historyLeavesOutTheDayOfTheArchiveWithoutCheckIns() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        LocalDate wednesday = MONDAY.plusDays(2);
        piano.archive(wednesday);

        History history = piano.historyDuring(WEEK, List.of(count(piano, MONDAY, 1)));

        assertThat(history.periods())
                .extracting(summary -> summary.period().start())
                .containsExactly(MONDAY, MONDAY.plusDays(1));
    }

    @Test
    void historyKeepsTheWholePeriodOfTheArchiveWhenItHasCheckIns() {
        Habit singing = Habit.create(owner, "Sing", Frequency.weekly(3));
        singing.archive(MONDAY.plusDays(2));

        History history = singing.historyDuring(
                new DateRange(MONDAY.minusWeeks(1), MONDAY.plusWeeks(1).plusDays(6)),
                List.of(count(singing, MONDAY.minusWeeks(1), 3), count(singing, MONDAY, 1)));

        assertThat(history.periods()).containsExactly(
                new PeriodSummary(new DateRange(MONDAY.minusWeeks(1), MONDAY.minusDays(1)), 3, 3),
                new PeriodSummary(WEEK, 1, 3));
    }

    @Test
    void historyOfARestoredHabitGoesOnToday() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        piano.archive(MONDAY);

        piano.restore();

        assertThat(piano.historyDuring(WEEK, List.of(count(piano, MONDAY, 1))).periods()).hasSize(7);
    }

    @Test
    void streakCountsTheDaysInARowThatTheHabitIsDue() {
        Habit vitamins = Habit.create(owner, "Vitamins", Frequency.daily(1, SUNDAY_ONLY));
        List<CheckInCount> history = List.of(
                count(vitamins, PREVIOUS_SUNDAY.minusWeeks(2), 1),
                count(vitamins, PREVIOUS_SUNDAY.minusWeeks(1), 1),
                count(vitamins, PREVIOUS_SUNDAY, 1));

        // Saturday: the days since Sunday are not due, so they do not break the streak.
        assertThat(vitamins.streak(notStartedOn(vitamins, SATURDAY), history, NO_PAUSE)).isEqualTo(3);
        assertThat(vitamins.streak(completedOn(vitamins, SATURDAY.plusDays(1)), history, NO_PAUSE)).isEqualTo(4);
    }

    @Test
    void aMissedDueDayBreaksTheStreak() {
        Habit vitamins = Habit.create(owner, "Vitamins", Frequency.daily(1, SUNDAY_ONLY));
        List<CheckInCount> history = List.of(count(vitamins, PREVIOUS_SUNDAY.minusWeeks(1), 1));

        assertThat(vitamins.streak(notStartedOn(vitamins, SATURDAY), history, NO_PAUSE)).isZero();
    }

    @Test
    void bestStreakSkipsTheDaysTheHabitIsNotDue() {
        Habit vitamins = Habit.create(owner, "Vitamins", Frequency.daily(1, SUNDAY_ONLY));
        // Three Sundays in a row, then the last one missed.
        List<CheckInCount> history = Stream.of(4, 3, 2)
                .map(weeksAgo -> count(vitamins, PREVIOUS_SUNDAY.minusWeeks(weeksAgo), 1))
                .toList();

        assertThat(vitamins.bestStreak(notStartedOn(vitamins, SATURDAY), history, NO_PAUSE)).isEqualTo(3);
    }

    @Test
    void checkInsOnADayTheHabitIsNotDueDoNotCount() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1, WEEKDAYS));
        LocalDate friday = SATURDAY.minusDays(1);
        List<CheckInCount> history = List.of(count(piano, friday, 1), count(piano, SATURDAY.minusWeeks(1), 1));

        Progress saturday = piano.progressOn(SATURDAY, List.of(checkIn(piano, SATURDAY)));

        assertThat(saturday.done()).isZero();
        // Friday only: 10 points for the check-in, 20 for the completed day.
        assertThat(piano.points(saturday, history)).isEqualTo(30);
        assertThat(piano.totalCheckIns(saturday, history)).isEqualTo(1);
    }

    @Test
    void historyLeavesOutTheDaysTheHabitIsNotDue() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1, WEEKDAYS));

        History history = piano.historyDuring(WEEK, List.of(count(piano, MONDAY, 1), count(piano, SATURDAY, 1)));

        assertThat(history.days()).containsExactly(count(piano, MONDAY, 1));
        assertThat(history.periods())
                .extracting(summary -> summary.period().start())
                .containsExactlyElementsOf(MONDAY.datesUntil(SATURDAY).toList());
    }

    @Test
    void changingTheDaysChangesWhatCounted() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1, WEEKDAYS));
        List<CheckInCount> checkIns = List.of(count(piano, SATURDAY, 1));

        assertThat(piano.historyDuring(WEEK, checkIns).days()).isEmpty();

        // The check-in was kept: it counts again.
        piano.changeFrequency(Frequency.daily(1));

        assertThat(piano.historyDuring(WEEK, checkIns).days()).containsExactly(count(piano, SATURDAY, 1));
    }

    @Test
    void daysMissedDuringAPauseDoNotBreakTheStreak() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        // Two days in a row, three days of holiday without piano, then yesterday.
        List<CheckInCount> history = List.of(
                count(piano, SATURDAY.minusDays(6), 1),
                count(piano, SATURDAY.minusDays(5), 1),
                count(piano, SATURDAY.minusDays(1), 1));
        List<Pause> holiday = List.of(pause(SATURDAY.minusDays(4), SATURDAY.minusDays(2)));

        assertThat(piano.streak(notStartedOn(piano, SATURDAY), history, holiday)).isEqualTo(3);
        assertThat(piano.streak(completedOn(piano, SATURDAY), history, holiday)).isEqualTo(4);
        assertThat(piano.streak(notStartedOn(piano, SATURDAY), history, NO_PAUSE)).isEqualTo(1);
    }

    @Test
    void daysDoneDuringAPauseAddToTheStreak() {
        Habit water = Habit.create(owner, "Drink water", Frequency.daily(3));
        // During the holiday: three times, then twice only, which is a missed day, then nothing.
        List<CheckInCount> history = List.of(
                count(water, SATURDAY.minusDays(4), 3),
                count(water, SATURDAY.minusDays(3), 3),
                count(water, SATURDAY.minusDays(2), 2));
        List<Pause> holiday = List.of(pause(SATURDAY.minusDays(3), SATURDAY.minusDays(1)));

        assertThat(water.streak(notStartedOn(water, SATURDAY), history, holiday)).isEqualTo(2);
    }

    @Test
    void aDayMissedJustBeforeOrAfterAPauseBreaksTheStreak() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        List<CheckInCount> history = List.of(count(piano, SATURDAY.minusDays(5), 1));

        assertThat(piano.streak(notStartedOn(piano, SATURDAY), history,
                List.of(pause(SATURDAY.minusDays(4), SATURDAY.minusDays(1))))).isEqualTo(1);
        assertThat(piano.streak(notStartedOn(piano, SATURDAY), history,
                List.of(pause(SATURDAY.minusDays(3), SATURDAY.minusDays(1))))).isZero();
        assertThat(piano.streak(notStartedOn(piano, SATURDAY), history,
                List.of(pause(SATURDAY.minusDays(4), SATURDAY.minusDays(2))))).isZero();
    }

    @Test
    void severalPausesMayFollowOrOverlapEachOther() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        List<CheckInCount> history = List.of(count(piano, SATURDAY.minusDays(6), 1));
        List<Pause> pauses = List.of(
                pause(SATURDAY.minusDays(5), SATURDAY.minusDays(3)),
                pause(SATURDAY.minusDays(4), SATURDAY.minusDays(2)),
                pause(SATURDAY.minusDays(1), SATURDAY.plusDays(3)));

        assertThat(piano.streak(notStartedOn(piano, SATURDAY), history, pauses)).isEqualTo(1);
    }

    @Test
    void streakIsZeroWhenThereIsNothingBeforeAPause() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        List<Pause> holiday = List.of(pause(SATURDAY.minusDays(4), SATURDAY.minusDays(1)));

        assertThat(piano.streak(notStartedOn(piano, SATURDAY), List.of(), holiday)).isZero();
        assertThat(piano.bestStreak(notStartedOn(piano, SATURDAY), List.of(), holiday)).isZero();
    }

    @Test
    void aSingleDayOfPauseKeepsTheStreakOfAWeeklyHabit() {
        Habit singing = Habit.create(owner, "Sing", Frequency.weekly(2));
        // Week of 23 November: done. Week of 30 November: once only, with a sick day on Sunday.
        List<CheckInCount> history = List.of(
                count(singing, PREVIOUS_SUNDAY.minusDays(9), 2),
                count(singing, PREVIOUS_SUNDAY.minusDays(5), 1));
        List<Pause> sickDay = List.of(pause(PREVIOUS_SUNDAY, PREVIOUS_SUNDAY));

        assertThat(singing.streak(notStartedOn(singing, SATURDAY), history, sickDay)).isEqualTo(1);
        assertThat(singing.streak(notStartedOn(singing, SATURDAY), history, NO_PAUSE)).isZero();
    }

    @Test
    void aSingleDayOfPauseKeepsTheStreakOfAMonthlyHabit() {
        Habit cleaning = Habit.create(owner, "Clean the oven", Frequency.monthly(1));
        // Done in October, not in November, with a holiday on its last day.
        List<CheckInCount> history = List.of(count(cleaning, MONDAY.minusMonths(2), 1));
        LocalDate lastDayOfNovember = MONDAY.withDayOfMonth(1).minusDays(1);
        List<Pause> holiday = List.of(pause(lastDayOfNovember, lastDayOfNovember));

        assertThat(cleaning.streak(notStartedOn(cleaning, SATURDAY), history, holiday)).isEqualTo(1);
        assertThat(cleaning.streak(notStartedOn(cleaning, SATURDAY), history, NO_PAUSE)).isZero();
    }

    @Test
    void streakOfAYearlyHabitCountsTheYearsInARow() {
        Habit checkup = Habit.create(owner, "See the dentist", Frequency.yearly(1));
        // Any day of the year counts; not done yet this year: there is still time.
        List<CheckInCount> history = List.of(
                count(checkup, LocalDate.of(2023, MARCH, 14), 1),
                count(checkup, LocalDate.of(2024, DECEMBER, 31), 1),
                count(checkup, LocalDate.of(2025, JANUARY, 1), 1));

        assertThat(checkup.streak(notStartedOn(checkup, SATURDAY), history, NO_PAUSE)).isEqualTo(3);
        assertThat(checkup.streak(completedOn(checkup, SATURDAY), history, NO_PAUSE)).isEqualTo(4);
    }

    @Test
    void aYearlyHabitDoneOutsideItsMonthsCountsForItsYear() {
        Frequency fromFebruaryToApril = Frequency.yearly(1, new MonthRange(FEBRUARY, APRIL));
        Habit checkup = Habit.create(owner, "See the dentist", fromFebruaryToApril);
        LocalDate lateIn2025 = LocalDate.of(2025, MAY, 20);
        LocalDate earlyIn2026 = LocalDate.of(2026, JANUARY, 8);

        Progress thisYear = checkup.progressOn(SATURDAY, List.of(checkIn(checkup, earlyIn2026)));

        assertThat(thisYear.isCompleted()).isTrue();
        assertThat(checkup.streak(thisYear, List.of(count(checkup, lateIn2025, 1)), NO_PAUSE)).isEqualTo(2);
    }

    @Test
    void aPauseDoesNotKeepTheStreakOfAYearlyHabit() {
        Habit checkup = Habit.create(owner, "See the dentist", Frequency.yearly(1));
        // Done in 2024, not in 2025, which had a holiday like nearly every year.
        List<CheckInCount> history = List.of(count(checkup, LocalDate.of(2024, MARCH, 14), 1));
        List<Pause> holiday = List.of(pause(LocalDate.of(2025, MARCH, 3), LocalDate.of(2025, MARCH, 16)));

        assertThat(checkup.streak(notStartedOn(checkup, SATURDAY), history, holiday)).isZero();
    }

    @Test
    void aPauseOnADueDayKeepsTheStreakOfAHabitOnChosenDays() {
        Habit vitamins = Habit.create(owner, "Vitamins", Frequency.daily(1, SUNDAY_ONLY));
        List<CheckInCount> history = List.of(count(vitamins, PREVIOUS_SUNDAY.minusWeeks(1), 1));

        assertThat(vitamins.streak(notStartedOn(vitamins, SATURDAY), history,
                List.of(pause(PREVIOUS_SUNDAY, PREVIOUS_SUNDAY)))).isEqualTo(1);
        // The day before the missed Sunday: the habit was not due, so the pause protects nothing.
        assertThat(vitamins.streak(notStartedOn(vitamins, SATURDAY), history,
                List.of(pause(PREVIOUS_SUNDAY.minusDays(1), PREVIOUS_SUNDAY.minusDays(1))))).isZero();
    }

    @Test
    void bestStreakSkipsTheDaysMissedDuringAPause() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        // Two days, two of holiday, two more, then two days missed: the best streak is over.
        List<CheckInCount> history = Stream.of(8, 7, 4, 3)
                .map(daysAgo -> count(piano, SATURDAY.minusDays(daysAgo), 1))
                .toList();
        List<Pause> holiday = List.of(pause(SATURDAY.minusDays(6), SATURDAY.minusDays(5)));

        assertThat(piano.bestStreak(notStartedOn(piano, SATURDAY), history, holiday)).isEqualTo(4);
        assertThat(piano.streak(notStartedOn(piano, SATURDAY), history, holiday)).isZero();
        assertThat(piano.bestStreak(notStartedOn(piano, SATURDAY), history, NO_PAUSE)).isEqualTo(2);
    }

    @Test
    void achievementsCountTheStreaksWithThePausesAndThePointsWithout() {
        Habit piano = Habit.create(owner, "Piano", Frequency.daily(1));
        // Six days in a row, with a day of holiday missed in the middle, then today.
        List<CheckInCount> history = Stream.of(7, 6, 5, 3, 2, 1)
                .map(daysAgo -> count(piano, SATURDAY.minusDays(daysAgo), 1))
                .toList();
        List<Pause> holiday = List.of(pause(SATURDAY.minusDays(4), SATURDAY.minusDays(4)));

        Achievements achievements = piano.achievementsUpTo(completedOn(piano, SATURDAY), history, holiday);

        // Seven days done, 30 points each: the day missed brings nothing.
        assertThat(achievements).isEqualTo(new Achievements(7, 7, 7, 210, List.of(
                new Badge(Badge.Kind.STREAK, 7),
                new Badge(Badge.Kind.CHECK_INS, 1))));
    }

    @Test
    void habitsWithTheSameIdAreEqual() {
        HabitId id = HabitId.newId();

        assertThat(new Habit(id, owner, "Sing", Frequency.weekly(1)))
                .isEqualTo(new Habit(id, owner, "Singing practice", Frequency.weekly(2)));
        assertThat(Habit.create(owner, "Sing", Frequency.weekly(1)))
                .isNotEqualTo(Habit.create(owner, "Sing", Frequency.weekly(1)));
    }

    @Test
    void isOwnedOnlyByTheUserWhoCreatedIt() {
        Habit habit = Habit.create(owner, "Piano", Frequency.daily(1));

        assertThat(habit.isOwnedBy(owner)).isTrue();
        assertThat(habit.isOwnedBy(new UserId(UUID.randomUUID()))).isFalse();
    }

    @Test
    void rejectsAMissingOwner() {
        assertThatThrownBy(() -> Habit.create(null, "Piano", Frequency.daily(1)))
                .isInstanceOf(NullPointerException.class);
    }

    private static CheckIn checkIn(Habit habit, LocalDate date) {
        return new CheckIn(CheckInId.newId(), habit.getId(), date);
    }

    private static CheckInCount count(Habit habit, LocalDate date, int count) {
        return new CheckInCount(habit.getId(), date, count);
    }

    private Pause pause(LocalDate start, LocalDate end) {
        return Pause.create(owner, PauseReason.HOLIDAY, new DateRange(start, end));
    }

    private static Progress notStartedOn(Habit habit, LocalDate day) {
        return habit.progressOn(day, List.of());
    }

    private static Progress completedOn(Habit habit, LocalDate day) {
        List<CheckIn> checkIns = Stream.generate(() -> checkIn(habit, day))
                .limit(habit.getFrequency().times())
                .toList();
        return habit.progressOn(day, checkIns);
    }

}
