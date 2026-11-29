export const DEFAULT_SUMMARY_HOUR = 8;
export const DEFAULT_TIME_ZONE = "Asia/Singapore";
/** The summary job runs this often, so summary times are chosen in steps of this many minutes. */
export const SUMMARY_STEP_MINUTES = 5;

/** Every day of the week (0 = Sunday ... 6 = Saturday), the default for the daily summary. */
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Hour (0-23), minute and day of week (0 = Sunday) at `now` in an IANA time zone; falls back to the default zone if invalid. */
export function localTime(now: Date, timeZone: string | null | undefined): { hour: number; minute: number; weekday: number } {
  const fmt = (tz: string) => {
    const parts = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "numeric", weekday: "short", hourCycle: "h23", timeZone: tz }).formatToParts(now);
    const get = (t: string) => parts.find((p) => p.type === t)!.value;
    return { hour: Number(get("hour")), minute: Number(get("minute")), weekday: WEEKDAYS.indexOf(get("weekday")) };
  };
  try {
    return fmt(timeZone || DEFAULT_TIME_ZONE);
  } catch {
    return fmt(DEFAULT_TIME_ZONE);
  }
}

/**
 * True when `now` falls in the same 5-minute slot as hour:minute in the given zone,
 * on one of `days` (0 = Sunday ... 6 = Saturday; every day when not set).
 */
export function isSummaryTime(
  now: Date,
  timeZone: string | null | undefined,
  hour: number,
  minute: number,
  days: number[] | null | undefined = ALL_DAYS,
): boolean {
  const t = localTime(now, timeZone);
  const slot = (m: number) => Math.floor(m / SUMMARY_STEP_MINUTES);
  return (days ?? ALL_DAYS).includes(t.weekday) && t.hour === hour && slot(t.minute) === slot(minute);
}
