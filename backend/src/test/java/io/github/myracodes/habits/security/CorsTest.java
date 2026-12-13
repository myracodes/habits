package io.github.myracodes.habits.security;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/**
 * The app, on its own site, may call the API from a browser; other sites may not.
 * Before a call with a token, the browser asks the API first, with an OPTIONS request: the preflight.
 */
@IntegrationTest
class CorsTest {

    /** Where the app is published: the default of habits.cors.allowed-origins. */
    private static final String APP_SITE = "https://myracodes.github.io";
    private static final String SOME_HABIT = "/api/habits/6f9d3b8e-0a52-4c1e-9b7a-2d4e8f1c3a5b";

    @Autowired
    private MockMvcTester mvc;

    @Test
    void letsTheAppSendAChangeWithItsToken() {
        assertThat(mvc.options().uri(SOME_HABIT)
                .header(HttpHeaders.ORIGIN, APP_SITE)
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "PUT")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "authorization, content-type"))
                .hasStatusOk()
                .headers()
                .hasValue(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, APP_SITE)
                .hasHeaderSatisfying(HttpHeaders.ACCESS_CONTROL_ALLOW_METHODS,
                        values -> assertThat(values).singleElement().asString().contains("PUT"))
                // Asked once an hour, not before each call.
                .hasValue(HttpHeaders.ACCESS_CONTROL_MAX_AGE, "3600");
    }

    @Test
    void letsTheAppReadThatItIsNotSignedIn() {
        // Without this header, the browser would hide the 401 and report a network error.
        assertThat(mvc.get().uri("/api/days/2026-12-12").header(HttpHeaders.ORIGIN, APP_SITE))
                .hasStatus(HttpStatus.UNAUTHORIZED)
                .headers().hasValue(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, APP_SITE);
    }

    @Test
    void refusesAnotherSite() {
        assertThat(mvc.options().uri(SOME_HABIT)
                .header(HttpHeaders.ORIGIN, "https://another-site.example")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "PUT"))
                .hasStatus(HttpStatus.FORBIDDEN)
                .headers().doesNotContainHeader(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN);
    }

    @Test
    void refusesWhatTheAppNeverSends() {
        assertThat(mvc.options().uri(SOME_HABIT)
                .header(HttpHeaders.ORIGIN, APP_SITE)
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
                .hasStatus(HttpStatus.FORBIDDEN);
        assertThat(mvc.options().uri(SOME_HABIT)
                .header(HttpHeaders.ORIGIN, APP_SITE)
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "PUT")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "x-other"))
                .hasStatus(HttpStatus.FORBIDDEN);
    }

}
