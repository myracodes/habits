package io.github.myracodes.habits;

import io.github.myracodes.habits.account.TestAccountConfiguration;
import io.github.myracodes.habits.security.TestSecurityConfiguration;
import io.github.myracodes.habits.security.TestTokens;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;

/**
 * Marks a test that starts the whole application, with a real PostgreSQL database in Docker.
 * Tokens are checked as in production, against a fake Supabase ({@link TestTokens}); accounts are
 * deleted from a fake too ({@link TestAccountConfiguration}).
 *
 * <p>Every integration test uses this same set of annotations, so Spring builds a single context
 * for all of them: the application and the database container start only once.
 * They also share the data: use random ids, and look for your own data by id.
 */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@SpringBootTest(properties = {
        "supabase.url=" + TestTokens.SUPABASE_URL,
        "habits.demo-user-id=" + TestAccountConfiguration.DEMO_USER_ID})
@AutoConfigureMockMvc
@Import({TestcontainersConfiguration.class, TestSecurityConfiguration.class, TestAccountConfiguration.class})
public @interface IntegrationTest {
}
