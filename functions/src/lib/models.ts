import type { Timestamp } from "firebase-admin/firestore";
import type { AthBasis } from "./drawdown";
import type { LivePeak, PortfolioPosition, PortfolioSummary, ReturnHistory } from "./portfolio";
import type { MarketSession } from "./time";

/** quotes/{symbol}: written by functions only. */
export interface QuoteDoc {
  symbol: string;
  name: string;
  currency: string;
  exchange: string;
  instrumentType: string;
  timezone: string;
  /** Live price (extended/overnight when trading). Drawdowns use this. */
  price: number;
  /** Regular-session price. Missing on docs written before overnight support. */
  regularClosePrice?: number;
  session?: MarketSession;
  overnightChangePct?: number | null;
  previousClose: number | null;
  /** Regular-session day change (regularClosePrice vs previous close). */
  changePct: number | null;
  marketTime: Timestamp;
  sessionOpen: boolean;
  athIntraday: number | null;
  athIntradayDate: Timestamp | null;
  athClose: number | null;
  athCloseDate: Timestamp | null;
  drawdownIntradayPct: number | null;
  drawdownClosePct: number | null;
  provider: string;
  historyRefreshedAt: Timestamp;
  updatedAt: Timestamp;
  error: string | null;
}

/** users/{uid} */
export interface UserDoc {
  email?: string | null;
  displayName?: string | null;
  athBasis?: AthBasis;
  notifyEmail?: boolean;
  notifyTelegram?: boolean;
  alertEmail?: string | null;
  telegramChatId?: number | null;
  telegramUsername?: string | null;
  telegramLinkCode?: string | null;
  /** Percentage points a drawdown must recover past a threshold before it can alert again. */
  rearmGapPct?: number;
  /** Time in summaryTimeZone to send the daily summary (minute in 5-minute steps). */
  summaryHour?: number;
  summaryMinute?: number;
  summaryTimeZone?: string;
  /** Days of the week (0 = Sunday ... 6 = Saturday) to send the daily summary; every day when not set. */
  summaryDays?: number[];
}

/** watchlists/{wid} */
export interface WatchlistDoc {
  ownerId: string;
  name: string;
  isPublic: boolean;
  sharedWith: string[];
  /** Send the owner a Telegram summary of this list every morning. */
  dailySummary?: boolean;
}

/**
 * portfolios/{uid}: the user's brokerage portfolio, pushed through the MCP
 * `save_portfolio_snapshot` tool. Functions write everything except the
 * alert fields, which the owner may change.
 */
export interface PortfolioDoc {
  ownerId: string;
  broker: string;
  baseCurrency: string;
  syncedAt: Timestamp;
  summary: PortfolioSummary;
  positions: PortfolioPosition[];
  history: ReturnHistory;
  /** Highest live return index seen between snapshots (written by the refresh job). */
  livePeak?: LivePeak | null;
  /** Drawdown-from-peak alerts on the return index. */
  thresholds?: number[];
  alertsEnabled?: boolean;
  alertState?: Record<string, boolean>;
}

/** watchlists/{wid}/items/{symbol} */
export interface ItemDoc {
  symbol: string;
  ownerId: string;
  thresholds: number[];
  alertsEnabled: boolean;
  alertState?: Record<string, boolean>;
  note?: string;
  /** Use the live extended/overnight price for this item (default true). */
  overnightPrice?: boolean;
}
