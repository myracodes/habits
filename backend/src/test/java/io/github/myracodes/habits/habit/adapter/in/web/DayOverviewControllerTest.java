package io.github.myracodes.habits.habit.adapter.in.web;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.IntegrationTest;
import io.github.myracodes.habits.security.SignedInUser;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@IntegrationTest
class DayOverviewControllerTest {

    @Autowired
    private MockMvcTester mvc;

    // A new user for each test: the overview only shows the habits of this test.
    private final SignedInUser user = SignedInUser.random();

    @Test
    void givesEachHabitWithItsProgressOnThatDay() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Sing", "frequency": {"times": 2, "cadence": "WEEKLY"}}
                """);
        UUID checkInId = checkIn(habitId, "2026-12-07");

        assertThat(mvc.get().uri("/api/days/2026-12-12").with(user))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.habits[*].progress")
                .asArray()
                .singleElement()
                .isEqualTo(Map.of(
                        "done", 1,
                        "target", 2,
                        "completed", false,
                        "periodStart", "2026-12-07",
                        "periodEnd", "2026-12-13",
                        "checkIns", List.of(Map.of(
                                "id", checkInId.toString(),
                                "habitId", habitId.toString(),
                                "date", "2026-12-07"))));
    }

    @Test
    void givesTheStreakOfEachHabit() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);
        checkIn(habitId, "2026-12-10");
        checkIn(habitId, "2026-12-11");
        checkIn(habitId, "2026-12-12");

        assertThat(mvc.get().uri("/api/days/2026-12-12").with(user))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.habits[0].streak")
                .isEqualTo(3);
    }

    @Test
    void givesThePointsOfEachHabitAndTheUsersExperience() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);
        IntStream.rangeClosed(1, 4).forEach(day -> checkIn(habitId, "2026-12-0" + day));

        assertThat(mvc.get().uri("/api/days/2026-12-04").with(user))
                .hasStatusOk()
                .bodyJson()
                .satisfies(
                        body -> assertThat(body).extractingPath("$.habits[0].points").isEqualTo(120),
                        body -> assertThat(body).extractingPath("$.experience").isEqualTo(Map.of(
                                "points", 120,
                                "level", 2,
                                "levelStart", 100,
                                "nextLevelStart", 300)));
    }

    @Test
    void givesTheBestStreakTheCheckInsAndTheBadgesOfEachHabit() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);
        // A week in a row, the 8th missed, twice on the 9th: on the 10th, the streak is 1 and the best is 7.
        IntStream.rangeClosed(1, 7).forEach(day -> checkIn(habitId, "2026-12-0" + day));
        checkIn(habitId, "2026-12-09");
        checkIn(habitId, "2026-12-09");

        assertThat(mvc.get().uri("/api/days/2026-12-10").with(user))
                .hasStatusOk()
                .bodyJson()
                .satisfies(
                        body -> assertThat(body).extractingPath("$.habits[0].streak").isEqualTo(1),
                        body -> assertThat(body).extractingPath("$.habits[0].bestStreak").isEqualTo(7),
                        body -> assertThat(body).extractingPath("$.habits[0].totalCheckIns").isEqualTo(9),
                        body -> assertThat(body).extractingPath("$.habits[0].badges").isEqualTo(List.of(
                                Map.of("kind", "STREAK", "goal", 7),
                                Map.of("kind", "CHECK_INS", "goal", 1))));
    }

    @Test
    void givesTheArchivedHabitsWithTheirLastDayAndCountsTheirPoints() {
        UUID habitId = UUID.randomUUID();
        putHabit(user, habitId, """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);
        checkIn(habitId, "2026-12-07");
        assertThat(mvc.put().uri("/api/habits/{habitId}/archive", habitId)
                .with(user)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"day": "2026-12-07"}
                        """))
                .hasStatusOk();

        // The app hides it from the day, but the experience it brought stays.
        assertThat(mvc.get().uri("/api/days/2026-12-12").with(user))
                .hasStatusOk()
                .bodyJson()
                .satisfies(
                        body -> assertThat(body).extractingPath("$.habits[0].archivedOn").isEqualTo("2026-12-07"),
                        body -> assertThat(body).extractingPath("$.habits[0].points").isEqualTo(30),
                        body -> assertThat(body).extractingPath("$.experience.points").isEqualTo(30));
    }

    @Test
    void givesOnlyTheHabitsOfTheSignedInUser() {
        putHabit(user, UUID.randomUUID(), """
                {"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);
        putHabit(SignedInUser.random(), UUID.randomUUID(), """
                {"name": "Duolingo", "frequency": {"times": 1, "cadence": "DAILY"}}
                """);

        assertThat(mvc.get().uri("/api/days/2026-12-12").with(user))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.habits[*].name")
                .asArray()
                .containsExactly("Piano");
    }

    @Test
    void rejectsADateThatDoesNotExist() {
        assertThat(mvc.get().uri("/api/days/2026-13-45").with(user)).hasStatus(HttpStatus.BAD_REQUEST);
    }

    private void putHabit(SignedInUser owner, UUID habitId, String json) {
        assertThat(mvc.put().uri("/api/habits/{habitId}", habitId)
                .with(owner)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
                .hasStatusOk();
    }

    private UUID checkIn(UUID habitId, String date) {
        UUID checkInId = UUID.randomUUID();
        assertThat(mvc.put().uri("/api/check-ins/{checkInId}", checkInId)
                .with(user)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"habitId": "%s", "date": "%s"}
                        """.formatted(habitId, date)))
                .hasStatusOk();
        return checkInId;
    }

}
