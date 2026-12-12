package io.github.myracodes.habits.security;

import io.github.myracodes.habits.user.domain.UserId;
import java.util.List;
import java.util.UUID;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtAudienceValidator;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.web.authentication.preauth.PreAuthenticatedAuthenticationToken;
import org.springframework.web.client.RestOperations;

/**
 * Reads the tokens that Supabase Auth gives to the app after sign-in.
 *
 * <p>A token is a JWT: a JSON text (who the user is, until when the token is valid...) signed by
 * Supabase. Supabase keeps the private key; it publishes the public keys at a fixed address, the
 * "JWKS". With them, the API checks that a token really comes from Supabase and was not changed,
 * without calling Supabase for each request and without any secret to keep.
 */
final class SupabaseTokens {

    /** The audience of the tokens of signed-in users, in Supabase. */
    static final String AUDIENCE = "authenticated";

    private SupabaseTokens() {
    }

    /**
     * Checks the tokens of the Supabase project at this address, e.g. https://abcd.supabase.co.
     * The public keys are downloaded once with {@code rest}, then kept in memory.
     */
    static JwtDecoder decoder(String supabaseUrl, RestOperations rest) {
        String issuer = supabaseUrl + "/auth/v1";
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(issuer + "/.well-known/jwks.json")
                // Supabase signs with an elliptic curve key by default, or with RSA.
                .jwsAlgorithms(algorithms -> algorithms.addAll(List.of(SignatureAlgorithm.ES256, SignatureAlgorithm.RS256)))
                .restOperations(rest)
                .build();
        decoder.setJwtValidator(validator(issuer));
        return decoder;
    }

    /**
     * What a valid token must say, on top of its signature: not expired (checked by default),
     * issued by this Supabase project, for a signed-in user, about a user whose id is a UUID.
     */
    static OAuth2TokenValidator<Jwt> validator(String issuer) {
        return JwtValidators.createDefaultWithValidators(
                new JwtIssuerValidator(issuer),
                new JwtAudienceValidator(AUDIENCE),
                new JwtClaimValidator<String>("sub", SupabaseTokens::isUuid));
    }

    /**
     * Who sends the request: the user id becomes the "principal", which controllers receive
     * with {@code @AuthenticationPrincipal UserId user}. "Pre-authenticated": the user signed in
     * with Supabase, the API only checks the token.
     */
    static AbstractAuthenticationToken toAuthentication(Jwt token) {
        UserId user = new UserId(UUID.fromString(token.getSubject()));
        return new PreAuthenticatedAuthenticationToken(user, token, List.of());
    }

    private static boolean isUuid(String value) {
        try {
            UUID.fromString(value);
            return true;
        } catch (IllegalArgumentException notAUuid) {
            return false;
        }
    }

}
