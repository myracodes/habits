package io.github.myracodes.habits.habit.adapter.in.web;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.IntegrationTest;
import io.github.myracodes.habits.security.SignedInUser;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@IntegrationTest
class PreferencesControllerTest {

    private static final String BADGES_SHOWN = """
            {"badgesShown": true}
            """;
    private static final String BADGES_HIDDEN = """
            {"badgesShown": false}
            """;

    @Autowired
    private MockMvcTester mvc;

    private final SignedInUser user = SignedInUser.random();
    private final SignedInUser otherUser = SignedInUser.random();

    @Test
    void theDayOverviewShowsTheBadgesUntilToldOtherwise() {
        assertThat(preferencesOf(user)).isEqualTo(Map.of("badgesShown", true));
    }

    @Test
    void putKeepsThePreferencesAndReturnsThem() {
        assertThat(putPreferences(user, BADGES_HIDDEN))
                .hasStatusOk()
                .bodyJson()
                .isStrictlyEqualTo(BADGES_HIDDEN);

        assertThat(preferencesOf(user)).isEqualTo(Map.of("badgesShown", false));
    }

    @Test
    void putAgainReplacesThem() {
        putPreferences(user, BADGES_HIDDEN);

        putPreferences(user, BADGES_SHOWN);

        assertThat(preferencesOf(user)).isEqualTo(Map.of("badgesShown", true));
    }

    @Test
    void doesNotChangeThoseOfAnotherUser() {
        putPreferences(user, BADGES_HIDDEN);

        assertThat(preferencesOf(otherUser)).isEqualTo(Map.of("badgesShown", true));
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"badgesShown\": null}", "{\"badgesShown\": \"hidden\"}"})
    void rejectsAMissingOrUnknownChoice(String body) {
        assertThat(putPreferences(user, body))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void requiresASignedInUser() {
        assertThat(mvc.put().uri("/api/preferences").contentType(MediaType.APPLICATION_JSON).content(BADGES_HIDDEN))
                .hasStatus(HttpStatus.UNAUTHORIZED);
    }

    private MvcTestResult putPreferences(SignedInUser owner, String body) {
        return mvc.put().uri("/api/preferences")
                .with(owner)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
    }

    private Object preferencesOf(SignedInUser owner) {
        MvcTestResult overview = mvc.get().uri("/api/days/2026-12-12").with(owner).exchange();
        return assertThat(overview).bodyJson().extractingPath("$.preferences").actual();
    }

}
