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
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@IntegrationTest
class CategoryControllerTest {

    @Autowired
    private MockMvcTester mvc;

    private final SignedInUser user = SignedInUser.random();
    private final SignedInUser otherUser = SignedInUser.random();

    @Test
    void putCreatesTheCategoryAndReturnsIt() {
        UUID categoryId = UUID.randomUUID();

        assertThat(putCategory(user, categoryId, """
                {"name": "Health", "colour": "MINT", "position": 0}
                """))
                .hasStatusOk()
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"id": "%s", "name": "Health", "colour": "MINT", "position": 0}
                        """.formatted(categoryId));
    }

    @Test
    void theDayOverviewGivesTheCategoriesInTheirOrder() {
        UUID health = UUID.randomUUID();
        UUID leisure = UUID.randomUUID();
        putCategory(user, leisure, """
                {"name": "Leisure", "colour": "ROSE", "position": 1}
                """);
        putCategory(user, health, """
                {"name": "Health", "colour": "MINT", "position": 0}
                """);

        assertThat(mvc.get().uri("/api/days/2026-12-12").with(user))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.categories")
                .isEqualTo(List.of(
                        Map.of("id", health.toString(), "name", "Health", "colour", "MINT", "position", 0),
                        Map.of("id", leisure.toString(), "name", "Leisure", "colour", "ROSE", "position", 1)));
    }

    @Test
    void putAgainUpdatesTheCategory() {
        UUID categoryId = UUID.randomUUID();
        putCategory(user, categoryId, """
                {"name": "Health", "colour": "MINT", "position": 0}
                """);

        assertThat(putCategory(user, categoryId, """
                {"name": "Body", "colour": "SKY", "position": 2}
                """))
                .hasStatusOk()
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"name": "Body", "colour": "SKY", "position": 2}
                        """);
        assertThat(overviewOf(user)).bodyJson().extractingPath("$.categories").asArray().hasSize(1);
    }

    @Test
    void anotherUserCannotChangeTheCategory() {
        UUID categoryId = UUID.randomUUID();
        putCategory(user, categoryId, """
                {"name": "Health", "colour": "MINT", "position": 0}
                """);

        assertThat(putCategory(otherUser, categoryId, """
                {"name": "Taken", "colour": "ROSE", "position": 0}
                """))
                .hasStatus(HttpStatus.NOT_FOUND)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
        assertThat(overviewOf(otherUser)).bodyJson().extractingPath("$.categories").asArray().isEmpty();
    }

    @Test
    void anotherUserCannotDeleteTheCategory() {
        UUID categoryId = UUID.randomUUID();
        putCategory(user, categoryId, """
                {"name": "Health", "colour": "MINT", "position": 0}
                """);

        // 204 as for any category that does not exist: the answer does not tell that the id is taken.
        assertThat(mvc.delete().uri("/api/categories/{categoryId}", categoryId).with(otherUser))
                .hasStatus(HttpStatus.NO_CONTENT);

        assertThat(overviewOf(user)).bodyJson().extractingPath("$.categories").asArray().hasSize(1);
    }

    @Test
    void deleteAnswersNoContentEvenWhenSentTwice() {
        UUID categoryId = UUID.randomUUID();
        putCategory(user, categoryId, """
                {"name": "Health", "colour": "MINT", "position": 0}
                """);

        assertThat(mvc.delete().uri("/api/categories/{categoryId}", categoryId).with(user))
                .hasStatus(HttpStatus.NO_CONTENT);
        assertThat(mvc.delete().uri("/api/categories/{categoryId}", categoryId).with(user))
                .hasStatus(HttpStatus.NO_CONTENT);

        assertThat(overviewOf(user)).bodyJson().extractingPath("$.categories").asArray().isEmpty();
    }

    @Test
    void deletingACategoryKeepsItsHabitsInNone() {
        UUID categoryId = UUID.randomUUID();
        putCategory(user, categoryId, """
                {"name": "Health", "colour": "MINT", "position": 0}
                """);
        UUID habitId = UUID.randomUUID();
        assertThat(mvc.put().uri("/api/habits/{habitId}", habitId)
                .with(user)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name": "Vitamins", "frequency": {"times": 1, "cadence": "DAILY"}, "categoryId": "%s"}
                        """.formatted(categoryId)))
                .hasStatusOk();

        assertThat(mvc.delete().uri("/api/categories/{categoryId}", categoryId).with(user))
                .hasStatus(HttpStatus.NO_CONTENT);

        assertThat(overviewOf(user)).bodyJson().extractingPath("$.habits[0].categoryId").isNull();
    }

    @Test
    void theDayOverviewGivesTheCategoryOfEachHabit() {
        UUID categoryId = UUID.randomUUID();
        putCategory(user, categoryId, """
                {"name": "Health", "colour": "MINT", "position": 0}
                """);
        assertThat(mvc.put().uri("/api/habits/{habitId}", UUID.randomUUID())
                .with(user)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name": "Vitamins", "frequency": {"times": 1, "cadence": "DAILY"}, "categoryId": "%s"}
                        """.formatted(categoryId)))
                .hasStatusOk();

        assertThat(overviewOf(user)).bodyJson().extractingPath("$.habits[0].categoryId")
                .isEqualTo(categoryId.toString());
    }

    @Test
    void rejectsABlankNameWithTheDomainMessage() {
        assertThat(putCategory(user, UUID.randomUUID(), """
                {"name": " ", "colour": "MINT", "position": 0}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
                .bodyJson()
                .extractingPath("$.detail").isEqualTo("name must not be blank");
    }

    @Test
    void rejectsAnUnknownColour() {
        assertThat(putCategory(user, UUID.randomUUID(), """
                {"name": "Health", "colour": "BLACK", "position": 0}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void rejectsAMissingPosition() {
        assertThat(putCategory(user, UUID.randomUUID(), """
                {"name": "Health", "colour": "MINT"}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void rejectsANegativePosition() {
        assertThat(putCategory(user, UUID.randomUUID(), """
                {"name": "Health", "colour": "MINT", "position": -1}
                """))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void needsASignedInUser() {
        assertThat(mvc.put().uri("/api/categories/{categoryId}", UUID.randomUUID())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name": "Health", "colour": "MINT", "position": 0}
                        """))
                .hasStatus(HttpStatus.UNAUTHORIZED);
    }

    private MvcTestResult putCategory(SignedInUser sender, UUID categoryId, String json) {
        return mvc.put().uri("/api/categories/{categoryId}", categoryId)
                .with(sender)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json)
                .exchange();
    }

    /** The day overview, which gives the categories. */
    private MvcTestResult overviewOf(SignedInUser owner) {
        return mvc.get().uri("/api/days/2026-12-12").with(owner).exchange();
    }

}
