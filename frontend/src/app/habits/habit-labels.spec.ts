import { EVERY_DAY } from "./frequency";
import { Cadence, HabitProgress } from "./habit";
import {
    relativeDayLabel,
    badgeLabel,
    calendarDayLabel,
    calendarMonthLabel,
    calendarSummaryLabel,
    chosenDaysLabel,
    chosenMonthsLabel,
    completedLabel,
    currentPeriodLabel,
    frequencyLabel,
    periodCellLabel,
    periodRowSummaryLabel,
    progressLabel,
    spokenFrequencyLabel,
    weekDayLabel,
    weekSummaryLabel,
} from "./habit-labels";
import { CalendarDay, CalendarMonth, PeriodCell, PeriodRow } from "./calendar";
import { inMonths, weeklyHabit, yearlyHabit } from "./testing";

function habit(done: number, target: number, cadence: Cadence, streak = 0): HabitProgress {
    return {
        id: "0b9e2a3c-6f1d-4a8e-9c2b-1f2e3d4c5b6a",
        name: "Drink water",
        frequency: { times: target, cadence },
        progress: {
            done,
            target,
            completed: done >= target,
            periodStart: "2026-12-07",
            periodEnd: "2026-12-13",
            checkIns: [],
        },
        streak,
        bestStreak: streak,
        totalCheckIns: done,
        points: 0,
        badges: [],
    };
}

describe("progressLabel", () => {
    // A Wednesday: 5 days left in the week of the test habits, Wednesday to Sunday.
    const today = "2026-12-09";

    it("says the check-ins of the current period in words", () => {
        expect(progressLabel(habit(2, 3, "DAILY"), today)).toBe("2 sur 3 aujourd'hui");
        expect(progressLabel(habit(1, 1, "WEEKLY"), today)).toBe("1 sur 1 cette semaine");
    });

    it("says check-ins beyond the target", () => {
        expect(progressLabel(habit(4, 3, "DAILY"), today)).toBe("4 sur 3 aujourd'hui");
    });

    it("adds the days left to complete a weekly or monthly habit", () => {
        expect(progressLabel(habit(0, 1, "WEEKLY"), today)).toBe(
            "0 sur 1 cette semaine, 5 jours restants",
        );
        expect(progressLabel(habit(0, 1, "WEEKLY"), "2026-12-13")).toBe(
            "0 sur 1 cette semaine, dernier jour",
        );
    });

    it("says a weekly habit was done on the day shown, today or another day", () => {
        const sing = weeklyHabit("Sing", 3, today);

        expect(progressLabel(sing, today)).toBe(
            "1 sur 3 cette semaine, fait aujourd'hui, 5 jours restants",
        );
        expect(progressLabel(sing, today, "2026-12-12")).toBe(
            "1 sur 3 cette semaine, fait ce jour-là, 5 jours restants",
        );
        expect(progressLabel(sing, "2026-12-10")).toBe("1 sur 3 cette semaine, 4 jours restants");
    });

    it("says until when to do a yearly habit that has its months", () => {
        const dentist = inMonths(yearlyHabit("See the dentist", 1), 2, 4);

        expect(progressLabel(dentist, "2026-04-19")).toBe(
            "0 sur 1 cette année, avant fin avril, 12 jours restants",
        );
        expect(progressLabel(dentist, "2026-05-02")).toBe(
            "0 sur 1 cette année, en retard depuis fin avril",
        );
        const done = inMonths(yearlyHabit("See the dentist", 1, "2026-05-02"), 2, 4);
        expect(progressLabel(done, "2026-05-02")).toBe(
            "1 sur 1 cette année, fait aujourd'hui, 1 an d'affilée",
        );
    });

    it("adds the streak, if there is one", () => {
        expect(progressLabel(habit(1, 1, "DAILY", 5), today)).toBe(
            "1 sur 1 aujourd'hui, 5 jours d'affilée",
        );
        expect(progressLabel(habit(0, 2, "WEEKLY", 2), today)).toBe(
            "0 sur 2 cette semaine, 5 jours restants, 2 semaines d'affilée",
        );
    });
});

