import { formatDate, registerLocaleData } from "@angular/common";
import localeFr from "@angular/common/locales/fr";
import { LOCALE_ID, Provider } from "@angular/core";

/** The language of the app: French, for its texts, its dates and its numbers. */
export const LOCALE = "fr";

/**
 * Dates and numbers in French, for the date and number pipes and for formatDate: "samedi
 * 12 décembre", "1 230". Angular only knows American English by itself: the French names of the
 * days and months are loaded first.
 */
export function provideFrenchLocale(): Provider {
    registerLocaleData(localeFr);
    return { provide: LOCALE_ID, useValue: LOCALE };
}

/**
 * A day written in French, like formatDate: "mercredi 16 décembre". The first day of a month is
 * "1er", as French writes it, where Angular writes "1": "mardi 1er décembre".
 */
export function formatFrenchDate(day: string, format: string): string {
    const isFirstOfMonth = day.endsWith("-01");
    // 'er' between quotes: a text, not a date field.
    return formatDate(day, isFirstOfMonth ? format.replace(/\bd\b/, "d'er'") : format, LOCALE);
}

/** The name of a month, from 1 to 12: "février" for 2. */
export function monthName(month: number): string {
    // Any year: only the month is written.
    return formatDate(new Date(2026, month - 1, 1), "MMMM", LOCALE);
}

/**
 * Days in a row, written short: "7 – 13 décembre", "30 novembre – 6 décembre", "12 décembre" for a
 * single one, with the year when it is not today's. A line may only end after the dash: the spaces
 * within a date are no-break ones.
 */
export function formatDayRange(
    { start, end }: { readonly start: string; readonly end: string },
    today: string,
): string {
    const year = (day: string) => day.slice(0, 4);
    const month = (day: string) => day.slice(0, 7);
    const format = (day: string, format: string) =>
        formatFrenchDate(day, format).replaceAll(" ", "\u00a0");
    const last = format(end, year(end) === year(today) ? "d MMMM" : "d MMMM y");
    if (start === end) {
        return last;
    }
    const startFormat =
        month(start) === month(end) ? "d" : year(start) === year(end) ? "d MMMM" : "d MMMM y";
    return `${format(start, startFormat)}\u00a0– ${last}`;
}
