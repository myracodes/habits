package io.github.myracodes.habits.account.adapter.in.web;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.IntegrationTest;
import io.github.myracodes.habits.account.TestAccountConfiguration;
import io.github.myracodes.habits.account.adapter.out.memory.InMemorySignInAccounts;
import io.github.myracodes.habits.security.SignedInUser;
import io.github.myracodes.habits.user.domain.UserId;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@IntegrationTest
class AccountControllerTest {

    private static final String DAY = "/api/days/2026-12-12";

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private InMemorySignInAccounts accounts;

    private final SignedInUser user = SignedInUser.random();
    private final SignedInUser otherUser = SignedInUser.random();

    @Test
    void deletesTheAccountAndAllItsDataButNotTheOtherUsers() {
        storeHabitWithCheckIn(user);
        storeHabitWithCheckIn(otherUser);

        assertThat(mvc.delete().uri("/api/account").with(user)).hasStatus(HttpStatus.NO_CONTENT);

        assertThat(mvc.get().uri(DAY).with(user)).bodyJson().isLenientlyEqualTo("""
                {
                  "habits": [], "categories": [], "pauses": [], "experience": {"points": 0},
                  "preferences": {"badgesShown": true}
                }
                """);
        assertThat(mvc.get().uri(DAY).with(otherUser)).bodyJson().extractingPath("$.habits").asArray().hasSize(1);
        assertThat(accounts.exists(new UserId(user.id()))).isFalse();
        assertThat(accounts.exists(new UserId(otherUser.id()))).isTrue();
    }

    @Test
    void deletingTwiceAnswersNoContentBothTimes() {
        mvc.delete().uri("/api/account").with(user).exchange();

        assertThat(mvc.delete().uri("/api/account").with(user)).hasStatus(HttpStatus.NO_CONTENT);
    }

    @Test
    void refusesToDeleteTheDemoAccount() {
        SignedInUser demo = new SignedInUser(UUID.fromString(TestAccountConfiguration.DEMO_USER_ID));
        storeHabitWithCheckIn(demo);

        assertThat(mvc.delete().uri("/api/account").with(demo))
                .hasStatus(HttpStatus.CONFLICT)
                .bodyJson()
                .extractingPath("$.detail")
                .isEqualTo("The demo account cannot be deleted");
        assertThat(mvc.get().uri(DAY).with(demo)).bodyJson().extractingPath("$.habits").asArray().isNotEmpty();
    }

    @Test
    void answersServiceUnavailableWhenSupabaseCannotDeleteTheAccount() {
        accounts.makeUnavailableFor(new UserId(user.id()));

        assertThat(mvc.delete().uri("/api/account").with(user)).hasStatus(HttpStatus.SERVICE_UNAVAILABLE);
    }

    @Test
    void requiresASignedInUser() {
        assertThat(mvc.delete().uri("/api/account")).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    private void storeHabitWithCheckIn(SignedInUser owner) {
        UUID categoryId = UUID.randomUUID();
        UUID habitId = UUID.randomUUID();
        mvc.put().uri("/api/categories/{id}", categoryId).with(owner)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name": "Health", "colour": "MINT", "position": 0}
                        """)
                .exchange();
        mvc.put().uri("/api/habits/{id}", habitId).with(owner)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name": "Drink water", "frequency": {"times": 1, "cadence": "DAILY"}, "categoryId": "%s"}
                        """.formatted(categoryId))
                .exchange();
        mvc.put().uri("/api/check-ins/{id}", UUID.randomUUID()).with(owner)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"habitId": "%s", "date": "2026-12-12"}
                        """.formatted(habitId))
                .exchange();
        mvc.put().uri("/api/pauses/{id}", UUID.randomUUID()).with(owner)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"reason": "HOLIDAY", "start": "2026-12-12", "end": "2026-12-12"}
                        """)
                .exchange();
        mvc.put().uri("/api/preferences").with(owner)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"badgesShown": false}
                        """)
                .exchange();
    }

}
