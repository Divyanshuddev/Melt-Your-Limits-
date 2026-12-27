import { useState, useEffect } from "react";
import {
  ArrowRight,
  Hand,
  Timer,
  Wind,
  Sun,
  Pause,
  Play,
  X,
  LockKeyhole,
} from "lucide-react";
import { motion } from "framer-motion";
import { go } from "../../store";
import { useApp, get, set, tr, modeName, pointer } from "../../store";
import { save } from "../../lib/account";

const ideas = [
  "Fear of failure",
  "Self-doubt",
  "Procrastination",
  "Overthinking",
  "Lack of confidence",
  "Past mistakes",
  "Negative thoughts",
  "Stress",
];
const hindi = [
  "असफलता का डर",
  "आत्म-संदेह",
  "टालमटोल",
  "ज़्यादा सोचना",
  "आत्मविश्वास की कमी",
  "पुरानी गलतियाँ",
  "नकारात्मक विचार",
  "तनाव",
];
export const quotes = [
  "Every change begins with a decision.",
  "You are more capable than your doubts suggest.",
  "Progress matters more than perfection.",
  "Your past does not define your future.",
  "Now take the first step.",
];
const translations = [
  "हर बदलाव एक निर्णय से शुरू होता है।",
  "आपके संदेह से अधिक है आपकी क्षमता।",
  "पूर्णता से ज़्यादा ज़रूरी है प्रगति।",
  "आपका अतीत आपका भविष्य तय नहीं करता।",
  "अब पहला कदम उठाएँ।",
];
export function Duration() {
  const minutes = useApp((s) => s.minutes);
  return (
    <select
      aria-label="Session duration"
      value={minutes}
      onChange={(e) => set({ minutes: +e.target.value })}
    >
      {[1, 3, 5, 10, 15].map((m) => (
        <option key={m} value={m}>
          {m} {tr("min", "मिनट")}
        </option>
      ))}
    </select>
  );
}
export default function Experience() {
  const screen = useApp((s) => s.screen),
    thought = useApp((s) => s.thought),
    mode = useApp((s) => s.mode),
    hi = useApp((s) => s.hi);
  const [action, write] = useState("");
  if (screen === "Play") return <Session />;
  if (screen === "Finish")
    return (
      <div className="panel">
        <small>{tr(quotes[4], translations[4])}</small>
        <h2>{tr("YOU ARE NOT FROZEN ANYMORE.", "अब आप आज़ाद हैं।")}</h2>
        <p>
          {tr(
            "One small action can change what happens next.",
            "एक छोटा कदम आगे की कहानी बदल सकता है।",
          )}
        </p>
        <label>
          {tr(
            "What is one thing you can do today to move forward?",
            "आगे बढ़ने के लिए आज आप क्या कर सकते हैं?",
          )}
          <input
            placeholder={tr("My next step…", "मेरा अगला कदम…")}
            maxLength={180}
            value={action}
            onChange={(e) => write(e.target.value)}
          />
        </label>
        <div className="row">
          <button
            className="primary"
            onClick={() => {
              if (action.trim()) {
                save("actions", {
                  date: new Date().toISOString(),
                  title: action.trim(),
                  done: false,
                });
                go("Journey");
              } else go("Home");
            }}
          >
            {action.trim()
              ? tr("Save action", "सहेजें")
              : tr("Finish", "समाप्त करें")}
          </button>
          <button className="secondary" onClick={() => go("Share")}>
            {tr("Create card", "कार्ड बनाएँ")}
          </button>
        </div>
        <div className="row">
          <button onClick={() => go("Experience")}>
            {tr("Restart", "फिर शुरू करें")}
          </button>
          <button onClick={() => go("Environment")}>
            {tr("Change environment", "वातावरण बदलें")}
          </button>
        </div>
      </div>
    );
  if (screen === "Mode")
    return (
      <div className="panel">
        <small>{tr("Your experience", "आपका अनुभव")}</small>
        <h2>{tr("Choose how to melt", "कैसे पिघलाएँ?")}</h2>
        <div className="choices">
          {[Hand, Timer, Wind, Sun].map((Icon, i) => (
            <button
              className={"secondary " + (mode === i ? "selected" : "")}
              key={i}
              onClick={() => set({ mode: i })}
            >
              <Icon size={18} />
              {modeName(i)}
            </button>
          ))}
        </div>
        {mode === 1 && <Duration />}
        <button
          className="primary"
          onClick={() =>
            set({ playing: true, progress: 0, screen: "Play", heat: 0.5 })
          }
        >
          {tr("Start melting", "शुरू करें")}
          <ArrowRight />
        </button>
        <button onClick={() => set({ screen: "Experience" })}>
          {tr("Back", "वापस")}
        </button>
      </div>
    );
  return (
    <div className="panel">
      <h2>
        {tr("What are you ready to let go of?", "आप क्या छोड़ने के लिए तैयार हैं?")}
      </h2>
      <div className="row">
        {(hi ? hindi : ideas).map((s) => (
          <button
            key={s}
            className={"secondary " + (thought === s ? "selected" : "")}
            onClick={() => set({ thought: s })}
          >
            {s}
          </button>
        ))}
      </div>
      <input
        aria-label="Custom thought"
        maxLength={100}
        placeholder={tr("Write a custom thought…", "अपने विचार लिखें…")}
        value={thought}
        onChange={(e) => set({ thought: e.target.value })}
      />
      <p className="row">
        <LockKeyhole size={16} />
        {tr(
          "Your thought stays private and is never saved.",
          "आपका विचार निजी है और सहेजा नहीं जाता।",
        )}
      </p>
      <button
        className="primary"
        disabled={!thought.trim()}
        onClick={() => set({ screen: "Mode" })}
      >
        {tr("Continue", "आगे बढ़ें")}
        <ArrowRight />
      </button>
    </div>
  );
}
function Session() {
  const {
    mode,
    playing,
    thought,
    heat,
    minutes,
    progress: p,
    messages,
    reduced,
    voice,
    sound,
    hi,
  } = useApp();
  const [seconds, tick] = useState(0),
    [normal, breathe] = useState(false);
  const index = Math.floor(p * 4);
  const message = tr(quotes[index], translations[index]);
  useEffect(() => {
    if (sound && voice && playing && window.speechSynthesis) {
      const speech = new SpeechSynthesisUtterance(message);
      speech.lang = hi ? "hi-IN" : "en-US";
      speechSynthesis.speak(speech);
      return () => speechSynthesis.cancel();
    }
  }, [message, sound, voice, hi, playing]);
  useEffect(() => {
    let last = performance.now(),
      elapsed = 0;
    function stop() {
      pointer.down = false;
      if (document.hidden) set({ playing: false });
    }
    document.addEventListener("visibilitychange", stop);
    let finishAt = 0;
    const id = setInterval(() => {
      const now = performance.now(),
        dt = (now - last) / 1000;
      last = now;
      const s = get();
      if (!s.playing || s.screen !== "Play") return;
      if (s.progress >= 1) {
        if (!finishAt) finishAt = now;
        if (now - finishAt < 1100) return;
        if (s.history)
          save("sessions", {
            date: new Date().toISOString(),
            seconds: Math.round(elapsed),
            mode: s.mode,
            env: s.env,
          });
        set({ playing: false, screen: "Finish" });
        return;
      }
      elapsed += dt;
      tick(elapsed);
      const rate = [
        pointer.down ? 1 / 16 : 0,
        1 / (60 * s.minutes),
        (1 - 0.7 * Math.sin((elapsed * Math.PI) / 4)) / 40,
        s.heat ** 2 / 13,
      ][s.mode];
      set({ progress: Math.min(1, s.progress + rate * dt) });
    }, 50);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", stop);
      pointer.down = false;
    };
  }, []);
  const left = Math.ceil(minutes * 60 * (1 - p));
  const phase = seconds % 8;
  const hint = [
    tr("Press and hold the ice", "बर्फ़ दबाकर रखें"),
    Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"),
    normal
      ? tr("Breathe naturally", "स्वाभाविक साँस लें")
      : phase < 4
        ? tr("Breathe in", "साँस लें")
        : tr("Breathe out", "साँस छोड़ें"),
    tr("Move the sun closer", "धूप पास लाएँ"),
  ][mode];
  return (
    <>
      <div className="guide">
        <small>
          {modeName(mode)} · {Math.floor(p * 100)}%
        </small>
        {messages && (
          <motion.p
            key={message}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            aria-live="polite"
          >
            {message}
          </motion.p>
        )}
      </div>
      {mode === 2 && !normal && (
        <div
          className="breath"
          style={{
            scale: reduced ? 1 : 1 - 0.13 * Math.cos((phase * Math.PI) / 4),
          }}
        />
      )}
      <button
        className="target"
        aria-label={hint}
        disabled={mode !== 0 || !playing}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pointer.down = true;
          pointer.x = (e.clientX / innerWidth) * 2 - 1;
          pointer.y = 1 - (e.clientY / innerHeight) * 2;
        }}
        onLostPointerCapture={() => (pointer.down = false)}
        onBlur={() => (pointer.down = false)}
        onKeyDown={(e) => {
          if ([" ", "Enter"].includes(e.key)) pointer.down = true;
        }}
        onKeyUp={() => (pointer.down = false)}
      >
        <motion.span
          initial={{ scale: reduced ? 1 : 2, opacity: 0 }}
          animate={{ scale: 1, opacity: Math.max(0, 1 - p ** 2) }}
          style={{
            top: 42 + 52 * (1 - (1 - p) ** 1.16) + "%",
            fontSize:
              thought.length > 35 ? "clamp(14px,1.7vw,24px)" : undefined,
            filter: "blur(" + p ** 5 * 9 + "px)",
          }}
        >
          {thought}
        </motion.span>
      </button>
      <div className="controls">
        <p>{playing ? hint : tr("Paused", "रुका हुआ")}</p>
        {mode === 3 && (
          <label className="row">
            <Sun size={18} />
            <input
              aria-label="Sunlight"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={heat}
              onChange={(e) => set({ heat: +e.target.value })}
            />
            <Sun />
          </label>
        )}
        <progress value={p} max={1} aria-label="Melt progress" />
        <div className="row">
          <button
            className="secondary"
            onClick={() => set({ playing: !playing })}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
            {playing ? tr("Pause", "रोकें") : tr("Resume", "जारी रखें")}
          </button>
          {mode === 2 && (
            <>
              <button onClick={() => breathe(!normal)}>
                {normal
                  ? tr("Guide", "मार्गदर्शन")
                  : tr("Breathe normally", "सामान्य साँस")}
              </button>
              <button onClick={() => set({ progress: 1, playing: true })}>
                {tr("Skip", "छोड़ें")}
              </button>
            </>
          )}
          <button className="secondary" onClick={() => go("Home")}>
            <X size={16} />
            {tr("Exit", "बाहर")}
          </button>
        </div>
      </div>
    </>
  );
}
