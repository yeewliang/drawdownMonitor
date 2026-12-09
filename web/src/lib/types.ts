import type { Timestamp } from "firebase/firestore";

export type AthBasis = "close" | "intraday";

export interface Quote {
  symbol: string;
  name?: string;
  currency?: string;
  exchange?: string;
  instrumentType?: string;
  /** Live price, including extended/overnight trading. */
  price?: number;
  regularClosePrice?: number;
  session?: "regular" | "pre" | "post" | "overnight" | "closed";
  overnightChangePct?: number | null;
  changePct?: number | null;
  marketTime?: Timestamp;
  sessionOpen?: boolean;
  athIntraday?: number | null;
  athIntradayDate?: Timestamp | null;
  athClose?: number | null;
  athCloseDate?: Timestamp | null;
  drawdownIntradayPct?: number | null;
  drawdownClosePct?: number | null;
  updatedAt?: Timestamp;
  error?: string | null;
}

export interface UserProfile {
  email?: string | null;
  displayName?: string | null;
  athBasis?: AthBasis;
  notifyEmail?: boolean;
  notifyTelegram?: boolean;
  alertEmail?: string | null;
  telegramChatId?: number | null;
  telegramUsername?: string | null;
  telegramLinkCode?: string | null;
  rearmGapPct?: number;
  summaryHour?: number;
  summaryMinute?: number;
  summaryTimeZone?: string;
}

export interface Watchlist {
  id: string;
  ownerId: string;
  ownerName?: string;
  name: string;
  isPublic: boolean;
  sharedWith: string[];
  dailySummary?: boolean;
  createdAt?: Timestamp;
}

export interface WatchItem {
  id: string;
  symbol: string;
  ownerId: string;
  thresholds: number[];
  alertsEnabled: boolean;
  alertState?: Record<string, boolean>;
  note?: string;
  /** Use the live extended/overnight price (default true). */
  overnightPrice?: boolean;
  addedAt?: Timestamp;
}

export interface SymbolMatch {
  symbol: string;
  name: string;
  type: string;
  exchange: string;
}
