package io.github.myracodes.habits.security;

import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/**
 * A user signed in with Supabase, for the API tests. Adds their token to a request:
 * {@code mvc.get().uri("/api/days/2026-12-12").with(user)}.
 *
 * <p>Tests that share the database use a new random user each: they only see their own habits.
 */
public record SignedInUser(UUID id) implements RequestPostProcessor {

    public static SignedInUser random() {
        return new SignedInUser(UUID.randomUUID());
    }

    @Override
    public MockHttpServletRequest postProcessRequest(MockHttpServletRequest request) {
        request.addHeader(HttpHeaders.AUTHORIZATION, "Bearer " + TestTokens.forUser(id));
        return request;
    }

}
