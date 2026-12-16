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
