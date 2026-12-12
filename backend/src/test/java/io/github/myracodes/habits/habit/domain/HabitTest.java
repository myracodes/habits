package io.github.myracodes.habits.habit.domain;

import static java.time.Month.DECEMBER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class HabitTest {

    // Fixed dates, never LocalDate.now(): a test must give the same result every day.
    private static final LocalDate MONDAY = LocalDate.of(2026, DECEMBER, 7);
    private static final LocalDate SATURDAY = LocalDate.of(2026, DECEMBER, 12);
    private static final LocalDate PREVIOUS_SUNDAY = LocalDate.of(2026, DECEMBER, 6);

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

}
