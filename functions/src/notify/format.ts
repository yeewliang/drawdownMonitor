import { escapeHtml } from "./telegram";

export interface AlertItem {
  symbol: string;
  name: string;
  watchlistId: string;
  watchlistName: string;
  threshold: number;
  drawdownPct: number;
  price: number;
  currency: string;
  ath: number;
  athDate: Date | null;
  basis: "close" | "intraday";
  /** Price is an overnight (24/5) print, not the regular close. */
  overnight?: boolean;
}

export interface FormattedAlert {
  subject: string;
  text: string;
  html: string;
  telegram: string;
}

const fmtNum = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: n >= 100 ? 2 : 4 });
const fmtPct = (n: number) => `${n.toFixed(2)}%`;
const fmtDate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "n/a");

/** Marks a ticker priced outside regular hours (pre, post, overnight); explained by OVERNIGHT_LEGEND. */
export const OVERNIGHT_MARK = "🌙";
export const OVERNIGHT_LEGEND = `${OVERNIGHT_MARK} Pre-market, after-hours or overnight price, not the 4 PM close`;
const mark = (overnight?: boolean) => (overnight ? ` ${OVERNIGHT_MARK}` : "");

/** One line of the Telegram /status and daily summary: symbol, drawdown and current price. */
export function formatStatusLine(symbol: string, drawdownPct: number, price: number, currency: string, overnight = false): string {
  const cur = currency ? ` ${escapeHtml(currency)}` : "";
  return `<code>${escapeHtml(symbol.padEnd(10))}</code> -${drawdownPct.toFixed(2)}% (${fmtNum(price)}${cur})${mark(overnight)}`;
}

export interface PortfolioAlert {
  broker: string;
  threshold: number;
  drawdownPct: number;
  peakDate: string | null;
  value: number;
  currency: string;
}

export function formatPortfolioAlert(a: PortfolioAlert, appUrl: string): FormattedAlert {
  const link = `${appUrl}/portfolio`;
  const value = `${fmtNum(a.value)} ${a.currency}`;
  const peak = a.peakDate === "live" ? "since last sync" : a.peakDate ?? "n/a";
  const subject = `Your ${a.broker} portfolio is ${fmtPct(a.drawdownPct)} below its peak`;
  const text =
    `Your ${a.broker} portfolio crossed -${a.threshold}%: it is ${fmtPct(a.drawdownPct)} below its peak (${peak}), ` +
    `measured by time-weighted return, so deposits and withdrawals do not count. Value now ${value}.\n\n` +
    `Open your portfolio: ${link}\n`;
  const html = `<div style="font-family:system-ui,sans-serif">
<h2 style="margin:0 0 12px">Portfolio drawdown alert</h2>
<p>Your ${escapeHtml(a.broker)} portfolio crossed <b>-${a.threshold}%</b>. It is <b style="color:#c0392b">${fmtPct(a.drawdownPct)}</b> below its peak (${escapeHtml(peak)}), measured by time-weighted return.</p>
<p>Value now: <b>${escapeHtml(value)}</b></p>
<p><a href="${link}">Open your portfolio</a></p>
</div>`;
  const telegram =
    `<b>📉 Portfolio drawdown alert</b>\n\n` +
    `${escapeHtml(a.broker)} portfolio is <b>-${fmtPct(a.drawdownPct)}</b> from its peak (crossed -${a.threshold}%)\n` +
    `Peak ${escapeHtml(peak)} · value ${escapeHtml(value)}\n\n` +
    `<a href="${link}">Open your portfolio</a>`;
  return { subject, text, html, telegram };
}

export function formatAlerts(alerts: AlertItem[], appUrl: string): FormattedAlert {
  const subject =
    alerts.length === 1
      ? `${alerts[0].symbol} is ${fmtPct(alerts[0].drawdownPct)} below its all-time high`
      : `${alerts.length} drawdown alerts: ${alerts.map((a) => a.symbol).join(", ")}`;

  const anyOvernight = alerts.some((a) => a.overnight);
  const line = (a: AlertItem) =>
    `${a.symbol} (${a.name}) crossed -${a.threshold}%: now ${fmtNum(a.price)} ${a.currency}${mark(a.overnight)}, ` +
    `${fmtPct(a.drawdownPct)} below ATH ${fmtNum(a.ath)} (${a.basis}, ${fmtDate(a.athDate)}) [${a.watchlistName}]`;

  const text = `${alerts.map(line).join("\n")}${anyOvernight ? `\n\n${OVERNIGHT_LEGEND}` : ""}\n\nOpen Drawdown Monitor: ${appUrl}\n`;

  const rows = alerts
    .map(
      (a) => `<tr>
  <td style="padding:6px 10px"><a href="${appUrl}/w/${encodeURIComponent(a.watchlistId)}"><b>${escapeHtml(a.symbol)}</b></a><br><small>${escapeHtml(a.name)}</small></td>
  <td style="padding:6px 10px;color:#c0392b"><b>-${fmtPct(a.drawdownPct)}</b><br><small>threshold -${a.threshold}%</small></td>
  <td style="padding:6px 10px">${fmtNum(a.price)} ${escapeHtml(a.currency)}${mark(a.overnight)}</td>
  <td style="padding:6px 10px">${fmtNum(a.ath)}<br><small>${a.basis} ATH, ${fmtDate(a.athDate)}</small></td>
  <td style="padding:6px 10px">${escapeHtml(a.watchlistName)}</td>
</tr>`,
    )
    .join("\n");
  const html = `<div style="font-family:system-ui,sans-serif">
<h2 style="margin:0 0 12px">Drawdown alert</h2>
<table style="border-collapse:collapse" border="1" cellspacing="0">
<tr><th>Symbol</th><th>Drawdown</th><th>Price</th><th>ATH</th><th>Watchlist</th></tr>
${rows}
</table>
${anyOvernight ? `<p><small>${OVERNIGHT_LEGEND}</small></p>\n` : ""}<p><a href="${appUrl}">Open Drawdown Monitor</a></p>
</div>`;

  const telegram =
    `<b>📉 Drawdown alert</b>\n\n` +
    alerts
      .map(
        (a) =>
          `<b>${escapeHtml(a.symbol)}</b> ${escapeHtml(a.name)} (${fmtNum(a.price)} ${escapeHtml(a.currency)})${mark(a.overnight)}\n` +
          `-${fmtPct(a.drawdownPct)} from ATH (crossed -${a.threshold}%)\n` +
          `ATH ${fmtNum(a.ath)} on ${fmtDate(a.athDate)}\n` +
          `<i>${escapeHtml(a.watchlistName)}</i>`,
      )
      .join("\n\n") +
    (anyOvernight ? `\n\n<i>${OVERNIGHT_LEGEND}</i>` : "") +
    `\n\n<a href="${appUrl}">Open Drawdown Monitor</a>`;

  return { subject, text, html, telegram };
}
