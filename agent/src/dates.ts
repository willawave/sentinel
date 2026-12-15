// Lesson 4 · PLUMBING (Claude wrote this).
//
// The model has no clock. "Today" exists only if our code puts it in the context.
// Sentinel's seed company is in Omaha, so "today" means today in America/Chicago,
// not UTC (at 7 pm in Omaha it's already tomorrow in UTC).

export const COMPANY_TZ = "America/Chicago";

/** Today's date in the company's time zone, as YYYY-MM-DD. */
export function todayISO(tz: string = COMPANY_TZ): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
}

/** Weekday name for a YYYY-MM-DD date, e.g. "Saturday". */
export function weekday(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
}

/** Add whole days to a YYYY-MM-DD date. */
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