describe("currentPeriodLabel", () => {
    const today = "2026-12-09";

    it("names the current week or month, with the days left to complete it", () => {
        expect(currentPeriodLabel(habit(1, 2, "WEEKLY"), today)).toBe(
            "cette semaine · 5 j restants",
        );
        const december = habit(1, 4, "MONTHLY");
        const monthly = {
            ...december,
            progress: { ...december.progress, periodStart: "2026-12-01", periodEnd: "2026-12-31" },
        };
        expect(currentPeriodLabel(monthly, "2026-12-16")).toBe("ce mois-ci · 16 j restants");
        expect(currentPeriodLabel(yearlyHabit("See the dentist", 1), today)).toBe(
            "cette année · 23 j restants",
        );
    });

    it("says when it is the last day", () => {
        expect(currentPeriodLabel(habit(1, 2, "WEEKLY"), "2026-12-13")).toBe(
            "cette semaine · dernier jour",
        );
    });

    it("leaves the days left out once the habit is done", () => {
        expect(currentPeriodLabel(habit(2, 2, "WEEKLY"), today)).toBe("cette semaine");
    });

    it("counts the days left in the months of a yearly habit that has its own", () => {
        const dentist = inMonths(yearlyHabit("See the dentist", 1), 2, 4);

        expect(currentPeriodLabel(dentist, "2026-04-19")).toBe("avant fin avril · 12 j");
        expect(currentPeriodLabel(dentist, "2026-04-30")).toBe("avant fin avril · dernier jour");
    });

    it("says since when a yearly habit is late, until it is done", () => {
        const dentist = inMonths(yearlyHabit("See the dentist", 1), 2, 4);
        const done = inMonths(yearlyHabit("See the dentist", 1, "2026-05-02"), 2, 4);

        expect(currentPeriodLabel(dentist, "2026-05-02")).toBe("en retard depuis fin avril");
        expect(currentPeriodLabel(done, "2026-05-02")).toBe("cette année");
    });

    it("says nothing for a daily habit", () => {
        expect(currentPeriodLabel(habit(1, 2, "DAILY"), today)).toBeUndefined();
    });
});

describe("frequencyLabel and spokenFrequencyLabel", () => {
    it("say how many times, and nothing more for a habit due every day", () => {
        expect(frequencyLabel({ times: 3, cadence: "DAILY" })).toBe("3 fois par jour");
        expect(frequencyLabel({ times: 1, cadence: "WEEKLY" })).toBe("1 fois par semaine");
        expect(frequencyLabel({ times: 2, cadence: "MONTHLY" })).toBe("2 fois par mois");
        expect(spokenFrequencyLabel({ times: 1, cadence: "YEARLY" })).toBe("1 fois par an");
    });

    it("name a single day in words", () => {
        const sundays = { times: 1, cadence: "DAILY", days: ["SUNDAY"] } as const;

        expect(frequencyLabel(sundays)).toBe("1 fois par jour · le dimanche");
        expect(spokenFrequencyLabel(sundays)).toBe("1 fois par jour, le dimanche");
    });

    it("shorten several days, from Monday to Sunday, and say them in words", () => {
        const days = {
            times: 1,
            cadence: "DAILY",
            days: ["FRIDAY", "MONDAY", "WEDNESDAY"],
        } as const;

        expect(frequencyLabel(days)).toBe("1 fois par jour · lun., mer., ven.");
        expect(spokenFrequencyLabel(days)).toBe("1 fois par jour, lundi, mercredi et vendredi");
    });

    it("name the months of a yearly habit that has its own", () => {
        const yearly = { times: 1, cadence: "YEARLY" } as const;
        const spring = { ...yearly, months: { first: 2, last: 4 } };

        expect(frequencyLabel(spring)).toBe("1 fois par an · entre février et avril");
        expect(spokenFrequencyLabel(spring)).toBe("1 fois par an, entre février et avril");
        expect(frequencyLabel({ ...yearly, months: { first: 8, last: 8 } })).toBe(
            "1 fois par an · en août",
        );
        expect(frequencyLabel({ ...yearly, months: { first: 1, last: 12 } })).toBe("1 fois par an");
    });
});

