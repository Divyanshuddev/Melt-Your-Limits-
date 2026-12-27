import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { get, useApp, set, environment, places, tr, modeName } from "../store";
import { Duration } from "./experience/Experience";
import { go, fullscreen } from "../store";
import { api, base, clear, complete, loadGuest, sync } from "../lib/account";
import { musicFile } from "../hooks/system";
import Share from "./Share";

function Account() {
  const { email } = useApp();
  const [signup, register] = useState(false),
    [error, report] = useState(""),
    [busy, wait] = useState(false);
  if (email)
    return (
      <div className="row">
        {email}
        <button className="secondary" onClick={loadGuest}>
          {tr("Sign out", "लॉग आउट")}
        </button>
        <button
          onClick={async () => {
            if (
              confirm(
                tr(
                  "Delete account and all cloud data?",
                  "खाता और उसके सभी रिकॉर्ड हटाएँ?",
                ),
              )
            ) {
              try {
                await api("users/me", "DELETE");
                loadGuest();
              } catch {
                alert(tr("Sign in again", "फिर लॉग इन करें"));
              }
            }
          }}
        >
          {tr("Delete account", "खाता हटाएँ")}
        </button>
      </div>
    );
  return (
    <details>
      <summary>
        {tr("Sign in or register to sync", "सिंक के लिए लॉग इन या पंजीकरण करें")}
      </summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget));
          wait(true);
          report("");
          try {
            const res = await api(
              "auth/" + (signup ? "register" : "login"),
              "POST",
              data,
            );
            set({
              token: res.access_token,
              refresh: res.refresh_token,
              email: res.email,
              sessions: [],
              actions: [],
            });
            await sync();
          } catch (e) {
            loadGuest();
            report(e instanceof Error ? e.message : "Error");
          } finally {
            wait(false);
          }
        }}
      >
        <p>
          {tr(
            "Guest history stays on this device. Sign in to use your separate cloud history.",
            "अतिथि रिकॉर्ड यहीं रहेंगे। खाते का इतिहास अलग होगा।",
          )}
        </p>
        <input
          required
          type="email"
          name="email"
          placeholder={tr("Email", "ईमेल")}
        />
        <input
          required
          name="password"
          type="password"
          minLength={10}
          maxLength={128}
          placeholder={tr(
            "Password (10+ characters)",
            "पासवर्ड (कम से कम 10 अक्षर)",
          )}
        />
        <div role="alert">{error}</div>
        <div className="row">
          <button className="primary" disabled={busy}>
            {busy
              ? "…"
              : signup
                ? tr("Register", "पंजीकरण")
                : tr("Sign in", "लॉग इन")}
          </button>
          <button type="button" onClick={() => register(!signup)}>
            {signup
              ? tr("Use existing account", "लॉग इन")
              : tr("Create account", "खाता बनाएँ")}
          </button>
        </div>
      </form>
    </details>
  );
}

