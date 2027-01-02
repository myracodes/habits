import { daysOf, EVERY_DAY, isDueEveryDay } from "./frequency";
import {
    Badge,
    Cadence,
    CategoryColour,
    DayOfWeek,
    Frequency,
    HabitProgress,
    MonthRange,
    PauseReason,
} from "./habit";
import {
    CalendarDay,
    CalendarMonth,
    CalendarSummary,
    PeriodCell,
    PeriodRow,
    PeriodRowSummary,
} from "./calendar";
import { isDoneOn } from "./habit-progress";
import { isForWholeYear, isLateOn, lastDayOfMonths, monthsOf } from "./months";
import { daysLeftIn } from "./period";
import { WeekDay, WeekSummary } from "./week";
import { LOCALE, monthName } from "../shared/locale";

// The texts are French, with its typography: a no-break space (\u00a0) before ":" and "!", so
// that they never start a line. What is shown says "2/3 jours", shorter; what only screen readers
// say keeps "2 jours sur 3".

/** A word with its plural. French takes the singular up to 1: "0 jour", "1 jour", "2 jours". */
interface Word {
    readonly one: string;
    readonly many: string;
}

// A Record over the Cadence type: adding a cadence without its label does not compile.
const PERIOD: Record<Cadence, Word> = {
    DAILY: { one: "jour", many: "jours" },
    WEEKLY: { one: "semaine", many: "semaines" },
    MONTHLY: { one: "mois", many: "mois" },
    YEARLY: { one: "an", many: "ans" },
};
const CURRENT_PERIOD: Record<Cadence, string> = {
    DAILY: "aujourd'hui",
    WEEKLY: "cette semaine",
    MONTHLY: "ce mois-ci",
    YEARLY: "cette année",
};
/** The days of the week: their letter on the form's buttons, short, and in words. */
export const DAY_NAMES: Record<DayOfWeek, { letter: string; short: string; long: string }> = {
    MONDAY: { letter: "L", short: "lun.", long: "lundi" },
    TUESDAY: { letter: "M", short: "mar.", long: "mardi" },
    WEDNESDAY: { letter: "M", short: "mer.", long: "mercredi" },
    THURSDAY: { letter: "J", short: "jeu.", long: "jeudi" },
    FRIDAY: { letter: "V", short: "ven.", long: "vendredi" },
    SATURDAY: { letter: "S", short: "sam.", long: "samedi" },
    SUNDAY: { letter: "D", short: "dim.", long: "dimanche" },
};
const TIME: Word = { one: "fois", many: "fois" };
const HABIT: Word = { one: "habitude", many: "habitudes" };

/** The colours of the categories, in words, for screen readers. */
export const COLOUR_NAMES: Record<CategoryColour, string> = {
    LEMON: "jaune",
    PEACH: "pêche",
    ROSE: "rose",
    ORCHID: "orchidée",
    PERIWINKLE: "pervenche",
    BLUE: "bleu",
    SKY: "ciel",
    MINT: "menthe",
};

/** Why the user takes a pause: shown next to its icon, or said instead of it to screen readers. */
export const PAUSE_REASONS: Record<PauseReason, string> = {
    HOLIDAY: "Vacances",
    SICKNESS: "Maladie",
};
/** The same in the calendars, where an icon would be too small to read: their legend explains them. */
export const PAUSE_LETTERS: Record<PauseReason, string> = {
    HOLIDAY: "v",
    SICKNESS: "m",
};

const LAST_DAY = "dernier jour";
const DAY = PERIOD.DAILY;
const DAILY_HABIT_DONE: Word = {
    one: "habitude quotidienne faite",
    many: "habitudes quotidiennes faites",
};

/** A badge: "7 jours d'affilée", "Première fois", "100 fois". */
export function badgeLabel({ kind, goal }: Badge, cadence: Cadence): string {
    switch (kind) {
        case "STREAK":
            return inARow(goal, cadence);
        case "CHECK_INS":
            return goal === 1 ? "Première fois" : count(goal, TIME);
    }
}

function inARow(streak: number, cadence: Cadence): string {
    return `${count(streak, PERIOD[cadence])} d'affilée`;
}

