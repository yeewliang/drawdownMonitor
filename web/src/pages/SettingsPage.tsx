import { useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import McpAccess from "../components/McpAccess";
import { createTelegramLink, sendTestAlert, unlinkTelegram, updateUserProfile } from "../lib/api";
import { TELEGRAM_BOT_USERNAME } from "../lib/firebase";
import { isEmail, summaryTime } from "../lib/format";

const browserTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
// Shown Monday first; values are 0 = Sunday ... 6 = Saturday.
const DAY_OPTIONS: [number, string][] = [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [0, "Sun"]];

export default function SettingsPage() {
  const { user, profile } = useAuth();
  const uid = user!.uid;
  const [alertEmail, setAlertEmail] = useState(profile?.alertEmail ?? "");
  const [emailMsg, setEmailMsg] = useState<string | null>(null);
  const [testMsg, setTestMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const linked = !!profile?.telegramChatId;

  async function saveAlertEmail() {
    const v = alertEmail.trim().toLowerCase();
    if (v && !isEmail(v)) return setEmailMsg("Enter a valid email address.");
    await updateUserProfile(uid, { alertEmail: v || null });
    setEmailMsg("Saved.");
  }

  async function connectTelegram() {
    // Open the window synchronously so popup blockers allow it, then point it at the deep link.
    const win = window.open("", "_blank");
    const url = await createTelegramLink(uid, TELEGRAM_BOT_USERNAME);
    if (win) win.location.href = url;
    else window.location.href = url;
  }

  async function test() {
    setBusy(true);
    setTestMsg(null);
    try {
      const r = await sendTestAlert();
      setTestMsg(`Email: ${r.email}, Telegram: ${r.telegram}`);
    } catch (e) {
      setTestMsg(e instanceof Error ? e.message : "Failed to send test alert.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack-lg narrow">
      <h2>Settings</h2>

      <section className="card stack">
        <h3>Drawdown basis</h3>
        <p className="muted">Which all-time high to measure drawdown from. Indexes are usually quoted against the record close.</p>
        <label className="radio">
          <input type="radio" checked={(profile?.athBasis ?? "close") === "close"} onChange={() => updateUserProfile(uid, { athBasis: "close" })} />
          Closing ATH (highest daily close)
        </label>
        <label className="radio">
          <input type="radio" checked={profile?.athBasis === "intraday"} onChange={() => updateUserProfile(uid, { athBasis: "intraday" })} />
          Intraday ATH (highest traded price)
        </label>
      </section>

      <section className="card stack">
        <h3>Alert re-arm gap</h3>
        <p className="muted">
          After an alert fires, the drawdown must recover this many percentage points past the threshold before it can alert again
          (e.g. with 0.2, a -10% alert re-arms below -9.8%). Use 0 to alert on every crossing.
        </p>
        <label className="row">
          <input
            type="number"
            min={0}
            max={10}
            step={0.1}
            key={profile?.rearmGapPct ?? 0.2}
            defaultValue={profile?.rearmGapPct ?? 0.2}
            onBlur={(e) => {
              const v = e.target.valueAsNumber;
              if (Number.isFinite(v) && v >= 0 && v <= 10) updateUserProfile(uid, { rearmGapPct: v });
              else e.target.value = String(profile?.rearmGapPct ?? 0.2);
            }}
            style={{ width: "6rem" }}
          />
          <span className="muted small-text">percentage points (0–10)</span>
        </label>
      </section>

      <section className="card stack">
        <h3>Email alerts</h3>
        <label className="toggle">
          <input type="checkbox" checked={profile?.notifyEmail !== false} onChange={(e) => updateUserProfile(uid, { notifyEmail: e.target.checked })} />
          Send alerts by email
        </label>
        <label>
          Send to (leave blank to use {user?.email ?? "your account email"})
          <div className="row">
            <input type="email" value={alertEmail} onChange={(e) => { setAlertEmail(e.target.value); setEmailMsg(null); }} placeholder={user?.email ?? ""} />
            <button className="btn" onClick={saveAlertEmail}>Save</button>
          </div>
        </label>
        {emailMsg && <div className="muted small-text">{emailMsg}</div>}
      </section>

      <section className="card stack">
        <h3>Telegram alerts</h3>
        {linked ? (
          <>
            <p>
              Connected{profile?.telegramUsername ? <> as <b>@{profile.telegramUsername}</b></> : null}. Send <code>/status</code> to the bot any time for current drawdowns.
            </p>
            <label className="toggle">
              <input type="checkbox" checked={profile?.notifyTelegram !== false} onChange={(e) => updateUserProfile(uid, { notifyTelegram: e.target.checked })} />
              Send alerts on Telegram
            </label>
            <label>
              Daily summary time (for watchlists with <i>Daily Telegram summary</i> on)
              <div className="row">
                <input
                  type="time"
                  step={300}
                  value={summaryTime(profile)}
                  onChange={(e) => {
                    const [h, m] = e.target.value.split(":").map(Number);
                    if (Number.isNaN(h) || Number.isNaN(m)) return;
                    updateUserProfile(uid, { summaryHour: h, summaryMinute: m - (m % 5), summaryTimeZone: browserTimeZone });
                  }}
                />
                <span className="muted small-text">{profile?.summaryTimeZone ?? "Asia/Singapore"} · 5-minute steps</span>
              </div>
            </label>
            <div>
              Daily summary days
              <div className="row">
                {DAY_OPTIONS.map(([d, label]) => {
                  const days = profile?.summaryDays ?? ALL_DAYS;
                  return (
                    <label key={d} className="toggle">
                      <input
                        type="checkbox"
                        checked={days.includes(d)}
                        onChange={(e) => {
                          const next = e.target.checked ? [...days, d] : days.filter((x) => x !== d);
                          updateUserProfile(uid, { summaryDays: [...new Set(next)].sort((a, b) => a - b) });
                        }}
                      />
                      {label}
                    </label>
                  );
                })}
              </div>
            </div>
            <div>
              <button className="btn danger" onClick={() => unlinkTelegram()}>Disconnect Telegram</button>
            </div>
          </>
        ) : TELEGRAM_BOT_USERNAME ? (
          <>
            <p className="muted">Opens Telegram and links the chat to your account when you press <b>Start</b>.</p>
            <div>
              <button className="btn primary" onClick={connectTelegram}>Connect Telegram</button>
            </div>
          </>
        ) : (
          <p className="muted">Telegram is not configured for this deployment (set VITE_TELEGRAM_BOT_USERNAME).</p>
        )}
      </section>

      <McpAccess />

      <section className="card stack">
        <h3>Test</h3>
        <p className="muted">Send a sample alert to every enabled channel.</p>
        <div>
          <button className="btn" disabled={busy} onClick={test}>{busy ? "Sending…" : "Send test alert"}</button>
        </div>
        {testMsg && <div className="muted small-text">{testMsg}</div>}
      </section>
    </div>
  );
}
