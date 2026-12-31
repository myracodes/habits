package io.github.myracodes.habits.security;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.IntegrationTest;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/** Only signed-in users may call the API. */
@IntegrationTest
class ApiSecurityTest {

    private static final String SOME_ID = "6f9d3b8e-0a52-4c1e-9b7a-2d4e8f1c3a5b";

    @Autowired
    private MockMvcTester mvc;

    @ParameterizedTest
    @CsvSource({
            "GET, /api/days/2026-12-12",
            "GET, /api/history?from=2026-12-07&to=2026-12-13",
            "GET, /api/habits/" + SOME_ID,
            "PUT, /api/habits/" + SOME_ID,
            "DELETE, /api/habits/" + SOME_ID,
            "PUT, /api/check-ins/" + SOME_ID,
            "DELETE, /api/check-ins/" + SOME_ID,
            "PUT, /api/pauses/" + SOME_ID,
            "DELETE, /api/pauses/" + SOME_ID,
    })
    void answersUnauthorizedWithoutAToken(HttpMethod method, String path) {
        assertThat(mvc.method(method).uri(path))
                .hasStatus(HttpStatus.UNAUTHORIZED)
                // Tells the client which kind of credentials the API expects.
                .headers().hasHeaderSatisfying(HttpHeaders.WWW_AUTHENTICATE,
                        values -> assertThat(values).singleElement().asString().startsWith("Bearer"));
    }

    @Test
    void answersUnauthorizedWithAnInvalidToken() {
        assertThat(mvc.get().uri("/api/days/2026-12-12")
                .header(HttpHeaders.AUTHORIZATION, "Bearer not-a-token"))
                .hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void answersUnauthorizedWithATokenOfAnotherProject() {
        String token = TestTokens.sign(TestTokens.claimsFor(UUID.randomUUID())
                .issuer("https://another-project.supabase.co/auth/v1")
                .build());

        assertThat(mvc.get().uri("/api/days/2026-12-12")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void answersWithAValidToken() {
        assertThat(mvc.get().uri("/api/days/2026-12-12").with(SignedInUser.random()))
                .hasStatusOk();
    }

}