/** Said when a tap completes the current period: "Boire de l'eau : fait aujourd'hui !". */
export function completedLabel({ name, frequency }: HabitProgress): string {
    return `${name}\u00a0: fait ${CURRENT_PERIOD[frequency.cadence]}\u00a0!`;
}

/**
 * A habit of the day shown, for screen readers, which hear it after its name: "2 sur 3 aujourd'hui,
 * 5 jours d'affilée", "1 sur 2 cette semaine, fait aujourd'hui, 5 jours restants". What the check
 * of a weekly, monthly or yearly habit says, in words: done on the day shown, today or another day.
 * A yearly habit with months of its own adds them: "0 sur 1 cette année, avant fin avril, 12 jours
 * restants".
 */
export function progressLabel(habit: HabitProgress, day: string, today = day): string {
    const { frequency, progress, streak } = habit;
    const deadline = deadlineLabel(habit, day);
    const left = daysLeft(habit, day);
    const doneThatDay = frequency.cadence !== "DAILY" && isDoneOn(habit, day);
    return [
        `${progress.done} sur ${progress.target} ${CURRENT_PERIOD[frequency.cadence]}`,
        ...(doneThatDay ? [day === today ? "fait aujourd'hui" : "fait ce jour-là"] : []),
        ...(deadline === undefined ? [] : [deadline]),
        ...(left === undefined ? [] : [left === 1 ? LAST_DAY : `${left} jours restants`]),
        ...(streak > 0 ? [inARow(streak, frequency.cadence)] : []),
    ].join(", ");
}

/**
 * Under a weekly, monthly or yearly habit, the period its count is about, and the days left to
 * complete it: "cette semaine · 5 j restants", "ce mois-ci · dernier jour", "cette semaine" once done.
 * A yearly habit with months of its own says them instead, shorter as their names are long: "avant fin
 * avril · 12 j".
 * A daily habit has none: its count is about today, as the whole page.
 */
export function currentPeriodLabel(habit: HabitProgress, today: string): string | undefined {
    const { cadence } = habit.frequency;
    if (cadence === "DAILY") {
        return undefined;
    }
    const deadline = deadlineLabel(habit, today);
    const period = deadline ?? CURRENT_PERIOD[cadence];
    const left = daysLeft(habit, today);
    if (left === undefined) {
        return period;
    }
    const days = deadline === undefined ? `${left} j restants` : `${left} j`;
    return `${period} · ${left === 1 ? LAST_DAY : days}`;
}

/**
 * When to do a yearly habit that has months of its own, until it is done: "avant fin avril", then
 * "en retard depuis fin avril".
 */
function deadlineLabel(habit: HabitProgress, day: string): string | undefined {
    const { frequency, progress } = habit;
    if (isForWholeYear(frequency) || progress.completed) {
        return undefined;
    }
    const end = `fin ${monthName(monthsOf(frequency).last)}`;
    return isLateOn(habit, day) ? `en retard depuis ${end}` : `avant ${end}`;
}

/** Asked before deleting a habit: unlike an archived one, it leaves nothing behind. */
export function deletionQuestion(name: string): string {
    return `Supprimer «\u00a0${name}\u00a0» pour toujours\u00a0? Son historique, ses points et ses badges seront effacés.`;
}

/**
 * What a habit asks for, in the list of the habits: "3 fois par jour", "1 fois par jour · lun., mer.,
 * ven.", "1 fois par an · entre février et avril".
 */
export function frequencyLabel(frequency: Frequency): string {
    const when = daysLabel(frequency) ?? monthsLabel(frequency);
    return [timesLabel(frequency), ...(when === undefined ? [] : [when])].join(" · ");
}

/** The same, for screen readers: "1 fois par jour, lundi, mercredi et vendredi". */
export function spokenFrequencyLabel(frequency: Frequency): string {
    const when = spokenDaysLabel(frequency) ?? monthsLabel(frequency);
    return [timesLabel(frequency), ...(when === undefined ? [] : [when])].join(", ");
}

function timesLabel({ times, cadence }: Frequency): string {
    return `${count(times, TIME)} par ${PERIOD[cadence].one}`;
}

