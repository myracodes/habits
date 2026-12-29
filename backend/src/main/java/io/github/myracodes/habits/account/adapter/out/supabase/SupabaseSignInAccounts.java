package io.github.myracodes.habits.account.adapter.out.supabase;

import io.github.myracodes.habits.account.application.port.SignInAccounts;
import io.github.myracodes.habits.account.application.port.SignInAccountsUnavailableException;
import io.github.myracodes.habits.user.domain.UserId;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * The accounts of Supabase Auth, changed through its admin API. Only the project's secret key may
 * call it: it is given by the SUPABASE_SECRET_KEY environment variable, never written in the code.
 */
public class SupabaseSignInAccounts implements SignInAccounts {

    private final RestClient supabase;
    private final String secretKey;

    /** @param supabase a client whose base address is the Supabase project's */
    public SupabaseSignInAccounts(RestClient supabase, String secretKey) {
        this.supabase = supabase;
        this.secretKey = secretKey;
    }

    @Override
    public void delete(UserId user) {
        if (secretKey.isBlank()) {
            throw new SignInAccountsUnavailableException("No Supabase secret key: SUPABASE_SECRET_KEY is not set");
        }
        try {
            // A secret key is not a token: it goes in the apikey header, never in Authorization.
            supabase.delete()
                    .uri("/auth/v1/admin/users/{id}", user.value())
                    .header("apikey", secretKey)
                    .retrieve()
                    .toBodilessEntity();
        } catch (HttpClientErrorException.NotFound alreadyDeleted) {
            // Nothing left to delete: the request was sent before, or the account never existed.
        } catch (RestClientException exception) {
            throw new SignInAccountsUnavailableException("Supabase did not delete the account", exception);
        }
    }

}
