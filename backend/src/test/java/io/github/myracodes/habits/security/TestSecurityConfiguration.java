package io.github.myracodes.habits.security;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.security.oauth2.jwt.JwtDecoder;

/**
 * Lets the integration tests sign in without Supabase: the API checks tokens with the same rules,
 * but against the public key of {@link TestTokens}.
 */
@TestConfiguration(proxyBeanMethods = false)
public class TestSecurityConfiguration {

    /** {@code @Primary}: used instead of the application's decoder, which would download Supabase's keys. */
    @Bean
    @Primary
    JwtDecoder testJwtDecoder() {
        return TestTokens.decoder();
    }

}
