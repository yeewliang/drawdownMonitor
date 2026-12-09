import type { Timestamp } from "firebase-admin/firestore";
import type { AthBasis } from "./drawdown";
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
