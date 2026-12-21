package io.github.myracodes.habits.habit.adapter.in.web;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.IntegrationTest;
import io.github.myracodes.habits.security.SignedInUser;
import java.util.UUID;
import org.junit.jupiter.api.Test;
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
                {"name": "Exercise", "frequency": {"times": 1, "cadence": "YEARLY"}}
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
