package io.github.myracodes.habits.habit.adapter.in.web;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.IntegrationTest;
import io.github.myracodes.habits.security.SignedInUser;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@IntegrationTest
class CheckInControllerTest {

    @Autowired
    private MockMvcTester mvc;

    private final SignedInUser user = SignedInUser.random();
    private final SignedInUser otherUser = SignedInUser.random();
    private final UUID habitId = UUID.randomUUID();

    @BeforeEach
    void createAHabit() {
        assertThat(mvc.put().uri("/api/habits/{habitId}", habitId)
                .with(user)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name": "Drink water", "frequency": {"times": 3, "cadence": "DAILY"}}
                        """))
                .hasStatusOk();
    }

    @Test
    void putRecordsTheCheckInAndReturnsIt() {
        UUID checkInId = UUID.randomUUID();

        assertThat(putCheckIn(user, checkInId, habitId, "2026-12-12"))
                .hasStatusOk()
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"id": "%s", "habitId": "%s", "date": "2026-12-12"}
                        """.formatted(checkInId, habitId));
    }

    @Test
    void sendingTheSameCheckInAgainIsAccepted() {
        UUID checkInId = UUID.randomUUID();

        assertThat(putCheckIn(user, checkInId, habitId, "2026-12-12")).hasStatusOk();
        assertThat(putCheckIn(user, checkInId, habitId, "2026-12-12")).hasStatusOk();
    }

    @Test
    void reusingAnIdForAnotherCheckInIsAConflict() {
        UUID checkInId = UUID.randomUUID();
        putCheckIn(user, checkInId, habitId, "2026-12-12");

        assertThat(putCheckIn(user, checkInId, habitId, "2026-12-13"))
                .hasStatus(HttpStatus.CONFLICT)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void checkingInAnUnknownHabitIsNotFound() {
        assertThat(putCheckIn(user, UUID.randomUUID(), UUID.randomUUID(), "2026-12-12"))
                .hasStatus(HttpStatus.NOT_FOUND)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void checkingInAnotherUsersHabitIsNotFound() {
        assertThat(putCheckIn(otherUser, UUID.randomUUID(), habitId, "2026-12-12"))
                .hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void rejectsAnInvalidDate() {
        assertThat(putCheckIn(user, UUID.randomUUID(), habitId, "2026-02-30")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void deleteUndoesTheCheckIn() {
        UUID checkInId = UUID.randomUUID();
        putCheckIn(user, checkInId, habitId, "2026-12-12");

        assertThat(deleteCheckIn(user, checkInId)).hasStatus(HttpStatus.NO_CONTENT);

        // The id is free again: reusing it for another day is no longer a conflict.
        assertThat(putCheckIn(user, checkInId, habitId, "2026-12-13")).hasStatusOk();
    }

    @Test
    void anotherUserCannotUndoTheCheckIn() {
        UUID checkInId = UUID.randomUUID();
        putCheckIn(user, checkInId, habitId, "2026-12-12");

        assertThat(deleteCheckIn(otherUser, checkInId)).hasStatus(HttpStatus.NO_CONTENT);

        // The check-in is still there: its id is still taken.
        assertThat(putCheckIn(user, checkInId, habitId, "2026-12-13")).hasStatus(HttpStatus.CONFLICT);
    }

    private MvcTestResult putCheckIn(SignedInUser sender, UUID checkInId, UUID habitId, String date) {
        return mvc.put().uri("/api/check-ins/{checkInId}", checkInId)
                .with(sender)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"habitId": "%s", "date": "%s"}
                        """.formatted(habitId, date))
                .exchange();
    }

    private MvcTestResult deleteCheckIn(SignedInUser sender, UUID checkInId) {
        return mvc.delete().uri("/api/check-ins/{checkInId}", checkInId).with(sender).exchange();
    }

}
