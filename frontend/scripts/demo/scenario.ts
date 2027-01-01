/**
 * The demo account's habits, and what its user did each day.
 *
 * What is done on a day only depends on that day, never on when the script runs: any run, however
 * many days it fills, writes the same check-ins, with the same ids. Only today is different: the
 * script runs at night, so today only has what is done early in the morning, and the rest is left
 * for the visitor to tick.
 */
import { createHash } from "node:crypto";
import { addDays, type Day, isoWeekday } from "./days.ts";

export type Cadence = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
export type Weekday =
    "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";

export const EVERY_DAY: readonly Weekday[] = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
];

export interface DemoCategory {
    readonly key: string;
    readonly name: string;
    readonly colour: string;
}

export interface DemoHabit {
    readonly key: string;
    readonly name: string;
    readonly frequency: {
        readonly times: number;
        readonly cadence: Cadence;
        readonly days: readonly Weekday[];
        /** The months to do a yearly habit in, from 1 to 12; the whole year without them. */
        readonly months?: { readonly first: number; readonly last: number };
    };
    readonly category?: string;
    /** How many times it was done that day, once the day is over. */
    readonly doneOn: (day: Day) => number;
    /** How many of them are done before the script runs, at night: today's share. */
    readonly early: number;
    /** Only for the habit kept during the pauses: the others are mostly missed. */
    readonly evenOnPause?: true;
    /** Only for the archived habit: how long before the first run it was archived. */
    readonly archivedDaysAgo?: number;
}

/** Holidays or sick days that come back every year, both days included, written 08-03. */
export interface DemoPause {
    readonly key: string;
    readonly reason: "HOLIDAY" | "SICKNESS";
    readonly from: string;
    readonly to: string;
}

export const DEMO_PAUSES: readonly DemoPause[] = [
    { key: "summer", reason: "HOLIDAY", from: "08-03", to: "08-16" },
    { key: "flu", reason: "SICKNESS", from: "11-17", to: "11-18" },
    { key: "christmas", reason: "HOLIDAY", from: "12-24", to: "12-31" },
];

export const DEMO_CATEGORIES: readonly DemoCategory[] = [
    { key: "health", name: "Santé", colour: "MINT" },
    { key: "mind", name: "Esprit", colour: "PERIWINKLE" },
    { key: "skills", name: "Compétences", colour: "SKY" },
    { key: "home", name: "Maison", colour: "PEACH" },
];

const MONDAY_TO_SATURDAY: readonly Weekday[] = EVERY_DAY.filter((day) => day !== "SUNDAY");

/** Meditation is never missed since this day: its streak keeps growing. */
const MEDITATION_STREAK_START: Day = "2026-11-01";

