package io.github.myracodes.habits.habit.domain;

import io.github.myracodes.habits.user.domain.UserId;
import java.util.Comparator;
import java.util.Objects;

/**
 * Days when the user may miss their habits without losing a streak: a holiday, or days of sickness.
 * It is about all their habits. What is done during a pause counts as usual; what is missed is
 * skipped, see {@link Habit#streak}. Only a yearly habit has no use for them, see
 * {@link Cadence#isProtectedByPauses}.
 *
 * <p>Pauses may be to come, or in the past: a pause declared afterwards repairs the streaks. They may
 * overlap, e.g. a sick day during a holiday: a day in two pauses is a day in a pause.
 *
 * <p>Like a habit, a pause is an entity: it keeps its identity when its days or its reason change, so
 * two pauses are equal when they have the same id. It always belongs to the same user.
 */
public class Pause {

    /** A year, leap or not: a longer pause is more likely a mistake in a date. */
    public static final int MAX_DAYS = 366;

    /** The order in which pauses are listed: the oldest first. */
    public static final Comparator<Pause> BY_START = Comparator.comparing(pause -> pause.getRange().start());

    private final PauseId id;
    private final UserId ownerId;
    private PauseReason reason;
    private DateRange range;

    public Pause(PauseId id, UserId ownerId, PauseReason reason, DateRange range) {
        this.id = Objects.requireNonNull(id, "id must not be null");
        this.ownerId = Objects.requireNonNull(ownerId, "ownerId must not be null");
        this.reason = Objects.requireNonNull(reason, "reason must not be null");
        this.range = validRange(range);
    }

    /** Creates a new pause with a freshly generated id. */
    public static Pause create(UserId ownerId, PauseReason reason, DateRange range) {
        return new Pause(PauseId.newId(), ownerId, reason, range);
    }

    public PauseId getId() {
        return id;
    }

    public UserId getOwnerId() {
        return ownerId;
    }

    public boolean isOwnedBy(UserId user) {
        return ownerId.equals(user);
    }

    public PauseReason getReason() {
        return reason;
    }

    /** From the first day of the pause to its last one, both included. */
    public DateRange getRange() {
        return range;
    }

    public void changeReason(PauseReason newReason) {
        this.reason = Objects.requireNonNull(newReason, "newReason must not be null");
    }

    /** Changes the days of the pause, e.g. when the user comes home earlier. */
    public void moveTo(DateRange newRange) {
        this.range = validRange(newRange);
    }

    private static DateRange validRange(DateRange range) {
        Objects.requireNonNull(range, "range must not be null");
        if (range.length() > MAX_DAYS) {
            throw new IllegalArgumentException(
                    "a pause must be at most " + MAX_DAYS + " days, got " + range.length());
        }
        return range;
    }

    @Override
    public boolean equals(Object other) {
        return other instanceof Pause pause && id.equals(pause.id);
    }

    @Override
    public int hashCode() {
        return id.hashCode();
    }

    @Override
    public String toString() {
        return "Pause[id=" + id.value() + ", ownerId=" + ownerId.value() + ", reason=" + reason
                + ", range=" + range + "]";
    }

}
