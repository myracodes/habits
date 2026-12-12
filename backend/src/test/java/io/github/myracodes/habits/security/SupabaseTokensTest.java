package io.github.myracodes.habits.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.myracodes.habits.user.domain.UserId;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

/**
 * Which tokens the API accepts. Every rejected token answers 401: the Spring Security filter turns
 * a {@link BadJwtException} into that status.
 */
class SupabaseTokensTest {

    private final JwtDecoder decoder = TestTokens.decoder();
    private final UUID userId = UUID.randomUUID();

    @Test
    void acceptsATokenOfTheProjectAndGivesItsUser() {
        Jwt token = decoder.decode(TestTokens.forUser(userId));

        Authentication authentication = SupabaseTokens.toAuthentication(token);

        assertThat(authentication.isAuthenticated()).isTrue();
        assertThat(authentication.getPrincipal()).isEqualTo(new UserId(userId));
    }

    @Test
    void rejectsAnExpiredToken() {
        Instant twoHoursAgo = Instant.now().minus(Duration.ofHours(2));
        String token = TestTokens.sign(TestTokens.claimsFor(userId)
                .issuedAt(twoHoursAgo)
                .expiresAt(twoHoursAgo.plus(Duration.ofHours(1)))
                .build());

        assertThatThrownBy(() -> decoder.decode(token))
                .isInstanceOf(BadJwtException.class)
                .hasMessageContaining("expired");
    }

    @Test
    void rejectsATokenOfAnotherProject() {
        String token = TestTokens.sign(TestTokens.claimsFor(userId)
                .issuer("https://another-project.supabase.co/auth/v1")
                .build());

        assertThatThrownBy(() -> decoder.decode(token))
                .isInstanceOf(BadJwtException.class)
                .hasMessageContaining("iss");
    }

    @Test
    void rejectsATokenThatIsNotForASignedInUser() {
        String token = TestTokens.sign(TestTokens.claimsFor(userId)
                .audience(List.of("anon"))
                .build());

        assertThatThrownBy(() -> decoder.decode(token))
                .isInstanceOf(BadJwtException.class)
                .hasMessageContaining("aud");
    }

    @Test
    void rejectsATokenWhoseUserIdIsNotAUuid() {
        String token = TestTokens.sign(TestTokens.claimsFor(userId)
                .subject("admin")
                .build());

        assertThatThrownBy(() -> decoder.decode(token))
                .isInstanceOf(BadJwtException.class)
                .hasMessageContaining("sub");
    }

    @Test
    void rejectsATokenSignedWithAnotherKey() {
        String token = TestTokens.sign(TestTokens.newKey(), TestTokens.claimsFor(userId).build());

        assertThatThrownBy(() -> decoder.decode(token))
                .isInstanceOf(BadJwtException.class)
                .hasMessageContaining("signature");
    }

    @Test
    void rejectsAnUnsignedToken() {
        // A classic attack: "alg": "none" says that the token has no signature to check.
        String header = base64Url("""
                {"alg": "none", "typ": "JWT"}""");
        String claims = base64Url("""
                {"iss": "%s", "aud": "authenticated", "sub": "%s", "exp": %d}""".formatted(
                TestTokens.ISSUER, userId, Instant.now().plus(Duration.ofHours(1)).getEpochSecond()));
        String token = header + "." + claims + ".";

        assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(BadJwtException.class);
    }

    @Test
    void rejectsSomethingThatIsNotAToken() {
        assertThatThrownBy(() -> decoder.decode("not-a-token")).isInstanceOf(BadJwtException.class);
    }

    private static String base64Url(String json) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(json.getBytes(StandardCharsets.UTF_8));
    }

}
