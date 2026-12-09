import { describe, expect, it } from "vitest";
import { isSummaryTime, localTime, marketSession } from "../src/lib/time";

describe("localTime", () => {
  const now = new Date("2026-10-26T00:30:00Z");
  it("converts to the user's time zone", () => {
    expect(localTime(now, "Asia/Singapore")).toMatchObject({ hour: 8, minute: 30 });
    expect(localTime(now, "America/New_York")).toMatchObject({ hour: 20, minute: 30 });
    expect(localTime(now, "Asia/Kolkata")).toMatchObject({ hour: 6, minute: 0 });
  });
  it("falls back to Singapore for missing or invalid zones", () => {
    expect(localTime(now, undefined).hour).toBe(8);
    expect(localTime(now, "Not/AZone").hour).toBe(8);
  });
});

describe("isSummaryTime", () => {
  it("matches the 5-minute slot, including a late scheduler tick", () => {
    expect(isSummaryTime(new Date("2026-10-26T00:35:00Z"), "Asia/Singapore", 8, 35)).toBe(true);
    expect(isSummaryTime(new Date("2026-10-26T00:37:40Z"), "Asia/Singapore", 8, 35)).toBe(true);
    expect(isSummaryTime(new Date("2026-10-26T00:40:00Z"), "Asia/Singapore", 8, 35)).toBe(false);
    expect(isSummaryTime(new Date("2026-10-26T01:35:00Z"), "Asia/Singapore", 8, 35)).toBe(false);
  });
  it("only matches on the chosen days, in the user's time zone", () => {
    // 2026-10-26T00:35Z is Monday 08:35 in Singapore but Sunday 20:35 in New York.
    const now = new Date("2026-10-26T00:35:00Z");
    expect(localTime(now, "Asia/Singapore").weekday).toBe(1);
    expect(localTime(now, "America/New_York").weekday).toBe(0);
    expect(isSummaryTime(now, "Asia/Singapore", 8, 35, [1, 2, 3, 4, 5])).toBe(true);
    expect(isSummaryTime(now, "Asia/Singapore", 8, 35, [0, 6])).toBe(false);
    expect(isSummaryTime(now, "America/New_York", 20, 35, [0])).toBe(true);
    expect(isSummaryTime(now, "Asia/Singapore", 8, 35, [])).toBe(false);
    expect(isSummaryTime(now, "Asia/Singapore", 8, 35, undefined)).toBe(true);
  });
});

describe("marketSession", () => {
  const sec = (iso: string) => Date.parse(iso) / 1000;
  const us = (iso: string) => marketSession(sec(iso), undefined, "America/New_York");

  // Wed 2026-06-10 (EDT, UTC-4): pre 04:00, regular 09:30, post 16:00-20:00 ET.
  const periods = {
    pre: { start: sec("2026-06-10T08:00:00Z"), end: sec("2026-06-10T13:30:00Z") },
    regular: { start: sec("2026-06-10T13:30:00Z"), end: sec("2026-06-10T20:00:00Z") },
    post: { start: sec("2026-06-10T20:00:00Z"), end: sec("2026-06-11T00:00:00Z") },
  };
  const day = (iso: string) => marketSession(sec(iso), periods, "America/New_York");

  it("uses currentTradingPeriod for pre / regular / post", () => {
    expect(day("2026-06-10T08:00:00Z")).toBe("pre");
    expect(day("2026-06-10T13:29:59Z")).toBe("pre");
    expect(day("2026-06-10T13:30:00Z")).toBe("regular");
    expect(day("2026-06-10T19:59:59Z")).toBe("regular");
    expect(day("2026-06-10T20:00:00Z")).toBe("post");
    expect(day("2026-06-10T23:59:59Z")).toBe("post");
    expect(day("2026-06-11T00:00:00Z")).toBe("closed"); // 8 PM ET
  });

  it("is overnight 9 PM-4 AM ET in summer (EDT)", () => {
    expect(us("2026-06-11T00:59:59Z")).toBe("closed"); // Wed 8:59 PM
    expect(us("2026-06-11T01:00:00Z")).toBe("overnight"); // Wed 9 PM
    expect(us("2026-06-11T07:59:59Z")).toBe("overnight"); // Thu 3:59 AM
    expect(us("2026-06-11T08:00:00Z")).toBe("closed"); // Thu 4 AM, no period given
  });

  it("is overnight 9 PM-4 AM ET in winter (EST)", () => {
    expect(us("2026-12-10T01:59:59Z")).toBe("closed"); // Wed 8:59 PM
    expect(us("2026-12-10T02:00:00Z")).toBe("overnight"); // Wed 9 PM
    expect(us("2026-12-10T08:59:59Z")).toBe("overnight"); // Thu 3:59 AM
    expect(us("2026-12-10T09:00:00Z")).toBe("closed"); // Thu 4 AM
  });

  it("follows the clock on DST change Sundays", () => {
    // Sun 2026-03-08: clocks spring forward, evening is EDT.
    expect(us("2026-03-09T00:59:59Z")).toBe("closed");
    expect(us("2026-03-09T01:00:00Z")).toBe("overnight");
    // Sun 2026-11-01: clocks fall back, evening is EST.
    expect(us("2026-11-02T01:59:59Z")).toBe("closed");
    expect(us("2026-11-02T02:00:00Z")).toBe("overnight");
  });

  it("is closed over the weekend", () => {
    expect(us("2026-06-12T07:00:00Z")).toBe("overnight"); // Fri 3 AM (Thu night)
    expect(us("2026-06-13T01:00:00Z")).toBe("closed"); // Fri 9 PM
    expect(us("2026-06-13T16:00:00Z")).toBe("closed"); // Sat noon
    expect(us("2026-06-14T07:00:00Z")).toBe("closed"); // Sun 3 AM
    expect(us("2026-06-15T01:00:00Z")).toBe("overnight"); // Sun 9 PM
    expect(us("2026-06-15T07:00:00Z")).toBe("overnight"); // Mon 3 AM
  });

  it("is closed on a holiday (period points at another day)", () => {
    expect(day("2026-06-09T14:00:00Z")).toBe("closed"); // Tue 10 AM, periods are for Wed
  });

  it("has no overnight session outside US exchanges", () => {
    expect(marketSession(sec("2026-06-11T02:00:00Z"), undefined, "Asia/Tokyo")).toBe("closed");
  });
});
