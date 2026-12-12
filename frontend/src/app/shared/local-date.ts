/**
 * The day of a date on the phone, in ISO format: "2026-12-12".
 *
 * Not `date.toISOString()`: it gives the day in UTC, which around midnight is not the
 * user's day (at 00:30 in Paris, it is still the day before in UTC).
 */
export function toLocalIsoDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}
