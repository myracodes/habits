package io.github.myracodes.habits.security;

import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.jwk.Curve;
import com.nimbusds.jose.jwk.ECKey;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.KeyUse;
import com.nimbusds.jose.jwk.gen.ECKeyGenerator;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.test.web.client.ExpectedCount;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;

/**
 * Plays the part of Supabase in the tests: signs tokens with a key of its own, and publishes the
 * matching public key, like Supabase does at {@code <project>/auth/v1/.well-known/jwks.json}.
 * The tokens look like real ones: same algorithm (ES256), same claims.
 */
public final class TestTokens {

    public static final String SUPABASE_URL = "https://test-project.supabase.co";
    static final String ISSUER = SUPABASE_URL + "/auth/v1";

    private static final ECKey SUPABASE_KEY = newKey();

    private TestTokens() {
    }

    /** A valid token of this signed-in user, for one hour. */
    public static String forUser(UUID userId) {
        return sign(claimsFor(userId).build());
    }

    /** The claims of a valid token, to change one of them in a test. */
    static JwtClaimsSet.Builder claimsFor(UUID userId) {
        Instant now = Instant.now();
        return JwtClaimsSet.builder()
                .issuer(ISSUER)
                .audience(List.of(SupabaseTokens.AUDIENCE))
                .subject(userId.toString())
                .issuedAt(now)
                .expiresAt(now.plus(Duration.ofHours(1)))
                .claim("role", "authenticated");
    }

    static String sign(JwtClaimsSet claims) {
        return sign(SUPABASE_KEY, claims);
    }

    /** Signs with any key: a token signed with another key than Supabase's must be rejected. */
    static String sign(ECKey key, JwtClaimsSet claims) {
        NimbusJwtEncoder encoder = new NimbusJwtEncoder(new ImmutableJWKSet<>(new JWKSet(key)));
        JwsHeader header = JwsHeader.with(SignatureAlgorithm.ES256).keyId(key.getKeyID()).type("JWT").build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    /** A new elliptic curve key pair, with the same id as Supabase's: only the signature tells them apart. */
    static ECKey newKey() {
        try {
            return new ECKeyGenerator(Curve.P_256)
                    .keyID("supabase-test-key")
                    .keyUse(KeyUse.SIGNATURE)
                    .algorithm(JWSAlgorithm.ES256)
                    .generate();
        } catch (JOSEException keyGenerationFailed) {
            throw new IllegalStateException(keyGenerationFailed);
        }
    }

    /**
     * The application's decoder ({@link SupabaseTokens#decoder}), with a fake network:
     * the request for the public keys gets the public key of this class.
     */
    static JwtDecoder decoder() {
        RestTemplate rest = new RestTemplate();
        MockRestServiceServer supabase = MockRestServiceServer.bindTo(rest).build();
        // JWKSet.toString() only writes the public part of the keys, as Supabase does.
        supabase.expect(ExpectedCount.manyTimes(), requestTo(ISSUER + "/.well-known/jwks.json"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess(new JWKSet(SUPABASE_KEY).toString(), MediaType.APPLICATION_JSON));
        return SupabaseTokens.decoder(SUPABASE_URL, rest);
    }

}
