package io.github.myracodes.habits.habit.domain;

import java.time.Month;
import java.util.Objects;

/**
 * Whole months in a row within a calendar year, both included, e.g. February to April, or March only.
 *
 * <p>Never from one year to the next, such as November to February: a yearly habit is counted from
 * January to December, and its months belong to one year.
 */
public record MonthRange(Month first, Month last) {

    public static final MonthRange WHOLE_YEAR = new MonthRange(Month.JANUARY, Month.DECEMBER);

    public MonthRange {
        Objects.requireNonNull(first, "first month must not be null");
        Objects.requireNonNull(last, "last month must not be null");
        // Enum constants compare in the order they are declared: January first.
        if (last.compareTo(first) < 0) {
            throw new IllegalArgumentException(
                    "last month must not be before the first one, got " + first + " to " + last);
        }
    }

}
