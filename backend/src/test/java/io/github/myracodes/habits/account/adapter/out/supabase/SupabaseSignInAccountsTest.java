package io.github.myracodes.habits.account.adapter.out.supabase;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.headerDoesNotExist;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withResourceNotFound;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import io.github.myracodes.habits.account.application.port.SignInAccountsUnavailableException;
import io.github.myracodes.habits.user.domain.UserId;
import java.io.IOException;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.client.ResponseActions;
import org.springframework.web.client.RestClient;

/**
 * Checks the requests sent to Supabase's admin API, against a fake server: the real one would delete
 * real accounts.
 */
class SupabaseSignInAccountsTest {

    private static final String SUPABASE_URL = "https://project.supabase.test";
    private static final String SECRET_KEY = "sb_secret_for_tests";

    private final UserId user = new UserId(UUID.randomUUID());
    private final RestClient.Builder client = RestClient.builder().baseUrl(SUPABASE_URL);
    private final MockRestServiceServer supabase = MockRestServiceServer.bindTo(client).build();
    private final SupabaseSignInAccounts accounts = new SupabaseSignInAccounts(client.build(), SECRET_KEY);

    @Test
    void deletesTheAccountWithTheSecretKeyInTheApikeyHeader() {
        expectDeletion().andRespond(withSuccess());

        accounts.delete(user);

        supabase.verify();
    }

    @Test
    void anAccountAlreadyDeletedIsNotAnError() {
        expectDeletion().andRespond(withResourceNotFound());

        assertThatCode(() -> accounts.delete(user)).doesNotThrowAnyException();
    }

    @Test
    void anErrorOfSupabaseMeansTryAgainLater() {
        expectDeletion().andRespond(withServerError());

        assertThatThrownBy(() -> accounts.delete(user)).isInstanceOf(SignInAccountsUnavailableException.class);
    }

    @Test
    void noAnswerMeansTryAgainLater() {
        expectDeletion().andRespond(withException(new IOException("timed out")));

        assertThatThrownBy(() -> accounts.delete(user)).isInstanceOf(SignInAccountsUnavailableException.class);
    }

    @Test
    void withoutASecretKeyNothingIsSent() {
        SupabaseSignInAccounts withoutKey = new SupabaseSignInAccounts(client.build(), "");

        assertThatThrownBy(() -> withoutKey.delete(user)).isInstanceOf(SignInAccountsUnavailableException.class);
        supabase.verify();
    }

    private ResponseActions expectDeletion() {
        return supabase.expect(requestTo(SUPABASE_URL + "/auth/v1/admin/users/" + user.value()))
                .andExpect(method(HttpMethod.DELETE))
                .andExpect(header("apikey", SECRET_KEY))
                .andExpect(headerDoesNotExist(HttpHeaders.AUTHORIZATION));
    }

}