describe("chosenDaysLabel", () => {
    it("says every day when all are chosen", () => {
        expect(chosenDaysLabel(EVERY_DAY)).toBe("Tous les jours");
    });

    it("names the days chosen, starting with a capital", () => {
        expect(chosenDaysLabel(["SUNDAY"])).toBe("Le dimanche");
        expect(chosenDaysLabel(["MONDAY", "WEDNESDAY", "FRIDAY"])).toBe("Lun., mer., ven.");
    });

    it("says nothing when no day is chosen: an error does", () => {
        expect(chosenDaysLabel([])).toBeUndefined();
    });
});

describe("chosenMonthsLabel", () => {
    it("says what choosing the months does", () => {
        expect(chosenMonthsLabel({ first: 2, last: 4 })).toBe(
            "Affichée dès février, cachée une fois faite.",
        );
        expect(chosenMonthsLabel({ first: 1, last: 12 })).toBe("Toute l'année");
    });
});

describe("completedLabel", () => {
    it("names the habit and the period completed", () => {
        expect(completedLabel(habit(3, 3, "DAILY"))).toBe(
            "Drink water\u00a0: fait aujourd'hui\u00a0!",
        );
        expect(completedLabel(habit(2, 2, "WEEKLY"))).toBe(
            "Drink water\u00a0: fait cette semaine\u00a0!",
        );
        expect(completedLabel(habit(1, 1, "MONTHLY"))).toBe(
            "Drink water\u00a0: fait ce mois-ci\u00a0!",
        );
        expect(completedLabel(habit(1, 1, "YEARLY"))).toBe(
            "Drink water\u00a0: fait cette année\u00a0!",
        );
    });
});

describe("badgeLabel", () => {
    it("names streak badges after the periods of the habit", () => {
        expect(badgeLabel({ kind: "STREAK", goal: 7 }, "DAILY")).toBe("7 jours d'affilée");
        expect(badgeLabel({ kind: "STREAK", goal: 52 }, "WEEKLY")).toBe("52 semaines d'affilée");
        expect(badgeLabel({ kind: "STREAK", goal: 5 }, "YEARLY")).toBe("5 ans d'affilée");
    });

    it("names check-in badges after their number", () => {
        expect(badgeLabel({ kind: "CHECK_INS", goal: 1 }, "DAILY")).toBe("Première fois");
        expect(badgeLabel({ kind: "CHECK_INS", goal: 100 }, "MONTHLY")).toBe("100 fois");
        // French groups the thousands with a narrow no-break space.
        expect(badgeLabel({ kind: "CHECK_INS", goal: 1000 }, "DAILY")).toBe("1\u202f000 fois");
    });
});

