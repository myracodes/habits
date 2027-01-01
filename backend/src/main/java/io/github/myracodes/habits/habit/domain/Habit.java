package io.github.myracodes.habits.habit.domain;

import io.github.myracodes.habits.user.domain.UserId;
import java.time.LocalDate;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Something a user wants to do regularly, e.g. "Piano" once a day.
 *
 * <p>A habit is an entity: it keeps its identity when its name, frequency or category changes,
 * so two habits are equal when they have the same id. It always belongs to the same user.
 *
 * <p>It may be in one {@link Category} of its owner, or in none.
 *
 * <p>It may be archived: no longer followed, but kept with its history, its points and its badges.
 * Restored, it is followed again; the periods it was archived count as missed, so its streak starts again.
 */
public class Habit {

    public static final int MAX_NAME_LENGTH = 100;

    /** The order in which habits are listed: by name, ignoring case. */
    public static final Comparator<Habit> BY_NAME =
            Comparator.comparing(Habit::getName, String.CASE_INSENSITIVE_ORDER);

    private final HabitId id;
    private final UserId ownerId;
    private String name;
    private Frequency frequency;
    // Null when the habit is in no category: getCategoryId() says it with an Optional.
    private CategoryId categoryId;
    // Null while the habit is followed: getArchivedOn() says it with an Optional.
    private LocalDate archivedOn;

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

    /** The category the habit is in: empty when it is in none. */
    public Optional<CategoryId> getCategoryId() {
        return Optional.ofNullable(categoryId);
    }

    public boolean isIn(CategoryId category) {
        return category.equals(categoryId);
    }

    /** Puts the habit in that category, out of the one it was in, if any. */
    public void putIn(CategoryId category) {
        this.categoryId = Objects.requireNonNull(category, "category must not be null");
    }

    public void takeOutOfCategory() {
        this.categoryId = null;
    }

    /** The day the habit was archived: empty while it is followed. */
    public Optional<LocalDate> getArchivedOn() {
        return Optional.ofNullable(archivedOn);
    }

    public boolean isArchived() {
        return archivedOn != null;
    }

    /**
     * Stops following the habit after that day, the last one it was followed. Archiving an archived
     * habit changes nothing: it keeps the day it was first archived, so that sending it again is harmless.
     */
    public void archive(LocalDate day) {
        Objects.requireNonNull(day, "day must not be null");
        if (archivedOn == null) {
            archivedOn = day;
        }
    }

    /** Follows the habit again. */
    public void restore() {
        archivedOn = null;
    }

    /**
     * Progress over the period (day, week, month or year) that contains the given day.
     * Check-ins of other habits, outside that period, or on a day the habit is not due, are ignored:
     * on such a day, nothing is done, and nothing is to do.
     */
    public Progress progressOn(LocalDate day, Collection<CheckIn> checkIns) {
        DateRange period = frequency.cadence().periodContaining(day);
        List<CheckIn> checkInsInPeriod = checkIns.stream()
                .filter(checkIn -> checkIn.habitId().equals(id))
                .filter(checkIn -> period.contains(checkIn.date()))
                .filter(checkIn -> frequency.isDueOn(checkIn.date()))
                .toList();
        return new Progress(period, checkInsInPeriod, frequency.times());
    }

    /**
     * Number of periods in a row where the target was reached, up to the period of {@code current}.
     * Days the habit is not due are skipped: they neither count nor break the streak. So are the periods
     * missed during a {@link Pause}; those completed during it count as usual. One day of pause is
     * enough: a week with a day of holiday, if missed, does not break the streak of a weekly habit. Only
     * years are not protected, see {@link Cadence#isProtectedByPauses}.
     *
     * <p>That period only counts once completed. Until then, it does not break the streak: there is
     * still time to reach the target. Earlier periods are read from {@code checkInsPerDay}, and judged
     * with the current frequency, as the habit does not keep its former ones.
     *
     * <p>{@code current} is the progress given by {@link #progressOn}: the streak always agrees with it.
     */
    public int streak(Progress current, Collection<CheckInCount> checkInsPerDay, Collection<Pause> pauses) {
        Map<DateRange, Integer> donePerPeriod = donePerPeriod(checkInsPerDay);
        int streak = current.isCompleted() ? 1 : 0;
        DateRange period = frequency.periodBefore(current.period());
        // Stops at the first period missed outside a pause. There always is one: before the first
        // check-in, once the pauses, which are never endless, are behind.
        while (isCompleted(period, donePerPeriod) || isPausedDuring(period, pauses)) {
            if (isCompleted(period, donePerPeriod)) {
                streak++;
            }
            period = frequency.periodBefore(period);
        }
        return streak;
    }

    /**
     * Experience points earned with this habit, up to the period of {@code current}: each period brings
     * {@link Experience#pointsFor} its check-ins.
     *
     * <p>As for the streak, {@code current} gives the points of its period, and earlier periods are read
     * from {@code checkInsPerDay} and judged with the current frequency.
     */
    public int points(Progress current, Collection<CheckInCount> checkInsPerDay) {
        LocalDate currentStart = current.period().start();
        int earlierPoints = donePerPeriod(checkInsPerDay).entrySet().stream()
                .filter(period -> period.getKey().end().isBefore(currentStart))
                .mapToInt(period -> Experience.pointsFor(period.getValue(), frequency.times()))
                .sum();
        return earlierPoints + Experience.pointsFor(current.done(), current.target());
    }

