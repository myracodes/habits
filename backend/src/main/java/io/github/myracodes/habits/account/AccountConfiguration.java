package io.github.myracodes.habits.account;

import io.github.myracodes.habits.account.adapter.out.supabase.SupabaseSignInAccounts;
import io.github.myracodes.habits.account.application.DeleteAccountUseCase;
import io.github.myracodes.habits.account.application.port.SignInAccounts;
import io.github.myracodes.habits.habit.application.port.CategoryRepository;
import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.application.port.PauseRepository;
import io.github.myracodes.habits.habit.application.port.PreferencesRepository;
import io.github.myracodes.habits.user.domain.UserId;
import java.time.Duration;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

/** Wires the account feature, like {@code HabitConfiguration} for habits. */
@Configuration
public class AccountConfiguration {

    @Bean
    public SignInAccounts signInAccounts(
            @Value("${supabase.url}") String supabaseUrl, @Value("${supabase.secret-key}") String secretKey) {
        // Without a limit, a Supabase that does not answer would keep the request waiting.
        SimpleClientHttpRequestFactory requests = new SimpleClientHttpRequestFactory();
        requests.setConnectTimeout(Duration.ofSeconds(5));
        requests.setReadTimeout(Duration.ofSeconds(10));
        RestClient supabase = RestClient.builder().baseUrl(supabaseUrl).requestFactory(requests).build();
        return new SupabaseSignInAccounts(supabase, secretKey);
    }

    @Bean
    public DeleteAccountUseCase deleteAccountUseCase(
            HabitRepository habits,
            CheckInRepository checkIns,
            CategoryRepository categories,
            PauseRepository pauses,
            PreferencesRepository preferences,
            SignInAccounts accounts,
            @Value("${habits.demo-user-id}") String demoUserId) {
        Optional<UserId> demoAccount = demoUserId.isBlank()
                ? Optional.empty()
                : Optional.of(new UserId(UUID.fromString(demoUserId.strip())));
        return new DeleteAccountUseCase(
                habits, checkIns, categories, pauses, preferences, accounts, demoAccount);
    }

}