describe("weekDayLabel", () => {
    const day = { date: "2026-12-12", target: 3 };

    it("says whether the day has nothing to do, is to come or was not followed yet", () => {
        expect(weekDayLabel("DAILY", { ...day, state: "off", done: 0 })).toBe("rien de prévu");
        expect(weekDayLabel("DAILY", { ...day, state: "future", done: 0 })).toBe("à venir");
        expect(weekDayLabel("DAILY", { ...day, state: "untracked", done: 0 })).toBe(
            "pas encore suivie",
        );
    });

    it("gives the progress of a daily habit's day", () => {
        expect(weekDayLabel("DAILY", { ...day, state: "followed", done: 2 })).toBe("2 sur 3");
    });

    it("gives the check-ins of a weekly or monthly habit's day", () => {
        const followed = { ...day, state: "followed", target: 1 } as const;

        expect(weekDayLabel("WEEKLY", { ...followed, done: 0 })).toBe("pas fait");
        expect(weekDayLabel("WEEKLY", { ...followed, done: 1 })).toBe("fait une fois");
        expect(weekDayLabel("MONTHLY", { ...followed, done: 2 })).toBe("fait 2 fois");
    });

    it("adds why the day is paused", () => {
        expect(
            weekDayLabel("DAILY", { ...day, state: "followed", done: 0, pause: "HOLIDAY" }),
        ).toBe("0 sur 3, vacances");
        expect(weekDayLabel("DAILY", { ...day, state: "future", done: 0, pause: "SICKNESS" })).toBe(
            "à venir, maladie",
        );
    });
});

describe("weekSummaryLabel", () => {
    it("counts days for a daily habit, times for a weekly one", () => {
        expect(weekSummaryLabel("DAILY", { done: 4, target: 6, completed: false })).toBe(
            "4/6\u00a0jours",
        );
        expect(weekSummaryLabel("WEEKLY", { done: 3, target: 4, completed: false })).toBe(
            "3/4\u00a0fois",
        );
    });

    it("puts the word in the plural from a total of 2, as French does", () => {
        expect(weekSummaryLabel("DAILY", { done: 0, target: 1, completed: false })).toBe(
            "0/1\u00a0jour",
        );
        expect(weekSummaryLabel("DAILY", { done: 1, target: 1, completed: true })).toBe(
            "1/1\u00a0jour",
        );
        expect(weekSummaryLabel("DAILY", { done: 0, target: 2, completed: false })).toBe(
            "0/2\u00a0jours",
        );
    });
});

describe("calendarDayLabel", () => {
    const day = (
        state: CalendarDay["state"],
        completed: number,
        followed: number,
    ): CalendarDay => ({
        date: "2026-12-12",
        state,
        completed,
        followed,
    });

    it("tells how many daily habits were done, among those followed", () => {
        expect(calendarDayLabel(day("followed", 2, 3))).toBe(
            "2 habitudes quotidiennes faites sur 3",
        );
        expect(calendarDayLabel(day("followed", 1, 1))).toBe("1 habitude quotidienne faite sur 1");
        expect(calendarDayLabel(day("followed", 0, 2))).toBe("0 habitude quotidienne faite sur 2");
    });

    it("tells a day without daily habit, to come, or before any daily habit was followed", () => {
        expect(calendarDayLabel(day("off", 0, 0))).toBe("aucune habitude quotidienne prévue");
        expect(calendarDayLabel(day("future", 0, 2))).toBe("à venir");
        expect(calendarDayLabel(day("untracked", 0, 0))).toBe(
            "aucune habitude quotidienne suivie pour l'instant",
        );
    });

    it("adds why the day is paused", () => {
        expect(calendarDayLabel({ ...day("followed", 1, 3), pause: "HOLIDAY" })).toBe(
            "1 habitude quotidienne faite sur 3, vacances",
        );
    });
});

describe("calendarSummaryLabel", () => {
    it("tells on how many days every daily habit was done", () => {
        expect(calendarSummaryLabel({ done: 5, followed: 12 })).toBe(
            "Toutes les habitudes quotidiennes faites 5/12\u00a0jours",
        );
        expect(calendarSummaryLabel({ done: 1, followed: 1 })).toBe(
            "Toutes les habitudes quotidiennes faites 1/1\u00a0jour",
        );
    });
});

