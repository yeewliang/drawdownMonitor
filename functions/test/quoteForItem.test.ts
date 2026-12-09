import { describe, expect, it } from "vitest";
import type { QuoteDoc } from "../src/lib/models";
import { isOvernightPrice, quoteForItem } from "../src/lib/quotes";

const q = {
  symbol: "QQQ",
  price: 642.7,
  regularClosePrice: 649.73,
  overnightChangePct: -1.082,
  athIntraday: 700,
  athClose: 680,
  drawdownIntradayPct: 8.1857,
  drawdownClosePct: 5.4853,
} as QuoteDoc;

describe("quoteForItem", () => {
  it("keeps the live price by default and when on", () => {
    expect(quoteForItem(q, {})).toBe(q);
    expect(quoteForItem(q, { overnightPrice: true })).toBe(q);
  });

  it("falls back to the regular-session price when off", () => {
    const r = quoteForItem(q, { overnightPrice: false });
    expect(r.price).toBe(649.73);
    expect(r.overnightChangePct).toBeNull();
    expect(r.drawdownIntradayPct).toBeCloseTo(7.1814, 4);
    expect(r.drawdownClosePct).toBeCloseTo(4.4515, 4);
    expect(r.athClose).toBe(680);
  });

  it("leaves old docs without regularClosePrice alone", () => {
    const old = { ...q, regularClosePrice: undefined };
    expect(quoteForItem(old, { overnightPrice: false })).toBe(old);
  });
});

describe("liveQuotes regularOnly", () => {
  it("prices at the regular close for peak tracking", async () => {
    const { liveQuotes } = await import("../src/lib/portfolioStore");
    expect(liveQuotes({ QQQ: q }).QQQ.price).toBe(642.7);
    expect(liveQuotes({ QQQ: q }, { regularOnly: true }).QQQ.price).toBe(649.73);
  });
});

describe("isOvernightPrice", () => {
  it("is true only for an overnight price that differs from the close", () => {
    expect(isOvernightPrice({ ...q, session: "overnight" })).toBe(true);
    expect(isOvernightPrice({ ...q, session: "pre" })).toBe(true);
    expect(isOvernightPrice({ ...q, session: "post" })).toBe(true);
    expect(isOvernightPrice({ ...q, session: "regular" })).toBe(false);
    expect(isOvernightPrice(quoteForItem({ ...q, session: "overnight" }, { overnightPrice: false }))).toBe(false);
  });
});
