"use client";
import dynamic from "next/dynamic";
import { Component, ReactNode, useEffect, useState } from "react";
import {
  ArrowRight,
  Menu,
  X,
  Maximize,
  Minimize,
  MountainSnow,
  ChevronUp,
  Mouse,
  AudioLines,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import {
  go,
  fullscreen,
  get,
  set,
  useApp,
  Screen,
  environment,
  tr,
  pointer,
} from "../store";
import Experience from "../components/experience/Experience";
import Panels from "../components/Panels";
import { useSystem } from "../hooks/system";
const World = dynamic(() => import("../components/three/World"), {
  ssr: false,
  loading: () => <div className="loader" />,
});
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <Fallback /> : this.props.children;
  }
}
function Fallback() {
  const p = useApp((s) => s.progress);
  return (
    <div
      className="fallback"
      style={{
        clipPath: "inset(" + p * 100 + "% 0 0 round " + (10 + p * 40) + "%)",
      }}
    />
  );
}
const nav: Screen[] = ["Home", "Experience", "Journey", "Settings", "About"];
export default function Page() {
  const screen = useApp((s) => s.screen),
    sound = useApp((s) => s.sound),
    reduced = useApp((s) => s.reduced),
    env = useApp((s) => s.env),
    mode = useApp((s) => s.mode),
    heat = useApp((s) => s.heat),
    hi = useApp((s) => s.hi);
  const [menu, toggle] = useState(false),
    [full, expand] = useState(false),
    [gpu, enable] = useState<boolean | null>(null);
  useSystem();
  useEffect(() => {
    enable(!!document.createElement("canvas").getContext("webgl2"));
    const change = () => expand(!!document.fullscreenElement);
    const move = (e: PointerEvent) => {
      const glow = document.getElementById("glow")!;
      if (get().reduced && get().screen !== "Play") return;
      glow.style.transform =
        "translate(" + e.clientX + "px," + e.clientY + "px)";
      pointer.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.y = 1 - (e.clientY / innerHeight) * 2;
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        toggle(false);
        if (get().screen === "Play") set({ playing: false });
        else go("Home");
      }
    };
    addEventListener("fullscreenchange", change);
    addEventListener("pointermove", move);
    addEventListener("keydown", escape);
    return () => {
      removeEventListener("pointermove", move);
      removeEventListener("fullscreenchange", change);
      removeEventListener("keydown", escape);
    };
  }, []);
  const home = screen === "Home",
    live = screen === "Play",
    end = screen === "Finish";
  return (
    <main
      lang={hi ? "hi" : "en"}
      className={screen + " env" + env + (reduced ? " still" : "")}
    >
      <div className="back" />
      <div
        className="warm"
        style={{ opacity: end ? 1 : live && mode === 3 ? heat * 0.82 : 0 }}
      />
      <div className="world">
        <Boundary>
          {gpu === null ? (
            <div className="loader" />
          ) : gpu ? (
            <World />
          ) : (
            <Fallback />
          )}
        </Boundary>
      </div>
      <div className="shade" />
      <header onClick={() => toggle(false)}>
        <button className="brand" onClick={() => go("Home")}>
          <svg
            width="39"
            height="43"
            viewBox="0 0 40 44"
            fill="none"
            stroke="#a1dfff"
            strokeWidth="1.6"
          >
            <path d="M20 2 38 12V32L20 42 2 32V12Z M2 12 20 22 38 12 M20 22V42 M11 37V17L29 7 M11 7 29 17V37 M2 12 11 27 20 32 29 27 38 12" />
          </svg>
          MELT YOUR LIMITS
        </button>
        {!live && (
          <nav className={menu ? "open" : ""}>
            {nav.map((n, i) => (
              <button
                key={n}
                aria-current={screen === n ? "page" : undefined}
                onClick={() => {
                  go(n);
                  toggle(false);
                }}
              >
                {tr(n, ["होम", "अनुभव", "यात्रा", "सेटिंग्स", "परिचय"][i])}
              </button>
            ))}
          </nav>
        )}
        <div className="flex items-center gap-3">
          <button
            aria-label={tr("Toggle sound", "ध्वनि")}
            aria-pressed={sound}
            className="audio glass"
            onClick={() => set({ sound: !sound })}
          >
            <AudioLines size={20} />
            <span>
              {sound ? tr("Sound On", "ध्वनि चालू") : tr("Sound Off", "ध्वनि बंद")}
            </span>
          </button>
          {!live && (
            <button
              className="hamb"
              aria-label="Menu"
              onClick={(e) => {
                e.stopPropagation();
                toggle(!menu);
              }}
            >
              {menu ? <X /> : <Menu />}
            </button>
          )}
        </div>
      </header>
      <AnimatePresence mode="wait">
        <motion.section
          key={screen}
          tabIndex={-1}
          aria-label={screen}
          onAnimationComplete={() => {
            const active = document.activeElement;
            if (active === document.body)
              document
                .querySelector<HTMLElement>("section")
                ?.focus({ preventScroll: true });
          }}
          initial={{ opacity: 0, y: reduced ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.28 }}
        >
          {home ? (
            <div className="hero">
              <h1>
                {hi ? (
                  <>
                    आपको क्या
                    <br />
                    <em>रोक रहा है?</em>
                  </>
                ) : (
                  <>
                    WHAT’S <br />
                    HOLDING
                    <br />
                    <em>YOU BACK?</em>
                  </>
                )}
              </h1>
              <p>
                {tr(
                  "Fear. Doubt. Regret. Let it melt.",
                  "डर। संदेह। पछतावा। पिघलने दें।",
                )}
              </p>
              <button className="primary" onClick={() => go("Experience")}>
                {tr("Begin Your Journey", "यात्रा शुरू करें")}
                <ArrowRight size={21} />
              </button>
            </div>
          ) : ["Experience", "Mode", "Play", "Finish"].includes(screen) ? (
            <Experience />
          ) : (
            <Panels />
          )}
        </motion.section>
      </AnimatePresence>
      {home && (
        <footer>
          <button className="environment" onClick={() => go("Environment")}>
            <span className="circle glass">
              <MountainSnow size={22} />
            </span>
            <span>
              <small>{tr("Environment", "वातावरण")}</small>
              {environment(env)}
            </span>
            <ChevronUp size={16} />
          </button>
          {!reduced && (
            <div className="hint">
              <Mouse size={18} />
              {tr("Move cursor to interact", "कर्सर घुमाएँ")}
            </div>
          )}
          <button
            aria-label="Fullscreen"
            className="circle glass maximize"
            onClick={fullscreen}
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
        </footer>
      )}
      <div id="glow" />
    </main>
  );
}
