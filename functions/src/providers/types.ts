import { AthState } from "../lib/drawdown";
import { MarketSession } from "../lib/time";

export interface ProviderQuote {
  symbol: string;
  name: string;
  currency: string;
  exchange: string;
  instrumentType: string;
  timezone: string;
  /** Live price: extended/overnight when trading, else the regular close. */
  price: number;
  /** Regular-session price (frozen at the 4 PM close outside regular hours). */
  regularClosePrice: number;
  session: MarketSession;
  /** Live price vs regularClosePrice, percent; null when they are equal. */
  overnightChangePct: number | null;
  previousClose: number | null;
  /** Epoch seconds of the last trade / price update. */
  marketTime: number;
  sessionOpen: boolean;
  /** ATH over the bars returned (full history or just the recent window). */
  ath: AthState;
}

export interface SymbolMatch {
  symbol: string;
  name: string;
  type: string;
  exchange: string;
}

export interface PriceProvider {
  readonly name: string;
  /**
   * Latest quote. With `fullHistory` the ATH covers the instrument's entire
   * daily history; otherwise only the last few sessions.
   */
  getQuote(symbol: string, opts: { fullHistory: boolean }): Promise<ProviderQuote>;
  search(query: string): Promise<SymbolMatch[]>;
}
