package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.Experience;

/** The user's experience points and level, with the points where the level started and where the next one starts. */
public record ExperienceResponse(int points, int level, int levelStart, int nextLevelStart) {

    static ExperienceResponse from(Experience experience) {
        return new ExperienceResponse(
                experience.points(), experience.level(), experience.levelStart(), experience.nextLevelStart());
    }

}
