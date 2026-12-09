import { describe, expect, it } from "vitest";
import { parseChart } from "../src/providers/yahoo";

const base = {
  meta: {
    symbol: "^GSPC",
    currency: "USD",
    fullExchangeName: "SNP",
    instrumentType: "INDEX",
    longName: "S&P 500",
    regularMarketPrice: 95,
    regularMarketDayHigh: 96,
    regularMarketTime: 1_000_500,
    chartPreviousClose: 12,
    currentTradingPeriod: { regular: { start: 1_000_000, end: 1_023_400 } },
  },
  timestamp: [900_000, 950_000, 1_000_000],
  indicators: { quote: [{ high: [100, 99, 96], close: [98, 99.5, 95] }] },
};

describe("parseChart", () => {
  it("excludes the live session from the closing high", () => {
    const q = parseChart(structuredClone(base));
    expect(q.sessionOpen).toBe(true);
    expect(q.ath.close).toEqual({ value: 99.5, time: 950_000 });
    expect(q.ath.intraday).toEqual({ value: 100, time: 900_000 });
    expect(q.name).toBe("S&P 500");
    // Previous session close, not the chart-range previous close.
    expect(q.previousClose).toBe(99.5);
  });

  it("includes today's bar once the session has closed", () => {
    const c = structuredClone(base);
    c.meta.regularMarketTime = 1_023_400;
    c.indicators.quote[0].close[2] = 101;
    const q = parseChart(c);
    expect(q.sessionOpen).toBe(false);
    expect(q.ath.close?.value).toBe(101);
  });

  it("folds the live day high into the intraday ATH", () => {
    const c = structuredClone(base);
    c.meta.regularMarketDayHigh = 105;
    expect(parseChart(c).ath.intraday).toEqual({ value: 105, time: 1_000_500 });
  });

  it("throws when there is no price", () => {
    const c: any = structuredClone(base);
    delete c.meta.regularMarketPrice;
    expect(() => parseChart(c)).toThrow();
  });

  describe("overnight price", () => {
    const withFullday = (fulldayPrice?: number) => {
      const c: any = structuredClone(base);
      c.meta.regularMarketPrice = 649.73;
      c.meta.regularMarketDayHigh = 650;
      if (fulldayPrice !== undefined) c.meta.fulldayPrice = fulldayPrice;
      return parseChart(c);
    };

    it("uses fulldayPrice as the live price when present", () => {
      const q = withFullday(642.7);
      expect(q.price).toBe(642.7);
      expect(q.regularClosePrice).toBe(649.73);
      expect(q.overnightChangePct).toBeCloseTo(-1.082, 3);
    });

    it("falls back to regularMarketPrice when fulldayPrice is absent", () => {
      const q = withFullday();
      expect(q.price).toBe(649.73);
      expect(q.regularClosePrice).toBe(649.73);
      expect(q.overnightChangePct).toBeNull();
    });

    it("reports no overnight change when fulldayPrice equals the regular price", () => {
      expect(withFullday(649.73).overnightChangePct).toBeNull();
    });

    it("never lets an overnight print set the ATH", () => {
      const q = withFullday(9999);
      expect(q.price).toBe(9999);
      expect(q.ath.intraday?.value).toBe(650);
      expect(q.ath.close?.value).toBe(99.5);
    });
  });
});
