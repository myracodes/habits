package io.github.myracodes.habits.habit.adapter.in.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@SpringBootTest
@AutoConfigureMockMvc
class DayOverviewControllerTest {

    @Autowired
    private MockMvcTester mvc;

    @Test
    void givesEachHabitWithItsProgressOnThatDay() {
        UUID habitId = UUID.randomUUID();
        putHabit(habitId, """
                {"name": "Sing", "frequency": {"times": 2, "cadence": "WEEKLY"}}
                """);
        checkIn(habitId, "2026-12-07");

        // Other tests share the same in-memory storage: look for this habit only, by its id.
        assertThat(mvc.get().uri("/api/days/2026-12-12"))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.habits[?(@.id == '%s')].progress".formatted(habitId))
                .asArray()
                .singleElement()
                .isEqualTo(Map.of(
                        "done", 1,
                        "target", 2,
                        "completed", false,
                        "periodStart", "2026-12-07",
                        "periodEnd", "2026-12-13"));
    }

    @Test
    void rejectsADateThatDoesNotExist() {
        assertThat(mvc.get().uri("/api/days/2026-13-45")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    private void putHabit(UUID habitId, String json) {
        assertThat(mvc.put().uri("/api/habits/{habitId}", habitId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
                .hasStatusOk();
    }

    private void checkIn(UUID habitId, String date) {
        assertThat(mvc.put().uri("/api/check-ins/{checkInId}", UUID.randomUUID())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"habitId": "%s", "date": "%s"}
                        """.formatted(habitId, date)))
                .hasStatusOk();
    }

}
