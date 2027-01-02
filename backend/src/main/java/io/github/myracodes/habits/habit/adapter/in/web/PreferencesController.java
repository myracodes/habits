package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.application.SavePreferencesUseCase;
import io.github.myracodes.habits.habit.domain.Preferences;
import io.github.myracodes.habits.user.domain.UserId;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * How the signed-in user likes the app to look. No id in the address: each user has a single set of
 * them. The app reads them with the day overview ({@code GET /api/days/{date}}), like the pauses.
 */
@RestController
@RequestMapping("/api/preferences")
public class PreferencesController {

    private final SavePreferencesUseCase savePreferences;

    public PreferencesController(SavePreferencesUseCase savePreferences) {
        this.savePreferences = savePreferences;
    }

    @PutMapping
    public PreferencesDto save(@AuthenticationPrincipal UserId user, @Valid @RequestBody PreferencesDto request) {
        Preferences preferences = request.toDomain();
        savePreferences.save(user, preferences);
        return PreferencesDto.from(preferences);
    }

}
