package io.github.myracodes.habits.habit.domain;

import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Objects;

/**
 * Something a user wants to do regularly, e.g. "Piano" once a day.
 *
 * <p>A habit is an entity: it keeps its identity when its name or frequency changes,
 * so two habits are equal when they have the same id. It always belongs to the same user.
 */
public class Habit {

    public static final int MAX_NAME_LENGTH = 100;

    private final HabitId id;
    private final UserId ownerId;
    private String name;
    private Frequency frequency;

    public Habit(HabitId id, UserId ownerId, String name, Frequency frequency) {
        this.id = Objects.requireNonNull(id, "id must not be null");
        this.ownerId = Objects.requireNonNull(ownerId, "ownerId must not be null");
        this.name = validName(name);
        this.frequency = Objects.requireNonNull(frequency, "frequency must not be null");
    }

    /** Creates a new habit with a freshly generated id. */
    public static Habit create(UserId ownerId, String name, Frequency frequency) {
        return new Habit(HabitId.newId(), ownerId, name, frequency);
    }

    public HabitId getId() {
        return id;
    }

    public UserId getOwnerId() {
        return ownerId;
    }

    public boolean isOwnedBy(UserId user) {
        return ownerId.equals(user);
    }

    public String getName() {
        return name;
    }

    public Frequency getFrequency() {
        return frequency;
    }

    public void rename(String newName) {
        this.name = validName(newName);
    }

    public void changeFrequency(Frequency newFrequency) {
        this.frequency = Objects.requireNonNull(newFrequency, "newFrequency must not be null");
    }

    /**
     * Progress over the period (day, week or month) that contains the given day.
     * Check-ins of other habits, or outside that period, are ignored.
     */
    public Progress progressOn(LocalDate day, Collection<CheckIn> checkIns) {
        DateRange period = frequency.cadence().periodContaining(day);
        List<CheckIn> checkInsInPeriod = checkIns.stream()
                .filter(checkIn -> checkIn.habitId().equals(id))
                .filter(checkIn -> period.contains(checkIn.date()))
                .toList();
        return new Progress(period, checkInsInPeriod, frequency.times());
    }

    private static String validName(String name) {
        Objects.requireNonNull(name, "name must not be null");
        String trimmed = name.strip();
        if (trimmed.isEmpty()) {
            throw new IllegalArgumentException("name must not be blank");
        }
        if (trimmed.length() > MAX_NAME_LENGTH) {
            throw new IllegalArgumentException("name must be at most " + MAX_NAME_LENGTH + " characters");
        }
        return trimmed;
    }

    @Override
    public boolean equals(Object other) {
        return other instanceof Habit habit && id.equals(habit.id);
    }

    @Override
    public int hashCode() {
        return id.hashCode();
    }

    @Override
    public String toString() {
        return "Habit[id=" + id.value() + ", ownerId=" + ownerId.value() + ", name=" + name
                + ", frequency=" + frequency + "]";
    }

}
