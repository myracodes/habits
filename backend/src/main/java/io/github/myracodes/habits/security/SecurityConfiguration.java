package io.github.myracodes.habits.security;

import java.time.Duration;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * Who may call the API: only signed-in users, with a Supabase token in each request
 * ({@code Authorization: Bearer <token>}). Without a valid token, the answer is 401.
 *
 * <p>Users sign in with Supabase, from the app; the API never sees their password.
 */
@Configuration
public class SecurityConfiguration {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) {
        return http
                // First, so that the browser may read every answer, a 401 included.
                .cors(Customizer.withDefaults())
                .authorizeHttpRequests(requests -> requests.anyRequest().authenticated())
                .oauth2ResourceServer(server -> server.jwt(jwt -> jwt.jwtAuthenticationConverter(SupabaseTokens::toAuthentication)))
                // Each request carries its token: no session, no cookie.
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // CSRF attacks use the cookies that a browser adds by itself. Without cookies, they cannot work.
                .csrf(csrf -> csrf.disable())
                .build();
    }

    /**
     * Which sites may call the API from a browser (CORS). The app is on another site than the API:
     * without this, the browser would not send its calls, or would hide the answers from it.
     * Before a call with a token, the browser asks the API first (a "preflight" OPTIONS request).
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${habits.cors.allowed-origins}") List<String> allowedOrigins) {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(allowedOrigins);
        cors.setAllowedMethods(List.of(HttpMethod.GET.name(), HttpMethod.PUT.name(), HttpMethod.DELETE.name()));
        cors.setAllowedHeaders(List.of(HttpHeaders.AUTHORIZATION, HttpHeaders.CONTENT_TYPE));
        // The browser may keep the answer to its question for an hour, instead of asking before each call.
        cors.setMaxAge(Duration.ofHours(1));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cors);
        return source;
    }

    /** The project's address is public: the app sends it to every browser. */
    @Bean
    public JwtDecoder jwtDecoder(@Value("${supabase.url}") String supabaseUrl) {
        return SupabaseTokens.decoder(supabaseUrl, new RestTemplate());
    }

}
