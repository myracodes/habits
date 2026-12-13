package io.github.myracodes.habits.habit.adapter.out;

import static java.time.Month.DECEMBER;
import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.CheckIn;
import io.github.myracodes.habits.habit.domain.CheckInCount;
import io.github.myracodes.habits.habit.domain.CheckInId;
import io.github.myracodes.habits.habit.domain.DateRange;
import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/**
 * Contract of the {@link CheckInRepository} port: what every adapter must do.
 *
 * <p>With PostgreSQL, other tests may have stored check-ins on the same days:
 * assertions only look at the check-ins of this test's habits.
 */
public abstract class CheckInRepositoryContract {

    private static final LocalDate MONDAY = LocalDate.of(2026, DECEMBER, 7);
    private static final LocalDate SUNDAY = LocalDate.of(2026, DECEMBER, 13);
    private static final DateRange WEEK = new DateRange(MONDAY, SUNDAY);

    private final UserId owner = new UserId(UUID.randomUUID());
    private Habit habit;

    protected abstract HabitRepository habits();

    protected abstract CheckInRepository checkIns();

    @BeforeEach
    void storeAHabit() {
        // A check-in always belongs to an existing habit: the database refuses it otherwise.
        habit = Habit.create(owner, "Drink water", Frequency.daily(3));
        habits().save(habit);
    }

    @Test
    void findsASavedCheckInById() {
        CheckIn checkIn = checkInOn(MONDAY);

        checkIns().save(checkIn);

        assertThat(checkIns().findById(checkIn.id())).contains(checkIn);
    }

    @Test
    void findsNothingForAnUnknownId() {
        assertThat(checkIns().findById(CheckInId.newId())).isEmpty();
    }

    @Test
    void savingTheSameCheckInTwiceKeepsOne() {
        CheckIn checkIn = checkInOn(MONDAY);

        checkIns().save(checkIn);
        checkIns().save(checkIn);

        assertThat(ofThisHabitWithin(WEEK)).containsExactly(checkIn);
    }

    @Test
    void findWithinIncludesBothEndsOfTheRangeOnly() {
        CheckIn dayBefore = checkInOn(MONDAY.minusDays(1));
        CheckIn firstDay = checkInOn(MONDAY);
        CheckIn lastDay = checkInOn(SUNDAY);
        CheckIn dayAfter = checkInOn(SUNDAY.plusDays(1));
        checkIns().save(dayBefore);
        checkIns().save(firstDay);
        checkIns().save(lastDay);
        checkIns().save(dayAfter);

        assertThat(ofThisHabitWithin(WEEK)).containsExactlyInAnyOrder(firstDay, lastDay);
    }

    @Test
    void findWithinIncludesOnlyTheGivenHabits() {
        Habit otherHabit = Habit.create(owner, "Exercise", Frequency.daily(1));
        Habit notAsked = Habit.create(owner, "Piano", Frequency.daily(1));
        habits().save(otherHabit);
        habits().save(notAsked);
        CheckIn checkInOfThisHabit = checkInOn(MONDAY);
        CheckIn checkInOfOtherHabit = new CheckIn(CheckInId.newId(), otherHabit.getId(), MONDAY);
        checkIns().save(checkInOfThisHabit);
        checkIns().save(checkInOfOtherHabit);
        checkIns().save(new CheckIn(CheckInId.newId(), notAsked.getId(), MONDAY));

        assertThat(checkIns().findWithin(List.of(habit.getId(), otherHabit.getId()), WEEK))
                .containsExactlyInAnyOrder(checkInOfThisHabit, checkInOfOtherHabit);
    }

    @Test
    void findWithinFindsNothingWithoutHabits() {
        checkIns().save(checkInOn(MONDAY));

        assertThat(checkIns().findWithin(List.of(), WEEK)).isEmpty();
    }

    @Test
    void countPerDayCountsTheCheckInsOfEachHabitOnEachDay() {
        Habit otherHabit = Habit.create(owner, "Exercise", Frequency.daily(1));
        habits().save(otherHabit);
        checkIns().save(checkInOn(MONDAY));
        checkIns().save(checkInOn(MONDAY));
        checkIns().save(checkInOn(SUNDAY.plusDays(30)));
        checkIns().save(new CheckIn(CheckInId.newId(), otherHabit.getId(), MONDAY));

        assertThat(checkIns().countPerDay(List.of(habit.getId(), otherHabit.getId())))
                .containsExactlyInAnyOrder(
                        new CheckInCount(habit.getId(), MONDAY, 2),
                        new CheckInCount(habit.getId(), SUNDAY.plusDays(30), 1),
                        new CheckInCount(otherHabit.getId(), MONDAY, 1));
    }

    @Test
    void countPerDayIncludesOnlyTheGivenHabits() {
        Habit notAsked = Habit.create(owner, "Piano", Frequency.daily(1));
        habits().save(notAsked);
        checkIns().save(checkInOn(MONDAY));
        checkIns().save(new CheckIn(CheckInId.newId(), notAsked.getId(), MONDAY));

        assertThat(checkIns().countPerDay(List.of(habit.getId())))
                .containsExactly(new CheckInCount(habit.getId(), MONDAY, 1));
    }

    @Test
    void countPerDayFindsNothingWithoutHabits() {
        checkIns().save(checkInOn(MONDAY));

        assertThat(checkIns().countPerDay(List.of())).isEmpty();
    }

    @Test
    void deleteByIdRemovesOnlyThatCheckIn() {
        CheckIn removed = checkInOn(MONDAY);
        CheckIn kept = checkInOn(MONDAY);
        checkIns().save(removed);
        checkIns().save(kept);

        checkIns().deleteById(removed.id());

        assertThat(ofThisHabitWithin(WEEK)).containsExactly(kept);
    }

    @Test
    void deleteByHabitIdRemovesOnlyTheCheckInsOfThatHabit() {
        Habit otherHabit = Habit.create(owner, "Exercise", Frequency.daily(1));
        habits().save(otherHabit);
        CheckIn checkInOfThisHabit = checkInOn(MONDAY);
        CheckIn checkInOfOtherHabit = new CheckIn(CheckInId.newId(), otherHabit.getId(), MONDAY);
        checkIns().save(checkInOfThisHabit);
        checkIns().save(checkInOfOtherHabit);

        checkIns().deleteByHabitId(habit.getId());

        assertThat(checkIns().findById(checkInOfThisHabit.id())).isEmpty();
        assertThat(checkIns().findById(checkInOfOtherHabit.id())).contains(checkInOfOtherHabit);
    }

    private CheckIn checkInOn(LocalDate date) {
        return new CheckIn(CheckInId.newId(), habit.getId(), date);
    }

    private List<CheckIn> ofThisHabitWithin(DateRange range) {
        return checkIns().findWithin(List.of(habit.getId()), range);
    }

}