export const DEMO_HABITS: readonly DemoHabit[] = [
    {
        key: "water",
        name: "Boire de l'eau",
        frequency: { times: 3, cadence: "DAILY", days: EVERY_DAY },
        category: "health",
        doneOn: (day) => (chance("water", day) < 0.1 ? 2 : 3),
        early: 1,
    },
    {
        key: "meditate",
        name: "Méditer",
        frequency: { times: 1, cadence: "DAILY", days: EVERY_DAY },
        category: "mind",
        doneOn: (day) => (day < MEDITATION_STREAK_START && chance("meditate", day) < 0.15 ? 0 : 1),
        early: 1,
        evenOnPause: true,
    },
    {
        key: "read",
        name: "Lire 20 pages",
        frequency: { times: 1, cadence: "DAILY", days: EVERY_DAY },
        category: "mind",
        // Forgotten on the 1st of December 2026: its best streak is longer than the current one.
        doneOn: (day) => (day === "2026-12-01" || chance("read", day) < 0.07 ? 0 : 1),
        early: 0,
    },
    {
        key: "italian",
        name: "Italien",
        frequency: { times: 1, cadence: "DAILY", days: MONDAY_TO_SATURDAY },
        category: "skills",
        doneOn: (day) =>
            isOneOf(day, MONDAY_TO_SATURDAY) && chance("italian", day) >= 0.12 ? 1 : 0,
        early: 0,
    },
    {
        key: "yoga",
        name: "Yoga",
        frequency: { times: 1, cadence: "DAILY", days: ["MONDAY", "WEDNESDAY", "FRIDAY"] },
        category: "health",
        doneOn: (day) =>
            isOneOf(day, ["MONDAY", "WEDNESDAY", "FRIDAY"]) && chance("yoga", day) >= 0.15 ? 1 : 0,
        early: 0,
    },
    {
        key: "pilates",
        name: "Pilates",
        frequency: { times: 1, cadence: "DAILY", days: ["TUESDAY"] },
        category: "health",
        doneOn: (day) => (isOneOf(day, ["TUESDAY"]) && chance("pilates", day) >= 0.15 ? 1 : 0),
        early: 0,
    },
    {
        key: "vitamins",
        name: "Vitamines",
        frequency: { times: 1, cadence: "DAILY", days: ["MONDAY"] },
        category: "health",
        doneOn: (day) => (isOneOf(day, ["MONDAY"]) && chance("vitamins", day) >= 0.1 ? 1 : 0),
        early: 0,
    },
    {
        key: "sport",
        name: "Sport",
        frequency: { times: 3, cadence: "WEEKLY", days: EVERY_DAY },
        category: "health",
        doneOn: (day) =>
            isOneOf(day, ["TUESDAY", "THURSDAY", "SATURDAY"]) && chance("sport", day) >= 0.1
                ? 1
                : 0,
        early: 0,
    },
    {
        key: "plants",
        name: "Arroser les plantes",
        frequency: { times: 1, cadence: "WEEKLY", days: EVERY_DAY },
        category: "home",
        // Usually on Saturday; when it was forgotten, on Sunday.
        doneOn: (day) => {
            const forgotten =
                chance("plants", isoWeekday(day) === "SUNDAY" ? addDays(day, -1) : day) < 0.2;
            return isOneOf(day, [forgotten ? "SUNDAY" : "SATURDAY"]) ? 1 : 0;
        },
        early: 0,
    },
    {
        key: "budget",
        name: "Faire le budget",
        frequency: { times: 1, cadence: "MONTHLY", days: EVERY_DAY },
        category: "home",
        doneOn: (day) => (day.endsWith("-02") ? 1 : 0),
        early: 0,
    },
    {
        key: "dentist",
        name: "Aller chez le dentiste",
        // On Today from January until it is done.
        frequency: { times: 1, cadence: "YEARLY", days: EVERY_DAY, months: { first: 1, last: 3 } },
        category: "health",
        doneOn: (day) => (day.endsWith("-01-15") ? 1 : 0),
        early: 0,
    },
    {
        key: "grandma",
        name: "Appeler mamie",
        frequency: { times: 1, cadence: "WEEKLY", days: EVERY_DAY },
        doneOn: (day) => (isOneOf(day, ["SUNDAY"]) && chance("grandma", day) >= 0.1 ? 1 : 0),
        early: 0,
    },
    {
        key: "piano",
        name: "Apprendre le piano",
        frequency: { times: 1, cadence: "DAILY", days: EVERY_DAY },
        category: "skills",
        doneOn: (day) => (chance("piano", day) < 0.25 ? 0 : 1),
        early: 0,
        archivedDaysAgo: 14,
    },
];

/** How many check-ins the habit has on that day, as seen on `today`. */
export function checkInsOn(habit: DemoHabit, day: Day, today: Day): number {
    if (day > today) {
        return 0;
    }
    const done = isMissedOnPause(habit, day) ? 0 : habit.doneOn(day);
    return day === today ? Math.min(done, habit.early) : done;
}

/** Whether the day is one of a pause, whatever the year. */
export function isPaused(day: Day): boolean {
    const dayOfYear = day.slice("2026-".length);
    return DEMO_PAUSES.some(({ from, to }) => dayOfYear >= from && dayOfYear <= to);
}

function isMissedOnPause(habit: DemoHabit, day: Day): boolean {
    return isPaused(day) && !habit.evenOnPause && chance(`pause/${habit.key}`, day) < 0.7;
}

/** The same number from 0 (included) to 1 (excluded) for the same habit and day, on every run. */
export function chance(habitKey: string, day: Day): number {
    return createHash("sha256").update(`${habitKey}/${day}`).digest().readUInt32BE(0) / 2 ** 32;
}

function isOneOf(day: Day, weekdays: readonly Weekday[]): boolean {
    return weekdays.includes(isoWeekday(day));
}
