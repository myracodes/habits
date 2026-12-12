package io.github.myracodes.habits.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.client.RestTemplate;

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
                .authorizeHttpRequests(requests -> requests.anyRequest().authenticated())
                .oauth2ResourceServer(server -> server.jwt(jwt -> jwt.jwtAuthenticationConverter(SupabaseTokens::toAuthentication)))
                // Each request carries its token: no session, no cookie.
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // CSRF attacks use the cookies that a browser adds by itself. Without cookies, they cannot work.
                .csrf(csrf -> csrf.disable())
                .build();
    }

    /** The project's address is public: the app sends it to every browser. */
    @Bean
    public JwtDecoder jwtDecoder(@Value("${supabase.url}") String supabaseUrl) {
        return SupabaseTokens.decoder(supabaseUrl, new RestTemplate());
    }

}
