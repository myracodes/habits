package io.github.myracodes.habits.habit.domain;

/**
 * How a user likes the app to look. The app reads them, nothing computed here does.
 *
 * @param badgesShown whether the app leads to the level and the badges. Hidden, they are still earned.
 */
public record Preferences(boolean badgesShown) {

    /** Those of a user who has not chosen anything yet. */
    public static final Preferences DEFAULT = new Preferences(true);

}