describe("calendarMonthLabel", () => {
    const month = (
        state: CalendarMonth["state"],
        done: number,
        followed: number,
        paused = 0,
    ): CalendarMonth => ({
        start: "2026-12-01",
        end: "2026-12-31",
        state,
        days: [],
        done,
        followed,
        paused,
    });

    it("tells on how many of the followed days every daily habit was done", () => {
        expect(calendarMonthLabel(month("followed", 5, 12))).toBe(
            "toutes les habitudes quotidiennes faites 5 jours sur 12",
        );
        expect(calendarMonthLabel(month("followed", 0, 1))).toBe(
            "toutes les habitudes quotidiennes faites 0 jour sur 1",
        );
    });

    it("tells a month to come, or before any daily habit was followed", () => {
        expect(calendarMonthLabel(month("future", 0, 0))).toBe("à venir");
        expect(calendarMonthLabel(month("untracked", 0, 0))).toBe(
            "aucune habitude quotidienne suivie pour l'instant",
        );
    });

    it("adds the days of pause, alone when there is nothing else to tell", () => {
        expect(calendarMonthLabel(month("followed", 5, 12, 9))).toBe(
            "toutes les habitudes quotidiennes faites 5 jours sur 12, 9 jours de pause",
        );
        expect(calendarMonthLabel(month("future", 0, 0, 1))).toBe("à venir, 1 jour de pause");
        expect(calendarMonthLabel(month("paused", 0, 0, 31))).toBe("31 jours de pause");
    });
});

describe("periodCellLabel", () => {
    const cell = (state: PeriodCell["state"]): PeriodCell => ({
        start: "2026-12-07",
        end: "2026-12-13",
        state,
        done: 1,
        target: 2,
        completed: false,
    });

    it("tells the check-ins of a period followed, or why there are none", () => {
        expect(periodCellLabel(cell("followed"))).toBe("1 sur 2");
        expect(periodCellLabel(cell("future"))).toBe("à venir");
        expect(periodCellLabel(cell("untracked"))).toBe("pas encore suivie");
    });

    it("adds why the period is paused", () => {
        expect(periodCellLabel({ ...cell("followed"), pause: "SICKNESS" })).toBe(
            "1 sur 2, maladie",
        );
    });
});

describe("periodRowSummaryLabel", () => {
    function row(cadence: Cadence, periodCount: number): PeriodRow {
        const period: PeriodCell = {
            start: "2026-12-01",
            end: "2026-12-31",
            state: "followed",
            done: 1,
            target: 1,
            completed: true,
        };
        return {
            id: "id",
            name: "A habit",
            cadence,
            periods: Array.from({ length: periodCount }, () => period),
            summary: undefined,
        };
    }

    it("counts the weeks completed for a weekly habit", () => {
        expect(
            periodRowSummaryLabel(row("WEEKLY", 5), { done: 1, target: 2, completed: false }),
        ).toBe("1/2\u00a0semaines");
        expect(
            periodRowSummaryLabel(row("WEEKLY", 5), { done: 2, target: 3, completed: false }),
        ).toBe("2/3\u00a0semaines");
    });

    it("counts the check-ins of a monthly habit over its month", () => {
        expect(
            periodRowSummaryLabel(row("MONTHLY", 1), { done: 2, target: 4, completed: false }),
        ).toBe("2/4\u00a0fois");
        expect(
            periodRowSummaryLabel(row("MONTHLY", 1), { done: 1, target: 1, completed: true }),
        ).toBe("1/1\u00a0fois");
    });

    it("counts the months completed of a monthly habit over several months", () => {
        expect(
            periodRowSummaryLabel(row("MONTHLY", 12), { done: 3, target: 5, completed: false }),
        ).toBe("3/5\u00a0mois");
    });
});

describe("relativeDayLabel", () => {
    it.each([
        [-5, "Il y a 5 jours"],
        [-2, "Avant-hier"],
        [-1, "Hier"],
        [0, "Aujourd'hui"],
        [1, "Demain"],
        [2, "Après-demain"],
        [3, "Dans 3 jours"],
    ])("names the day %i days from today: %s", (days, label) => {
        expect(relativeDayLabel(days)).toBe(label);
    });
});
