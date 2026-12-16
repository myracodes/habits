import { registerLocaleData } from "@angular/common";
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
