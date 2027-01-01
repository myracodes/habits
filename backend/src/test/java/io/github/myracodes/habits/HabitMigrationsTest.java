package io.github.myracodes.habits;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.myracodes.habits.habit.domain.Frequency;
import io.github.myracodes.habits.habit.domain.MonthRange;
import java.time.DayOfWeek;
import java.time.Month;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

/**
 * Habits stored before their days of the week, or their months, existed must stay readable: a frequency
 * without them is refused by the domain. The migrations run in a schema of their own, stopped just before
 * the one tested, so that a habit can be stored as it was then.
 */
@IntegrationTest
class HabitMigrationsTest {

    private static final String SCHEMA = "habit_migrations_test";

    @Autowired
    private DataSource dataSource;

    @Autowired
    private JdbcClient jdbc;

    @AfterEach
    void dropSchema() {
        jdbc.sql("DROP SCHEMA IF EXISTS " + SCHEMA + " CASCADE").update();
    }

    @Test
    void habitsStoredBeforeTheDaysAreDueEveryDay() {
        UUID habitId = UUID.randomUUID();
        migrateUpTo("2");
        jdbc.sql("INSERT INTO " + SCHEMA + ".habit (id, owner_id, name, frequency_times, frequency_cadence)"
                        + " VALUES (:id, :ownerId, 'Piano', 1, 'DAILY')")
                .param("id", habitId)
                .param("ownerId", UUID.randomUUID())
                .update();

        migrateUpTo("3");

        List<DayOfWeek> days = jdbc.sql("SELECT frequency_days FROM " + SCHEMA + ".habit WHERE id = :id")
                .param("id", habitId)
                .query((row, rowNumber) -> Arrays.stream((String[]) row.getArray(1).getArray())
                        .map(DayOfWeek::valueOf)
                        .toList())
                .single();
        assertThat(days).containsExactlyElementsOf(Frequency.EVERY_DAY);
    }

    @Test
    void habitsStoredBeforeTheMonthsAreForTheWholeYear() {
        UUID habitId = UUID.randomUUID();
        migrateUpTo("8");
        jdbc.sql("INSERT INTO " + SCHEMA + ".habit"
                        + " (id, owner_id, name, frequency_times, frequency_cadence, frequency_days)"
                        + " VALUES (:id, :ownerId, 'Dentist', 1, 'YEARLY', :days)")
                .param("id", habitId)
                .param("ownerId", UUID.randomUUID())
                .param("days", Frequency.EVERY_DAY.stream().map(DayOfWeek::name).toArray(String[]::new))
                .update();

        migrateUpTo("9");

        MonthRange months = jdbc.sql("SELECT frequency_first_month, frequency_last_month FROM " + SCHEMA
                        + ".habit WHERE id = :id")
                .param("id", habitId)
                .query((row, rowNumber) -> new MonthRange(Month.of(row.getInt(1)), Month.of(row.getInt(2))))
                .single();
        assertThat(months).isEqualTo(MonthRange.WHOLE_YEAR);
    }

    private void migrateUpTo(String version) {
        Flyway.configure()
                .dataSource(dataSource)
                .schemas(SCHEMA)
                .target(version)
                .load()
                .migrate();
    }

}