    /**
     * The longest streak of this habit up to the period of {@code current}: the current streak, or an
     * older one if it was longer. Periods are judged as for {@link #streak}.
     */
    public int bestStreak(Progress current, Collection<CheckInCount> checkInsPerDay, Collection<Pause> pauses) {
        Map<DateRange, Integer> donePerPeriod = donePerPeriod(checkInsPerDay);
        LocalDate firstDay = donePerPeriod.keySet().stream()
                .map(DateRange::start)
                .min(Comparator.naturalOrder())
                .orElse(current.period().start());
        int streak = current.isCompleted() ? 1 : 0;
        int best = streak;
        // Back in time, one period after the other, down to the first check-in.
        DateRange period = frequency.periodBefore(current.period());
        while (!period.end().isBefore(firstDay)) {
            if (isCompleted(period, donePerPeriod)) {
                streak++;
            } else if (!isPausedDuring(period, pauses)) {
                streak = 0;
            }
            best = Math.max(best, streak);
            period = frequency.periodBefore(period);
        }
        return best;
    }

    /** Number of check-ins of this habit up to the period of {@code current}, read as for {@link #points}. */
    public int totalCheckIns(Progress current, Collection<CheckInCount> checkInsPerDay) {
        LocalDate currentStart = current.period().start();
        int earlierCheckIns = countedCheckIns(checkInsPerDay)
                .filter(count -> count.date().isBefore(currentStart))
                .mapToInt(CheckInCount::count)
                .sum();
        return earlierCheckIns + current.done();
    }

    /** Everything this habit achieved up to the period of {@code current}. */
    public Achievements achievementsUpTo(
            Progress current, Collection<CheckInCount> checkInsPerDay, Collection<Pause> pauses) {
        int bestStreak = bestStreak(current, checkInsPerDay, pauses);
        int totalCheckIns = totalCheckIns(current, checkInsPerDay);
        return new Achievements(
                streak(current, checkInsPerDay, pauses),
                bestStreak,
                totalCheckIns,
                points(current, checkInsPerDay),
                Badge.earned(frequency.cadence(), bestStreak, totalCheckIns));
    }

    /**
     * What this habit did during the range, read from {@code checkInsPerDay}: its check-ins day by day,
     * and the result of each period that overlaps the range. A period is counted whole, even when it
     * starts before the range or ends after it, and judged with the current frequency, as for
     * {@link #streak}.
     *
     * <p>Periods before the one of the first check-in are left out: the habit was not followed yet,
     * rather than missed. So are the days the habit is not due, with their check-ins.
     *
     * <p>An archived habit was followed up to the day it was archived: later days and periods are left
     * out. The period of that day is kept if it has check-ins; without any, the habit had stopped before.
     */
    public History historyDuring(DateRange range, Collection<CheckInCount> checkInsPerDay) {
        List<CheckInCount> ownCheckIns = countedCheckIns(checkInsPerDay).toList();
        // Empty without check-ins, like undefined in TypeScript, but the type says so.
        Optional<LocalDate> firstCheckIn = ownCheckIns.stream()
                .map(CheckInCount::date)
                .min(Comparator.naturalOrder());
        if (firstCheckIn.isEmpty()) {
            return new History(List.of(), List.of());
        }
        List<CheckInCount> days = ownCheckIns.stream()
                .filter(count -> range.contains(count.date()))
                .filter(count -> !isArchivedBefore(count.date()))
                .sorted(Comparator.comparing(CheckInCount::date))
                .toList();
        Map<DateRange, Integer> donePerPeriod = donePerPeriod(checkInsPerDay);
        List<PeriodSummary> periods = frequency.periodsOverlapping(range).stream()
                .filter(period -> !period.end().isBefore(firstCheckIn.get()))
                .filter(period -> wasFollowedDuring(period, donePerPeriod))
                .map(period -> new PeriodSummary(
                        period, donePerPeriod.getOrDefault(period, 0), frequency.times()))
                .toList();
        return new History(days, periods);
    }

    private boolean isArchivedBefore(LocalDate day) {
        return archivedOn != null && day.isAfter(archivedOn);
    }

    private boolean wasFollowedDuring(DateRange period, Map<DateRange, Integer> donePerPeriod) {
        if (archivedOn == null || period.end().isBefore(archivedOn)) {
            return true;
        }
        return period.contains(archivedOn) && donePerPeriod.getOrDefault(period, 0) > 0;
    }

    private boolean isCompleted(DateRange period, Map<DateRange, Integer> donePerPeriod) {
        return donePerPeriod.getOrDefault(period, 0) >= frequency.times();
    }

    /** Whether the period may be missed: the user was in a pause for at least one day of it. */
    private boolean isPausedDuring(DateRange period, Collection<Pause> pauses) {
        return frequency.cadence().isProtectedByPauses()
                && pauses.stream().anyMatch(pause -> pause.getRange().overlaps(period));
    }

    /** A map from each period to the number of check-ins of this habit, like a "group by" in SQL. */
    private Map<DateRange, Integer> donePerPeriod(Collection<CheckInCount> checkInsPerDay) {
        return countedCheckIns(checkInsPerDay)
                .collect(Collectors.groupingBy(
                        count -> frequency.cadence().periodContaining(count.date()),
                        Collectors.summingInt(CheckInCount::count)));
    }

    /**
     * The check-ins of this habit that count: those on a day it is due. The others stay stored, and
     * count again if the days change back.
     */
    private Stream<CheckInCount> countedCheckIns(Collection<CheckInCount> checkInsPerDay) {
        return checkInsPerDay.stream()
                .filter(count -> count.habitId().equals(id))
                .filter(count -> frequency.isDueOn(count.date()));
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
                + ", frequency=" + frequency + ", categoryId=" + getCategoryId().map(CategoryId::value)
                + ", archivedOn=" + getArchivedOn() + "]";
    }

}
