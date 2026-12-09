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

export type MarketSession = "regular" | "pre" | "post" | "overnight" | "closed";
type Window = { start: number; end: number };
export type TradingPeriods = { pre?: Window; regular?: Window; post?: Window };

const NY_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * Trading session at `nowSec` (epoch seconds). Yahoo's currentTradingPeriod
 * decides pre/regular/post (so holidays and early closes come out "closed");
 * outside those, US listings are "overnight" 9 PM-4 AM ET Sun-Thu nights.
 * ponytail: ignores overnight-session holidays; add a calendar if Yahoo ever exposes one.
 */
export function marketSession(nowSec: number, periods: TradingPeriods | undefined, exchangeTz: string | undefined): MarketSession {
  for (const s of ["pre", "regular", "post"] as const) {
    const p = periods?.[s];
    if (p && nowSec >= p.start && nowSec < p.end) return s;
  }
  if (exchangeTz !== "America/New_York") return "closed";
  const parts = new Intl.DateTimeFormat("en-US", { weekday: "short", hour: "numeric", hourCycle: "h23", timeZone: "America/New_York" }).formatToParts(new Date(nowSec * 1000));
  const day = NY_WEEKDAYS.indexOf(parts.find((p) => p.type === "weekday")!.value);
  const hour = Number(parts.find((p) => p.type === "hour")!.value);
  if (hour >= 21 && day <= 4) return "overnight"; // Sun-Thu evening
  if (hour < 4 && day >= 1 && day <= 5) return "overnight"; // Mon-Fri early morning
  return "closed";
}
