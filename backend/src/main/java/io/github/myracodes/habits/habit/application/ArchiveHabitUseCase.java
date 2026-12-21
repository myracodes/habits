package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.application.port.HabitRepository;
import io.github.myracodes.habits.habit.domain.Habit;
import io.github.myracodes.habits.habit.domain.HabitId;
import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;

/**
 * Archives a habit of the user: it is no longer followed after that day, the phone's day when the user
 * archived it, and keeps its history, points and badges.
 * Idempotent: archiving it again keeps the day it was first archived.
 */
public class ArchiveHabitUseCase {

    private final HabitRepository habits;

    public ArchiveHabitUseCase(HabitRepository habits) {
        this.habits = habits;
    }

    public Habit archive(UserId user, HabitId id, LocalDate day) {
        Habit habit = habits.findById(id)
                .filter(found -> found.isOwnedBy(user))
                .orElseThrow(() -> new HabitNotFoundException(id));
        habit.archive(day);
        habits.save(habit);
        return habit;
    }

}
