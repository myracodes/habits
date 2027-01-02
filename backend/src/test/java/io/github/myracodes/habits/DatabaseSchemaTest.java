package io.github.myracodes.habits;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

/**
 * The tables live in their own schema: Supabase's Data API publishes the "public" schema to every
 * browser, and the app goes through the Java API only.
 */
@IntegrationTest
class DatabaseSchemaTest {

    @Autowired
    private JdbcClient jdbc;

    @Test
    void keepsEveryTableOutOfThePublicSchema() {
        var tables = jdbc.sql("""
                        SELECT table_schema || '.' || table_name FROM information_schema.tables
                        WHERE table_schema IN ('public', 'habits')
                        ORDER BY 1
                        """)
                .query(String.class)
                .list();

        assertThat(tables).containsExactly(
                "habits.category",
                "habits.check_in",
                "habits.flyway_schema_history",
                "habits.habit",
                "habits.pause",
                "habits.preferences");
    }

}
