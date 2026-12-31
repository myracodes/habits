package io.github.myracodes.habits.habit.adapter.in.web;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.IntegrationTest;
import io.github.myracodes.habits.security.SignedInUser;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@IntegrationTest
class PauseControllerTest {

    private static final String HOLIDAY = """
            {"reason": "HOLIDAY", "start": "2026-12-08", "end": "2026-12-10"}
            """;

    @Autowired
    private MockMvcTester mvc;

    private final SignedInUser user = SignedInUser.random();
    private final SignedInUser otherUser = SignedInUser.random();

    @Test
    void putCreatesThePauseAndReturnsIt() {
        UUID pauseId = UUID.randomUUID();

        assertThat(putPause(user, pauseId, HOLIDAY))
                .hasStatusOk()
                .bodyJson()
                .isStrictlyEqualTo("""
                        {"id": "%s", "reason": "HOLIDAY", "start": "2026-12-08", "end": "2026-12-10"}
                        """.formatted(pauseId));
    }

    @Test
    void putAgainUpdatesThePause() {
        UUID pauseId = UUID.randomUUID();
        putPause(user, pauseId, HOLIDAY);

        assertThat(putPause(user, pauseId, """
                {"reason": "SICKNESS", "start": "2026-12-09", "end": "2026-12-09"}
                """)).hasStatusOk();

        assertThat(overviewOf(user)).bodyJson().extractingPath("$.pauses").isEqualTo(List.of(
                Map.of("id", pauseId.toString(), "reason", "SICKNESS", "start", "2026-12-09", "end", "2026-12-09")));
    }

    @Test
    void theDayOverviewGivesThePausesOldestFirst() {
        putPause(user, UUID.randomUUID(), HOLIDAY);
        putPause(user, UUID.randomUUID(), """
                {"reason": "SICKNESS", "start": "2026-11-02", "end": "2026-11-03"}
                """);
        putPause(user, UUID.randomUUID(), """
                {"reason": "HOLIDAY", "start": "2027-02-20", "end": "2027-02-28"}
                """);

        assertThat(overviewOf(user)).bodyJson().extractingPath("$.pauses[*].start").asArray()
                .containsExactly("2026-11-02", "2026-12-08", "2027-02-20");
    }

    @Test
    void aPauseDeclaredAfterwardsRepairsTheStreakAndDeletingItBreaksItAgain() {
        UUID habitId = UUID.randomUUID();
        mvc.put().uri("/api/habits/{habitId}", habitId)
                .with(user)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                        """)
                .exchange();
        // The 8th, 9th and 10th are missed.
        List.of("2026-12-06", "2026-12-07", "2026-12-11", "2026-12-12").forEach(day -> checkIn(habitId, day));
        assertThat(overviewOf(user)).bodyJson().extractingPath("$.habits[0].streak").isEqualTo(2);
        UUID pauseId = UUID.randomUUID();

        putPause(user, pauseId, HOLIDAY);

        assertThat(overviewOf(user)).bodyJson().satisfies(
                body -> assertThat(body).extractingPath("$.habits[0].streak").isEqualTo(4),
                body -> assertThat(body).extractingPath("$.habits[0].bestStreak").isEqualTo(4));

        assertThat(mvc.delete().uri("/api/pauses/{pauseId}", pauseId).with(user)).hasStatus(HttpStatus.NO_CONTENT);

        assertThat(overviewOf(user)).bodyJson().extractingPath("$.habits[0].streak").isEqualTo(2);
    }

    @Test
    void anotherUserNeitherSeesNorChangesNorDeletesThePause() {
        UUID pauseId = UUID.randomUUID();
        putPause(user, pauseId, HOLIDAY);

        assertThat(overviewOf(otherUser)).bodyJson().extractingPath("$.pauses").asArray().isEmpty();
        assertThat(putPause(otherUser, pauseId, """
                {"reason": "SICKNESS", "start": "2026-12-01", "end": "2026-12-01"}
                """))
                .hasStatus(HttpStatus.NOT_FOUND)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
        // 204 as for any pause that does not exist: the answer does not tell that the id is taken.
        assertThat(mvc.delete().uri("/api/pauses/{pauseId}", pauseId).with(otherUser))
                .hasStatus(HttpStatus.NO_CONTENT);

        assertThat(overviewOf(user)).bodyJson().extractingPath("$.pauses[*].reason").asArray()
                .containsExactly("HOLIDAY");
    }

    @Test
    void deleteAnswersNoContentEvenWhenSentTwice() {
        UUID pauseId = UUID.randomUUID();
        putPause(user, pauseId, HOLIDAY);

        assertThat(mvc.delete().uri("/api/pauses/{pauseId}", pauseId).with(user)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(mvc.delete().uri("/api/pauses/{pauseId}", pauseId).with(user)).hasStatus(HttpStatus.NO_CONTENT);

        assertThat(overviewOf(user)).bodyJson().extractingPath("$.pauses").asArray().isEmpty();
    }

    @Test
    void rejectsAnEndBeforeTheStartWithTheDomainMessage() {
        assertThat(putPause(user, UUID.randomUUID(), """
                {"reason": "HOLIDAY", "start": "2026-12-10", "end": "2026-12-08"}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
                .bodyJson()
                .extractingPath("$.detail").isEqualTo("end (2026-12-08) must not be before start (2026-12-10)");
    }

    @ParameterizedTest
    @ValueSource(strings = {
            // Longer than a year.
            "{\"reason\": \"HOLIDAY\", \"start\": \"2026-12-08\", \"end\": \"2028-12-10\"}",
            // An unknown reason.
            "{\"reason\": \"LAZINESS\", \"start\": \"2026-12-08\", \"end\": \"2026-12-10\"}",
            // Something missing.
            "{\"start\": \"2026-12-08\", \"end\": \"2026-12-10\"}",
            "{\"reason\": \"HOLIDAY\", \"end\": \"2026-12-10\"}",
            "{\"reason\": \"HOLIDAY\", \"start\": \"2026-12-08\"}",
    })
    void rejectsAnInvalidPause(String json) {
        assertThat(putPause(user, UUID.randomUUID(), json)).hasStatus(HttpStatus.BAD_REQUEST);

        assertThat(overviewOf(user)).bodyJson().extractingPath("$.pauses").asArray().isEmpty();
    }

    private MvcTestResult putPause(SignedInUser sender, UUID pauseId, String json) {
        return mvc.put().uri("/api/pauses/{pauseId}", pauseId)
                .with(sender)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json)
                .exchange();
    }

    private void checkIn(UUID habitId, String date) {
        mvc.put().uri("/api/check-ins/{checkInId}", UUID.randomUUID())
                .with(user)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"habitId": "%s", "date": "%s"}
                        """.formatted(habitId, date))
                .exchange();
    }

    /** The day overview, which gives the pauses. */
    private MvcTestResult overviewOf(SignedInUser owner) {
        return mvc.get().uri("/api/days/2026-12-12").with(owner).exchange();
    }

}
