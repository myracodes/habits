import { isDueOn } from "./frequency";
import { CheckIn, DayCount, DayOverview, History, PeriodSummary } from "./habit";
import { contains, overlaps, Period } from "./period";

/**
 * The history, with the current period of each habit as the phone knows it, changes not sent yet
 * included: the server's answer for the days before, the phone's check-ins for the current period.
 *
 * The habits are the overview's: a habit created, renamed or deleted on the phone shows so at once.
 * So are its days: the days it is not due are left out, as the server does, today included, even
 * when the phone changed them after the server's answer.
 * Applying it twice gives the same result as once.
 */
export function withCurrentPeriods(history: History, overview: DayOverview): History {
    const range: Period = { start: history.from, end: history.to };
    return {
        ...history,
        habits: overview.habits.map((habit) => {
            const server = history.habits.find(({ id }) => id === habit.id);
            const { periodStart, periodEnd, checkIns, done, target, completed } = habit.progress;
            const current: Period = { start: periodStart, end: periodEnd };
            const currentPeriod: PeriodSummary = { ...current, done, target, completed };
            const isDue = (day: string) => isDueOn(habit.frequency, day);
            return {
                id: habit.id,
                name: habit.name,
                frequency: habit.frequency,
                days: [
                    ...(server?.days ?? []).filter(({ date }) => !contains(current, date)),
                    ...countPerDay(checkIns).filter(({ date }) => contains(range, date)),
                ]
                    .filter(({ date }) => isDue(date))
                    .sort(byDate),
                periods: [
                    // Overlapping rather than equal: the phone may have changed the habit's cadence.
                    ...(server?.periods ?? []).filter((period) => !overlaps(period, current)),
                    ...(overlaps(current, range) ? [currentPeriod] : []),
                ]
                    .filter(({ start }) => isDue(start))
                    .sort(byStart),
            };
        }),
    };
}

/** The number of check-ins of each day, like the backend's "group by". */
function countPerDay(checkIns: readonly CheckIn[]): DayCount[] {
    const counts = new Map<string, number>();
    for (const { date } of checkIns) {
        counts.set(date, (counts.get(date) ?? 0) + 1);
    }
    return [...counts].map(([date, done]) => ({ date, done }));
}

function byDate(day: DayCount, other: DayCount): number {
    return day.date.localeCompare(other.date);
}

function byStart(period: PeriodSummary, other: PeriodSummary): number {
    return period.start.localeCompare(other.start);
}
