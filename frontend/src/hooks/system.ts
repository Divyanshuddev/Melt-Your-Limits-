import { useEffect } from "react";
import { get, set, defaults, useApp, pointer } from "../store";
import { api, loadGuest } from "../lib/account";

let track: HTMLAudioElement | undefined;
export function musicFile(file: File) {
  if (track) {
    track.pause();
    URL.revokeObjectURL(track.src);
  }
  track = new Audio(URL.createObjectURL(file));
  track.loop = true;
  track.volume = get().music / 100;
  if (get().sound) void track.play();
}
export function useSystem() {
  const refresh = useApp((s) => s.refresh);
  useEffect(() => {
    if (!refresh) return;
    const timer = setTimeout(
      async () => {
        try {
          const tokens = await api("auth/refresh", "POST", {
            refresh_token: refresh,
          });
          if (get().refresh === refresh)
            set({ token: tokens.access_token, refresh: tokens.refresh_token });
        } catch {
          if (get().refresh === refresh) {
            loadGuest();
            alert("Session expired. Please sign in again.");
          }
        }
      },
      25 * 60 * 1000,
    );
    return () => clearTimeout(timer);
  }, [refresh]);
  const sound = useApp((s) => s.sound),
    env = useApp((s) => s.env),
    music = useApp((s) => s.music);
  useEffect(() => {
    let prefs = {};
    try {
      prefs = JSON.parse(localStorage.getItem("preferences") || "{}");
    } catch {}
    set({
      quality:
        navigator.hardwareConcurrency <= 4 ? 0 : innerWidth < 800 ? 1 : 2,
      reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
      ...prefs,
    });
    loadGuest();
    return useApp.subscribe((s, prev) => {
      try {
        const keys = Object.keys(defaults) as (keyof typeof defaults)[];
        if (keys.some((k) => s[k] !== prev[k]))
          localStorage.setItem(
            "preferences",
            JSON.stringify(Object.fromEntries(keys.map((k) => [k, s[k]]))),
          );
        if (
          !s.token &&
          (s.sessions !== prev.sessions || s.actions !== prev.actions)
        )
          localStorage.setItem(
            "journey",
            JSON.stringify({ sessions: s.sessions, actions: s.actions }),
          );
      } catch {}
    });
  }, []);
  useEffect(() => {
    if (track) {
      track.volume = music / 100;
      if (sound) void track.play();
      else track.pause();
    }
  }, [music, sound]);
  useEffect(() => {
    if (!sound || !window.AudioContext) return;
    const ctx = new AudioContext();
    const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    function stream(freq: number) {
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        gain = ctx.createGain();
      source.buffer = noise;
      source.loop = true;
      filter.frequency.value = freq;
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start();
      return gain.gain;
    }
    const air = stream([160, 530, 290, 3200, 420, 95][env]),
      water = stream(1300);
    function event(crack: boolean, volume: number) {
      const t = ctx.currentTime,
        source = crack ? ctx.createBufferSource() : ctx.createOscillator();
      const pan = ctx.createStereoPanner(),
        gain = ctx.createGain();
      pan.pan.value = pointer.down ? pointer.x : Math.random() * 1.8 - 0.9;
      if (source instanceof AudioBufferSourceNode) {
        source.buffer = noise;
        source.playbackRate.value = 0.22 + Math.random() * 0.75;
      } else {
        source.frequency.value = 450 + Math.random() * 320;
        source.frequency.exponentialRampToValueAtTime(1150, t + 0.09);
      }
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(
        0.00001,
        t + (crack ? 0.064 : 0.22),
      );
      source.connect(gain).connect(pan).connect(ctx.destination);
      source.start();
      source.stop(t + 0.24);
    }
    const id = setInterval(() => {
      const { progress, playing, effects, ambient } = get();
      const t = ctx.currentTime;
      air.setTargetAtTime(
        ambient * 0.0019 * (1 + 0.34 * Math.sin(t * 0.6)),
        t,
        0.2,
      );
      water.setTargetAtTime(playing ? progress * effects * 0.001 : 0, t, 0.12);
      if (env === 4 && Math.random() < 0.28) event(true, ambient * 0.00065);
      if (env === 3 && Math.random() < 0.21) event(false, ambient * 0.00012);
      if (
        playing &&
        (progress || pointer.down) &&
        Math.random() < 0.13 + progress * 0.28
      )
        event(Math.random() > progress + 0.24, effects * 0.0013);
    }, 145);
    return () => {
      clearInterval(id);
      void ctx.close();
    };
  }, [env, sound]);
}
