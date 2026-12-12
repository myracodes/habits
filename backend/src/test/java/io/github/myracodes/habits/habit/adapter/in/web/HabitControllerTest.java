package io.github.myracodes.habits.habit.adapter.in.web;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.IntegrationTest;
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

    @Test
    void putCreatesTheHabitAndReturnsIt() {
        UUID habitId = UUID.randomUUID();

        assertThat(putHabit(habitId, """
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
        putHabit(habitId, """
                {"name": "Sing", "frequency": {"times": 1, "cadence": "WEEKLY"}}
                """);

        assertThat(putHabit(habitId, """
                {"name": "Singing practice", "frequency": {"times": 2, "cadence": "WEEKLY"}}
                """))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.name").isEqualTo("Singing practice");
    }

    @Test
    void getReturnsTheSavedHabit() {
        UUID habitId = UUID.randomUUID();
        putHabit(habitId, """
                {"name": "Drink water", "frequency": {"times": 3, "cadence": "DAILY"}}
                """);

        assertThat(mvc.get().uri("/api/habits/{habitId}", habitId))
                .hasStatusOk()
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"id": "%s", "name": "Drink water", "frequency": {"times": 3, "cadence": "DAILY"}}
                        """.formatted(habitId));
    }

    @Test
    void getAnswersNotFoundForAnUnknownHabit() {
        assertThat(mvc.get().uri("/api/habits/{habitId}", UUID.randomUUID()))
                .hasStatus(HttpStatus.NOT_FOUND)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void rejectsABlankNameWithTheDomainMessage() {
        assertThat(putHabit(UUID.randomUUID(), """
                {"name": "  ", "frequency": {"times": 1, "cadence": "DAILY"}}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
                .bodyJson()
                .extractingPath("$.detail").isEqualTo("name must not be blank");
    }

    @Test
    void rejectsAMissingFrequency() {
        assertThat(putHabit(UUID.randomUUID(), """
                {"name": "Exercise"}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void rejectsAnUnknownCadence() {
        assertThat(putHabit(UUID.randomUUID(), """
                {"name": "Exercise", "frequency": {"times": 1, "cadence": "YEARLY"}}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void rejectsAnIdThatIsNotAUuid() {
        assertThat(mvc.put().uri("/api/habits/not-a-uuid")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name": "Exercise", "frequency": {"times": 1, "cadence": "DAILY"}}
                        """))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void deleteAnswersNoContentEvenWhenSentTwice() {
        UUID habitId = UUID.randomUUID();
        putHabit(habitId, """
                {"name": "Exercise", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);

        assertThat(mvc.delete().uri("/api/habits/{habitId}", habitId)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(mvc.delete().uri("/api/habits/{habitId}", habitId)).hasStatus(HttpStatus.NO_CONTENT);

        // The habit is really gone: it can no longer be checked in.
        assertThat(mvc.put().uri("/api/check-ins/{checkInId}", UUID.randomUUID())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"habitId": "%s", "date": "2026-12-12"}
                        """.formatted(habitId)))
                .hasStatus(HttpStatus.NOT_FOUND);
    }

    private MvcTestResult putHabit(UUID habitId, String json) {
        return mvc.put().uri("/api/habits/{habitId}", habitId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json)
                .exchange();
    }

}
