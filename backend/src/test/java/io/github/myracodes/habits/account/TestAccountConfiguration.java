package io.github.myracodes.habits.account;

import io.github.myracodes.habits.account.adapter.out.memory.InMemorySignInAccounts;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

/** Lets the integration tests delete accounts without Supabase. */
@TestConfiguration(proxyBeanMethods = false)
public class TestAccountConfiguration {

    /** The id of the demo account in the integration tests, which cannot be deleted. */
    public static final String DEMO_USER_ID = "00000000-0000-4000-8000-00000000de30";

    /** {@code @Primary}: used instead of the application's, which would call Supabase. */
    @Bean
    @Primary
    InMemorySignInAccounts testSignInAccounts() {
        return new InMemorySignInAccounts();
    }

}
