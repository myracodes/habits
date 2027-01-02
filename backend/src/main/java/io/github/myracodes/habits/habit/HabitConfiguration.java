package io.github.myracodes.habits.habit;

import io.github.myracodes.habits.habit.adapter.out.persistence.PostgresCategoryRepository;
import io.github.myracodes.habits.habit.adapter.out.persistence.PostgresCheckInRepository;
import io.github.myracodes.habits.habit.adapter.out.persistence.PostgresHabitRepository;
import io.github.myracodes.habits.habit.adapter.out.persistence.PostgresPauseRepository;
import io.github.myracodes.habits.habit.adapter.out.persistence.PostgresPreferencesRepository;
import io.github.myracodes.habits.habit.application.ArchiveHabitUseCase;
import io.github.myracodes.habits.habit.application.CheckInHabitUseCase;
import io.github.myracodes.habits.habit.application.DeleteCategoryUseCase;
import io.github.myracodes.habits.habit.application.DeleteHabitUseCase;
import io.github.myracodes.habits.habit.application.DeletePauseUseCase;
import io.github.myracodes.habits.habit.application.GetDayOverviewUseCase;
import io.github.myracodes.habits.habit.application.GetHabitUseCase;
import io.github.myracodes.habits.habit.application.GetHistoryUseCase;
import io.github.myracodes.habits.habit.application.RestoreHabitUseCase;
import io.github.myracodes.habits.habit.application.SaveCategoryUseCase;
import io.github.myracodes.habits.habit.application.SaveHabitUseCase;
import io.github.myracodes.habits.habit.application.SavePauseUseCase;
import io.github.myracodes.habits.habit.application.SavePreferencesUseCase;
import io.github.myracodes.habits.habit.application.UndoCheckInUseCase;
import io.github.myracodes.habits.habit.application.port.CategoryRepository;
import io.github.myracodes.habits.habit.application.port.CheckInRepository;
import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.application.port.PauseRepository;
import io.github.myracodes.habits.habit.application.port.PreferencesRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;

/**
 * Wires the habit feature: tells Spring which adapter implements each port,
 * and how to build each use case. The use cases themselves stay free of Spring.
 */
@Configuration
public class HabitConfiguration {

    @Bean
    public HabitRepository habitRepository(JdbcClient jdbc) {
        return new PostgresHabitRepository(jdbc);
    }

    @Bean
    public CheckInRepository checkInRepository(JdbcClient jdbc) {
        return new PostgresCheckInRepository(jdbc);
    }

    @Bean
    public CategoryRepository categoryRepository(JdbcClient jdbc) {
        return new PostgresCategoryRepository(jdbc);
    }

    @Bean
    public PauseRepository pauseRepository(JdbcClient jdbc) {
        return new PostgresPauseRepository(jdbc);
    }

    @Bean
    public PreferencesRepository preferencesRepository(JdbcClient jdbc) {
        return new PostgresPreferencesRepository(jdbc);
    }

    @Bean
    public GetHabitUseCase getHabitUseCase(HabitRepository habits) {
        return new GetHabitUseCase(habits);
    }

    @Bean
    public SaveHabitUseCase saveHabitUseCase(HabitRepository habits, CategoryRepository categories) {
        return new SaveHabitUseCase(habits, categories);
    }

    @Bean
    public DeleteHabitUseCase deleteHabitUseCase(HabitRepository habits, CheckInRepository checkIns) {
        return new DeleteHabitUseCase(habits, checkIns);
    }

    @Bean
    public ArchiveHabitUseCase archiveHabitUseCase(HabitRepository habits) {
        return new ArchiveHabitUseCase(habits);
    }

    @Bean
    public RestoreHabitUseCase restoreHabitUseCase(HabitRepository habits) {
        return new RestoreHabitUseCase(habits);
    }

    @Bean
    public CheckInHabitUseCase checkInHabitUseCase(HabitRepository habits, CheckInRepository checkIns) {
        return new CheckInHabitUseCase(habits, checkIns);
    }

    @Bean
    public UndoCheckInUseCase undoCheckInUseCase(HabitRepository habits, CheckInRepository checkIns) {
        return new UndoCheckInUseCase(habits, checkIns);
    }

    @Bean
    public GetDayOverviewUseCase getDayOverviewUseCase(
            HabitRepository habits,
            CheckInRepository checkIns,
            CategoryRepository categories,
            PauseRepository pauses,
            PreferencesRepository preferences) {
        return new GetDayOverviewUseCase(habits, checkIns, categories, pauses, preferences);
    }

    @Bean
    public SaveCategoryUseCase saveCategoryUseCase(CategoryRepository categories) {
        return new SaveCategoryUseCase(categories);
    }

    @Bean
    public DeleteCategoryUseCase deleteCategoryUseCase(CategoryRepository categories, HabitRepository habits) {
        return new DeleteCategoryUseCase(categories, habits);
    }

    @Bean
    public SavePauseUseCase savePauseUseCase(PauseRepository pauses) {
        return new SavePauseUseCase(pauses);
    }

    @Bean
    public DeletePauseUseCase deletePauseUseCase(PauseRepository pauses) {
        return new DeletePauseUseCase(pauses);
    }

    @Bean
    public SavePreferencesUseCase savePreferencesUseCase(PreferencesRepository preferences) {
        return new SavePreferencesUseCase(preferences);
    }

    @Bean
    public GetHistoryUseCase getHistoryUseCase(HabitRepository habits, CheckInRepository checkIns) {
        return new GetHistoryUseCase(habits, checkIns);
    }

}
