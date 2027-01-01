package io.github.myracodes.habits.habit.adapter.in.web;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.IntegrationTest;
import io.github.myracodes.habits.security.SignedInUser;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

// Sends real HTTP requests to the whole application (and its database), without opening a network port.
@IntegrationTest
class HabitControllerTest {

    @Autowired
    private MockMvcTester mvc;

    // JUnit creates a new instance for each test: each test has its own users.
    private final SignedInUser user = SignedInUser.random();
    private final SignedInUser otherUser = SignedInUser.random();

    @Test
    void putCreatesTheHabitAndReturnsIt() {
        UUID habitId = UUID.randomUUID();

        assertThat(putHabit(user, habitId, """
                {"name": "Drink water", "frequency": {"times": 3, "cadence": "DAILY"}}
                """))
                .hasStatusOk()
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"id": "%s", "name": "Drink water", "frequency": {"times": 3, "cadence": "DAILY"}}
                        """.formatted(habitId));
    }

    @Test
    void acceptsAYearlyHabit() {
        UUID habitId = UUID.randomUUID();

        assertThat(putHabit(user, habitId, """
                {"name": "See the dentist", "frequency": {"times": 1, "cadence": "YEARLY"}}
                """))
                .hasStatusOk();

        // Read back from the database, which checks the cadences too.
        assertThat(getHabit(user, habitId))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.frequency.cadence").isEqualTo("YEARLY");
    }

    @Test
    void putAgainUpdatesTheHabit() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Sing", "frequency": {"times": 1, "cadence": "WEEKLY"}}
                """);

        assertThat(putHabit(user, habitId, """
                {"name": "Singing practice", "frequency": {"times": 2, "cadence": "WEEKLY"}}
                """))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.name").isEqualTo("Singing practice");
    }

    @Test
    void getReturnsTheSavedHabit() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Drink water", "frequency": {"times": 3, "cadence": "DAILY"}}
                """);

        assertThat(getHabit(user, habitId))
                .hasStatusOk()
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"id": "%s", "name": "Drink water", "frequency": {"times": 3, "cadence": "DAILY"}}
                        """.formatted(habitId));
    }

    @Test
    void getAnswersNotFoundForAnUnknownHabit() {
        assertThat(getHabit(user, UUID.randomUUID()))
                .hasStatus(HttpStatus.NOT_FOUND)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void anotherUserCannotSeeTheHabit() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);

        assertThat(getHabit(otherUser, habitId)).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void anotherUserCannotChangeTheHabit() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);

        assertThat(putHabit(otherUser, habitId, """
                {"name": "Something else", "frequency": {"times": 2, "cadence": "WEEKLY"}}
                """))
                .hasStatus(HttpStatus.NOT_FOUND);

        assertThat(getHabit(user, habitId)).bodyJson().extractingPath("$.name").isEqualTo("Piano");
    }

    @Test
    void anotherUserCannotDeleteTheHabit() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);

        // 204 as for any habit that does not exist: the answer does not tell that the id is taken.
        assertThat(mvc.delete().uri("/api/habits/{habitId}", habitId).with(otherUser))
                .hasStatus(HttpStatus.NO_CONTENT);

        assertThat(getHabit(user, habitId)).hasStatusOk();
    }

    @Test
    void storesTheDaysADailyHabitIsDue() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Vitamins", "frequency": {"times": 1, "cadence": "DAILY", "days": ["SUNDAY", "WEDNESDAY"]}}
                """);

        assertThat(getHabit(user, habitId))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.frequency.days").asArray().containsExactly("WEDNESDAY", "SUNDAY");
    }

    @Test
    void aHabitSentWithoutDaysIsDueEveryDay() {
        assertThat(putHabit(user, UUID.randomUUID(), """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.frequency.days").asArray()
                .containsExactly("MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY");
    }

    @Test
    void rejectsADailyHabitDueOnNoDay() {
        assertThat(putHabit(user, UUID.randomUUID(), """
                {"name": "Vitamins", "frequency": {"times": 1, "cadence": "DAILY", "days": []}}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson()
                .extractingPath("$.detail").isEqualTo("days must not be empty");
    }

    @Test
    void rejectsDaysForAWeeklyHabit() {
        assertThat(putHabit(user, UUID.randomUUID(), """
                {"name": "Sing", "frequency": {"times": 2, "cadence": "WEEKLY", "days": ["TUESDAY", "THURSDAY"]}}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson()
                .extractingPath("$.detail").asString().contains("only be chosen for a daily habit");
    }

    @Test
    void rejectsAnUnknownDay() {
        assertThat(putHabit(user, UUID.randomUUID(), """
                {"name": "Vitamins", "frequency": {"times": 1, "cadence": "DAILY", "days": ["FUNDAY"]}}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void storesTheMonthsOfAYearlyHabit() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "See the dentist", "frequency":
                    {"times": 1, "cadence": "YEARLY", "months": {"first": 2, "last": 4}}}
                """);

        assertThat(getHabit(user, habitId))
                .hasStatusOk()
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"frequency": {"months": {"first": 2, "last": 4}}}
                        """);
    }

    @Test
    void aHabitSentWithoutMonthsIsForTheWholeYear() {
        assertThat(putHabit(user, UUID.randomUUID(), """
                {"name": "See the dentist", "frequency": {"times": 1, "cadence": "YEARLY"}}
                """))
                .hasStatusOk()
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"frequency": {"months": {"first": 1, "last": 12}}}
                        """);
    }

    @Test
    void rejectsMonthsForAMonthlyHabit() {
        assertThat(putHabit(user, UUID.randomUUID(), """
                {"name": "Budget", "frequency":
                    {"times": 1, "cadence": "MONTHLY", "months": {"first": 2, "last": 4}}}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson()
                .extractingPath("$.detail").asString().contains("only be chosen for a yearly habit");
    }

    @Test
    void rejectsMonthsFromOneYearToTheNext() {
        assertThat(putHabit(user, UUID.randomUUID(), """
                {"name": "Ski", "frequency":
                    {"times": 1, "cadence": "YEARLY", "months": {"first": 11, "last": 2}}}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson()
                .extractingPath("$.detail").asString().contains("last month must not be before the first one");
    }

    @ParameterizedTest
    @ValueSource(ints = {0, 13})
    void rejectsAMonthThatDoesNotExist(int month) {
        assertThat(putHabit(user, UUID.randomUUID(), """
                {"name": "See the dentist", "frequency":
                    {"times": 1, "cadence": "YEARLY", "months": {"first": %d, "last": 12}}}
                """.formatted(month)))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void rejectsMonthsWithoutTheLastOne() {
        assertThat(putHabit(user, UUID.randomUUID(), """
                {"name": "See the dentist", "frequency":
                    {"times": 1, "cadence": "YEARLY", "months": {"first": 2}}}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void storesTheCategoryOfAHabit() {
        UUID categoryId = putCategory(user, "Health");
        UUID habitId = UUID.randomUUID();

        assertThat(putHabit(user, habitId, """
                {"name": "Vitamins", "frequency": {"times": 1, "cadence": "DAILY"}, "categoryId": "%s"}
                """.formatted(categoryId)))
                .hasStatusOk();

        assertThat(getHabit(user, habitId)).bodyJson().extractingPath("$.categoryId").isEqualTo(categoryId.toString());
    }

    @Test
    void aHabitSentWithoutCategoryIsInNone() {
        UUID categoryId = putCategory(user, "Health");
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Vitamins", "frequency": {"times": 1, "cadence": "DAILY"}, "categoryId": "%s"}
                """.formatted(categoryId));

        putHabit(user, habitId, """
                {"name": "Vitamins", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);

        assertThat(getHabit(user, habitId)).bodyJson().extractingPath("$.categoryId").isNull();
    }

    @Test
    void answersNotFoundForAnotherUsersCategory() {
        UUID theirCategory = putCategory(otherUser, "Health");

        assertThat(putHabit(user, UUID.randomUUID(), """
                {"name": "Vitamins", "frequency": {"times": 1, "cadence": "DAILY"}, "categoryId": "%s"}
                """.formatted(theirCategory)))
                .hasStatus(HttpStatus.NOT_FOUND)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void rejectsABlankNameWithTheDomainMessage() {
        assertThat(putHabit(user, UUID.randomUUID(), """
                {"name": "  ", "frequency": {"times": 1, "cadence": "DAILY"}}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
                .bodyJson()
                .extractingPath("$.detail").isEqualTo("name must not be blank");
    }

    @Test
    void rejectsAMissingFrequency() {
        assertThat(putHabit(user, UUID.randomUUID(), """
                {"name": "Exercise"}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void rejectsAnUnknownCadence() {
        assertThat(putHabit(user, UUID.randomUUID(), """
                {"name": "Exercise", "frequency": {"times": 1, "cadence": "HOURLY"}}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void rejectsAnIdThatIsNotAUuid() {
        assertThat(mvc.put().uri("/api/habits/not-a-uuid")
                .with(user)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name": "Exercise", "frequency": {"times": 1, "cadence": "DAILY"}}
                        """))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void deleteAnswersNoContentEvenWhenSentTwice() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Exercise", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);

        assertThat(mvc.delete().uri("/api/habits/{habitId}", habitId).with(user)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(mvc.delete().uri("/api/habits/{habitId}", habitId).with(user)).hasStatus(HttpStatus.NO_CONTENT);

        // The habit is really gone: it can no longer be checked in.
        assertThat(mvc.put().uri("/api/check-ins/{checkInId}", UUID.randomUUID())
                .with(user)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"habitId": "%s", "date": "2026-12-12"}
                        """.formatted(habitId)))
                .hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void archiveAnswersTheHabitWithItsLastDay() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);

        assertThat(archive(user, habitId, "2026-12-12"))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.archivedOn").isEqualTo("2026-12-12");
        assertThat(getHabit(user, habitId)).bodyJson().extractingPath("$.archivedOn").isEqualTo("2026-12-12");
    }

    @Test
    void aFollowedHabitHasNoArchiveDay() {
        UUID habitId = UUID.randomUUID();

        assertThat(putHabit(user, habitId, """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """))
                .bodyJson()
                .extractingPath("$.archivedOn").isNull();
    }

    @Test
    void savingAnArchivedHabitKeepsItArchived() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);
        archive(user, habitId, "2026-12-12");

        assertThat(putHabit(user, habitId, """
                {"name": "Piano lessons", "frequency": {"times": 1, "cadence": "DAILY"}}
                """))
                .bodyJson()
                .extractingPath("$.archivedOn").isEqualTo("2026-12-12");
    }

    @Test
    void restoreAnswersNoContentEvenWhenSentTwice() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);
        archive(user, habitId, "2026-12-12");

        assertThat(restore(user, habitId)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(restore(user, habitId)).hasStatus(HttpStatus.NO_CONTENT);

        assertThat(getHabit(user, habitId)).bodyJson().extractingPath("$.archivedOn").isNull();
    }

    @Test
    void anotherUserCannotArchiveOrRestoreTheHabit() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);

        assertThat(archive(otherUser, habitId, "2026-12-12")).hasStatus(HttpStatus.NOT_FOUND);
        archive(user, habitId, "2026-12-12");
        // As for a deletion: nothing to restore for them, and the id is not said to be taken.
        assertThat(restore(otherUser, habitId)).hasStatus(HttpStatus.NO_CONTENT);

        assertThat(getHabit(user, habitId)).bodyJson().extractingPath("$.archivedOn").isEqualTo("2026-12-12");
    }

    @Test
    void rejectsAnArchiveWithoutDay() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);

        assertThat(mvc.put().uri("/api/habits/{habitId}/archive", habitId)
                .with(user)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void anArchivedHabitCannotBeCheckedInUntilItIsRestored() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);
        archive(user, habitId, "2026-12-12");

        assertThat(checkIn(habitId, "2026-12-12"))
                .hasStatus(HttpStatus.CONFLICT)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);

        restore(user, habitId);
        assertThat(checkIn(habitId, "2026-12-12")).hasStatusOk();
    }

    private MvcTestResult archive(SignedInUser sender, UUID habitId, String day) {
        return mvc.put().uri("/api/habits/{habitId}/archive", habitId)
                .with(sender)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"day": "%s"}
                        """.formatted(day))
                .exchange();
    }

    private MvcTestResult restore(SignedInUser sender, UUID habitId) {
        return mvc.delete().uri("/api/habits/{habitId}/archive", habitId).with(sender).exchange();
    }

    private MvcTestResult checkIn(UUID habitId, String date) {
        return mvc.put().uri("/api/check-ins/{checkInId}", UUID.randomUUID())
                .with(user)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"habitId": "%s", "date": "%s"}
                        """.formatted(habitId, date))
                .exchange();
    }

    private MvcTestResult putHabit(SignedInUser sender, UUID habitId, String json) {
        return mvc.put().uri("/api/habits/{habitId}", habitId)
                .with(sender)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json)
                .exchange();
    }

    private UUID putCategory(SignedInUser owner, String name) {
        UUID categoryId = UUID.randomUUID();
        assertThat(mvc.put().uri("/api/categories/{categoryId}", categoryId)
                .with(owner)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name": "%s", "colour": "MINT", "position": 0}
                        """.formatted(name)))
                .hasStatusOk();
        return categoryId;
    }

    private MvcTestResult getHabit(SignedInUser sender, UUID habitId) {
        return mvc.get().uri("/api/habits/{habitId}", habitId).with(sender).exchange();
    }

}
