package io.github.myracodes.habits.habit.adapter.in.web;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.IntegrationTest;
import io.github.myracodes.habits.security.SignedInUser;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@IntegrationTest
class HistoryControllerTest {

    @Autowired
    private MockMvcTester mvc;

    // A new user for each test: the history only shows the habits of this test.
    private final SignedInUser user = SignedInUser.random();

    @Test
    void givesTheDaysAndPeriodsOfEachHabit() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Sing", "frequency": {"times": 2, "cadence": "WEEKLY"}}
                """);
        checkIn(habitId, "2026-12-07");
        checkIn(habitId, "2026-12-10");
        checkIn(habitId, "2026-12-10");
        checkIn(habitId, "2026-12-15");

        // From Wednesday 9 to Tuesday 15: Monday 7 is outside, but its week is counted whole.
        assertThat(mvc.get().uri("/api/history?from=2026-12-09&to=2026-12-15").with(user))
                .hasStatusOk()
                .bodyJson()
                .satisfies(
                        body -> assertThat(body).extractingPath("$.from").isEqualTo("2026-12-09"),
                        body -> assertThat(body).extractingPath("$.to").isEqualTo("2026-12-15"),
                        body -> assertThat(body).extractingPath("$.habits[0]").isEqualTo(Map.of(
                                "id", habitId.toString(),
                                "name", "Sing",
                                "frequency", Map.of(
                                        "times", 2,
                                        "cadence", "WEEKLY",
                                        "days", List.of("MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY",
                                                "SATURDAY", "SUNDAY")),
                                "days", List.of(
                                        Map.of("date", "2026-12-10", "done", 2),
                                        Map.of("date", "2026-12-15", "done", 1)),
                                "periods", List.of(
                                        period("2026-12-07", "2026-12-13", 3, true),
                                        period("2026-12-14", "2026-12-20", 1, false)))));
    }

    @Test
    void givesOnlyTheHabitsOfTheSignedInUser() {
        putHabit(user, UUID.randomUUID(), """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);
        putHabit(SignedInUser.random(), UUID.randomUUID(), """
                {"name": "Duolingo", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);

        assertThat(mvc.get().uri("/api/history?from=2026-12-07&to=2026-12-13").with(user))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.habits[*].name")
                .asArray()
                .containsExactly("Piano");
    }

    @Test
    void rejectsARangeThatEndsBeforeItStarts() {
        assertThat(mvc.get().uri("/api/history?from=2026-12-13&to=2026-12-07").with(user))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson()
                .extractingPath("$.detail")
                .asString()
                .contains("must not be before");
    }

    @Test
    void rejectsMoreThanAYear() {
        assertThat(mvc.get().uri("/api/history?from=2026-01-01&to=2027-01-02").with(user))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson()
                .extractingPath("$.detail")
                .asString()
                .contains("at most 366 days");
    }

    @Test
    void rejectsAMissingOrInvalidDate() {
        assertThat(mvc.get().uri("/api/history?from=2026-12-07").with(user))
                .hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(mvc.get().uri("/api/history?from=2026-12-07&to=2026-13-45").with(user))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    private static Map<String, Object> period(String start, String end, int done, boolean completed) {
        return Map.of("start", start, "end", end, "done", done, "target", 2, "completed", completed);
    }

    private void putHabit(SignedInUser owner, UUID habitId, String json) {
        assertThat(mvc.put().uri("/api/habits/{habitId}", habitId)
                .with(owner)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
                .hasStatusOk();
    }

    private void checkIn(UUID habitId, String date) {
        assertThat(mvc.put().uri("/api/check-ins/{checkInId}", UUID.randomUUID())
                .with(user)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"habitId": "%s", "date": "%s"}
                        """.formatted(habitId, date)))
                .hasStatusOk();
    }

}