/** The days of a habit due on some days only: "le dimanche", "lun., mer., ven.". */
function daysLabel(frequency: Frequency): string | undefined {
    return isDueEveryDay(frequency) ? undefined : someDaysLabel(daysOf(frequency));
}

/**
 * Under the days of the form, the days chosen in words: "Tous les jours", "Le dimanche",
 * "Lun., mer., ven.". None when no day is chosen: an error says it.
 */
export function chosenDaysLabel(days: readonly DayOfWeek[]): string | undefined {
    if (days.length === 0) {
        return undefined;
    }
    const label = days.length === EVERY_DAY.length ? "tous les jours" : someDaysLabel(days);
    return label.charAt(0).toUpperCase() + label.slice(1);
}

function someDaysLabel(days: readonly DayOfWeek[]): string {
    return days.length === 1
        ? `le ${DAY_NAMES[days[0]].long}`
        : days.map((day) => DAY_NAMES[day].short).join(", ");
}

/** The same, for screen readers: "le dimanche", "lundi, mercredi et vendredi". */
function spokenDaysLabel(frequency: Frequency): string | undefined {
    if (isDueEveryDay(frequency)) {
        return undefined;
    }
    const days = daysOf(frequency).map((day) => DAY_NAMES[day].long);
    // Intl.ListFormat joins them as French does: commas, then "et".
    return days.length === 1
        ? `le ${days[0]}`
        : new Intl.ListFormat(LOCALE, { type: "conjunction" }).format(days);
}

/** The months of a yearly habit that has its own: "entre février et avril", "en mars". */
function monthsLabel(frequency: Frequency): string | undefined {
    if (isForWholeYear(frequency)) {
        return undefined;
    }
    const { first, last } = monthsOf(frequency);
    return first === last
        ? `en ${monthName(first)}`
        : `entre ${monthName(first)} et ${monthName(last)}`;
}

/** Under the months of the form, what choosing them does to the habit on Today. */
export function chosenMonthsLabel(months: MonthRange): string {
    return isForWholeYear({ times: 1, cadence: "YEARLY", months })
        ? "Toute l'année"
        : `Affichée dès ${monthName(months.first)}, cachée une fois faite.`;
}

/**
 * The days left to complete a weekly, monthly or yearly habit, today included; those of its months,
 * if it has its own. None once it is done, nor once it is late.
 */
function daysLeft(habit: HabitProgress, today: string): number | undefined {
    const { frequency, progress } = habit;
    if (frequency.cadence === "DAILY" || progress.completed || isLateOn(habit, today)) {
        return undefined;
    }
    const end =
        frequency.cadence === "YEARLY" ? lastDayOfMonths(frequency, today) : progress.periodEnd;
    return daysLeftIn({ start: progress.periodStart, end }, today);
}

/** What screen readers hear instead of the icon of a pause: "0 sur 3, vacances". */
function withPause(label: string, pause: PauseReason | undefined): string {
    return pause === undefined ? label : `${label}, ${PAUSE_REASONS[pause].toLowerCase()}`;
}

/** What a day of the week dashboard shows, for screen readers: "2 sur 3", "fait une fois, vacances"... */
export function weekDayLabel(cadence: Cadence, day: WeekDay): string {
    return withPause(weekDayStateLabel(cadence, day), day.pause);
}

function weekDayStateLabel(cadence: Cadence, { state, done, target }: WeekDay): string {
    switch (state) {
        case "off":
            return "rien de prévu";
        case "future":
            return "à venir";
        case "untracked":
            return "pas encore suivie";
        case "followed":
            if (cadence === "DAILY") {
                return `${done} sur ${target}`;
            }
            return done === 0 ? "pas fait" : `fait ${done === 1 ? "une fois" : count(done, TIME)}`;
    }
}

/** How the week went: "4/6 jours" for a daily habit, "1/2 fois" for a weekly one. */
export function weekSummaryLabel(cadence: Cadence, { done, target }: WeekSummary): string {
    return fraction(done, target, cadence === "DAILY" ? DAY : TIME);
}

/** A day of the month dashboard, for screen readers: "2 habitudes quotidiennes faites sur 3"... */
export function calendarDayLabel(day: CalendarDay): string {
    return withPause(calendarDayStateLabel(day), day.pause);
}