function Journey() {
  const { sessions, actions, hi } = useApp();
  const [offset, change] = useState(0);
  const now = new Date(),
    month = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const locale = hi ? "hi-IN" : "en-US";
  const date = (value: string | Date) =>
    new Date(value).toLocaleDateString(locale);
  const days = new Set(sessions.map((s) => date(s.date)));
  const favorite = places.map(
    (_, i) => sessions.filter((s) => s.env === i).length,
  );
  const focus = sessions.reduce(
    (n, s) => n + (s.mode === 1 ? s.seconds : 0),
    0,
  );
  return (
    <div className="panel">
      <h2>{tr("Your journey", "आपकी यात्रा")}</h2>
      {base ? (
        <Account />
      ) : (
        <p>
          {tr(
            "Guest mode · Your journey stays in this browser.",
            "अतिथि मोड · आपकी यात्रा इसी ब्राउज़र में रहती है।",
          )}
        </p>
      )}
      <div className="stats">
        {[
          tr("Sessions", "सत्र"),
          tr("Focus minutes", "एकाग्रता के मिनट"),
          tr("Actions completed", "पूरे हुए काम"),
          tr("Favorite environment", "पसंदीदा वातावरण"),
        ].map((label, i) => (
          <div key={label}>
            <small>{label}</small>
            {
              [
                sessions.length,
                Math.round(focus / 60),
                actions.filter((a) => a.done).length,
                sessions.length
                  ? environment(favorite.indexOf(Math.max(...favorite)))
                  : "—",
              ][i]
            }
          </div>
        ))}
      </div>
      <h3>
        {sessions.length
          ? [1, 5, 10, 25, 50, 100].filter((x) => sessions.length >= x).pop() +
            " " +
            tr("session milestone reached", "सत्र का पड़ाव पूरा")
          : tr(
              "Your first session will appear here.",
              "आपका पहला सत्र यहाँ दिखेगा।",
            )}
      </h3>
      <div className="row">
        <button aria-label="Previous month" onClick={() => change(offset - 1)}>
          <ChevronLeft />
        </button>
        {month.toLocaleString(locale, { month: "long", year: "numeric" })}
        <button aria-label="Next month" onClick={() => change(offset + 1)}>
          <ChevronRight />
        </button>
      </div>
      <div className="calendar">
        {(hi ? "र सो मं बु गु शु श" : "S M T W T F S").split(" ").map((s, i) => (
          <span key={i}>{s}</span>
        ))}
        {Array.from(
          {
            length: new Date(
              month.getFullYear(),
              month.getMonth() + 1,
              0,
            ).getDate(),
          },
          (_, i) => {
            const d = new Date(month.getFullYear(), month.getMonth(), i + 1);
            return (
              <span
                key={i}
                style={{
                  gridColumnStart: i === 0 ? month.getDay() + 1 : undefined,
                }}
                className={days.has(date(d)) ? "marked" : ""}
              >
                {i + 1}
              </span>
            );
          },
        )}
      </div>
      {actions.length > 0 && <h3>{tr("Daily commitments", "दैनिक संकल्प")}</h3>}
      {actions.map((a) => (
        <label className="line" key={a.id}>
          <input
            type="checkbox"
            checked={a.done}
            onChange={() => complete(a)}
          />
          <span style={{ textDecoration: a.done ? "line-through" : "" }}>
            {a.title}
          </span>
          <small>{date(a.date)}</small>
        </label>
      ))}
      {!!sessions.length && (
        <details>
          <summary>{tr("Session history", "सत्र का इतिहास")}</summary>
          {sessions.map((s) => (
            <div key={s.id} className="line">
              {date(s.date)} · {modeName(s.mode)} · {environment(s.env)} ·{" "}
              {s.seconds}s
            </div>
          ))}
        </details>
      )}
      <button className="primary" onClick={() => go("Experience")}>
        {tr("Begin Your Journey", "यात्रा शुरू करें")}
      </button>
    </div>
  );
}
function Environments() {
  const env = useApp((s) => s.env);
  return (
    <div className="choices">
      {places.map((n, i) => (
        <button
          key={n}
          className={"scene secondary " + (i === env ? "selected" : "")}
          style={{
            backgroundImage:
              "linear-gradient(#04112538,#010714bb),url(/textures/" +
              (i || "void") +
              ".webp)",
          }}
          onClick={() => {
            set({ env: i });
            if (get().screen === "Environment") go("Home");
          }}
        >
          {environment(i)}
        </button>
      ))}
    </div>
  );
}
export default function Panels() {
  const s = useApp();
  if (s.screen === "Share") return <Share />;
  if (s.screen === "Journey") return <Journey />;
  if (s.screen === "About")
    return (
      <div className="panel">
        <small>Melt Your Limits</small>
        <h2>
          {tr(
            "Everything holding you back can melt away.",
            "आपको रोकने वाली हर बात पिघल सकती है।",
          )}
        </h2>
        <p>
          {tr(
            "Give a thought a name. Freeze it in ice, then watch it turn to water through touch, focus, breath or sunlight. Leave with one small step you can take today.",
            "अपने विचार को एक नाम दें। उसे बर्फ़ में जमाएँ और स्पर्श, ध्यान, साँस या धूप से पिघलाएँ। आज के लिए एक छोटा कदम चुनें।",
          )}
        </p>
        <button className="primary" onClick={() => go("Experience")}>
          {tr("Begin Your Journey", "यात्रा शुरू करें")}
        </button>
      </div>
    );
  if (s.screen === "Environment")
    return (
      <div className="panel">
        <h2>{tr("Choose your environment", "वातावरण चुनें")}</h2>
        <Environments />
      </div>
    );
  return (
    <div className="panel">
      <h2>{tr("Settings", "सेटिंग्स")}</h2>
      <label className="line">
        {tr("Language", "भाषा")}
        <select value={+s.hi} onChange={(e) => set({ hi: !!+e.target.value })}>
          <option value="0">English</option>
          <option value="1">हिन्दी</option>
        </select>
      </label>
      <Environments />
      <label className="line">
        {tr("Graphics", "ग्राफ़िक्स")}
        <select
          value={s.quality}
          onChange={(e) => set({ quality: +e.target.value })}
        >
          {(s.hi
            ? ["कम", "मध्यम", "उच्च", "अति उच्च"]
            : ["Low", "Medium", "High", "Ultra"]
          ).map((x, i) => (
            <option key={x} value={i}>
              {x}
            </option>
          ))}
        </select>
      </label>
      <label className="line">
        {tr("Focus duration", "अवधि")}
        <Duration />
      </label>
      {(["sound", "voice", "messages", "reduced", "history"] as const).map(
        (k, i) => (
          <label key={k} className="line">
            {
              (s.hi
                ? [
                    "ध्वनि",
                    "आवाज़ में मार्गदर्शन",
                    "प्रेरक संदेश",
                    "गति घटाएँ",
                    "सत्र इतिहास सहेजें",
                  ]
                : [
                    "Sound",
                    "Narration",
                    "Motivational messages",
                    "Reduced motion",
                    "Save session history",
                  ])[i]
            }
            <input
              type="checkbox"
              checked={s[k]}
              onChange={() => set({ [k]: !s[k] })}
            />
          </label>
        ),
      )}
      {(["ambient", "effects", "music"] as const).map((k, i) => (
        <label className="line" key={k}>
          {
            (s.hi
              ? ["वातावरण", "ध्वनि प्रभाव", "संगीत"]
              : ["Environment audio", "Sound effects", "Music"])[i]
          }
          <input
            type="range"
            value={s[k]}
            onChange={(e) => set({ [k]: +e.target.value })}
          />
        </label>
      ))}
      <label>
        {tr("Choose background music from this device", "संगीत चुनें")}
        <input
          type="file"
          accept="audio/*"
          onChange={(e) => {
            if (e.target.files?.[0]) musicFile(e.target.files[0]);
          }}
        />
      </label>
      <div className="row">
        <button className="secondary" onClick={fullscreen}>
          {tr("Fullscreen", "पूर्ण स्क्रीन")}
        </button>
        <button className="secondary" onClick={clear}>
          {tr("Delete session history", "इतिहास हटाएँ")}
        </button>
      </div>
    </div>
  );
}