function calendarDayStateLabel({ state, completed, followed }: CalendarDay): string {
    switch (state) {
        case "off":
            return "aucune habitude quotidienne prévue";
        case "future":
            return "à venir";
        case "untracked":
            return "aucune habitude quotidienne suivie pour l'instant";
        case "followed":
            return outOf(completed, followed, DAILY_HABIT_DONE);
    }
}

/** How the daily habits went: "Toutes les habitudes quotidiennes faites 5/12 jours". */
export function calendarSummaryLabel({ done, followed }: CalendarSummary): string {
    return `Toutes les habitudes quotidiennes faites ${fraction(done, followed, DAY)}`;
}

/**
 * A month of the year dashboard, for screen readers: "toutes les [...] faites 5 jours sur 12", then
 * its days of pause: "à venir, 9 jours de pause".
 */
export function calendarMonthLabel({ state, done, followed, paused }: CalendarMonth): string {
    const pausedDays = `${count(paused, DAY)} de pause`;
    if (state === "paused") {
        return pausedDays;
    }
    const label = calendarMonthStateLabel(state, done, followed);
    return paused === 0 ? label : `${label}, ${pausedDays}`;
}

function calendarMonthStateLabel(
    state: Exclude<CalendarMonth["state"], "paused">,
    done: number,
    followed: number,
): string {
    switch (state) {
        case "future":
            return "à venir";
        case "untracked":
            return "aucune habitude quotidienne suivie pour l'instant";
        case "followed":
            return `toutes les habitudes quotidiennes faites ${outOf(done, followed, DAY)}`;
    }
}

/** A week, a month or a year of a habit, for screen readers: "1 sur 2", "pas encore suivie"... */
export function periodCellLabel(period: PeriodCell): string {
    return withPause(periodStateLabel(period), period.pause);
}

function periodStateLabel({ state, done, target }: PeriodCell): string {
    switch (state) {
        case "future":
            return "à venir";
        case "untracked":
            return "pas encore suivie";
        case "followed":
            return `${done} sur ${target}`;
    }
}

/** How a weekly, monthly or yearly habit went: "2/3 semaines", or "2/4 fois" over a single period. */
export function periodRowSummaryLabel(
    { cadence, periods }: PeriodRow,
    { done, target }: PeriodRowSummary,
): string {
    return fraction(done, target, periods.length === 1 ? TIME : PERIOD[cadence]);
}

/** How many habits a category has: "0 habitude", "3 habitudes". */
export function habitCountLabel(habits: number): string {
    return count(habits, HABIT);
}

/** How long a pause is: "1 jour", "9 jours". */
export function dayCountLabel(days: number): string {
    return count(days, DAY);
}

/** The day shown on Today, from the phone's day: "Hier", "Aujourd'hui", "Dans 3 jours". */
export function relativeDayLabel(daysFromToday: number): string {
    switch (daysFromToday) {
        case -2:
            return "Avant-hier";
        case -1:
            return "Hier";
        case 0:
            return "Aujourd'hui";
        case 1:
            return "Demain";
        case 2:
            return "Après-demain";
    }
    const days = count(Math.abs(daysFromToday), DAY);
    return daysFromToday < 0 ? `Il y a ${days}` : `Dans ${days}`;
}

/** Shown, short: "2/3 jours", "0/1 jour". The word follows the total, on the same line. */
function fraction(done: number, total: number, word: Word): string {
    return `${number(done)}/${number(total)}\u00a0${total < 2 ? word.one : word.many}`;
}

/**
 * Spoken by screen readers, which could read "2/3" as a fraction or a date: "2 jours sur 3",
 * "0 jour sur 1". The word follows the first number.
 */
function outOf(done: number, total: number, word: Word): string {
    return `${count(done, word)} sur ${number(total)}`;
}

/** "1 jour", "2 jours", "1 000 jours". */
function count(value: number, word: Word): string {
    return `${number(value)} ${value < 2 ? word.one : word.many}`;
}

/** "1 000": French groups the thousands with a narrow no-break space. */
function number(value: number): string {
    return value.toLocaleString(LOCALE);
}
