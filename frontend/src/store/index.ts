import { create } from "zustand";
export const places = [
  "Midnight Void",
  "Arctic Silence",
  "Golden Sunrise",
  "Rainy Window",
  "Fireplace",
  "Cosmic Silence",
];
export const modes = [
  "Touch to Melt",
  "Focus Mode",
  "Breathing Mode",
  "Sunlight Mode",
];
export type Screen =
  | "Home"
  | "Experience"
  | "Mode"
  | "Play"
  | "Finish"
  | "Journey"
  | "Settings"
  | "About"
  | "Share"
  | "Environment";
export type Session = {
  id: string;
  date: string;
  seconds: number;
  mode: number;
  env: number;
};
export type Action = { id: string; date: string; title: string; done: boolean };
export const defaults = {
  env: 0,
  minutes: 3,
  quality: 1,
  reduced: false,
  hi: false,
  messages: true,
  music: 45,
  ambient: 45,
  effects: 65,
  voice: false,
  history: true,
};
export const useApp = create(() => ({
  ...defaults,
  screen: "Home" as Screen,
  mode: 0,
  thought: "",
  progress: 0,
  playing: false,
  heat: 0.5,
  sound: false,
  sessions: [] as Session[],
  actions: [] as Action[],
  email: "",
  token: "",
  refresh: "",
}));
export const set = useApp.setState;
export const get = useApp.getState;
export const pointer = { x: 0, y: 0, down: false };
export function tr(en: string, hi: string) {
  return get().hi ? hi : en;
}
export function environment(i: number) {
  return tr(
    places[i],
    [
      "मध्यरात्रि",
      "बर्फ़ीली शांति",
      "सुनहरा सवेरा",
      "बारिश की खिड़की",
      "अंगीठी",
      "ब्रह्मांड की शांति",
    ][i],
  );
}
export function modeName(i: number) {
  return tr(modes[i], ["छूकर पिघलाएँ", "एकाग्रता", "श्वास", "धूप"][i]);
}
export function go(screen: Screen) {
  pointer.down = false;
  set({
    screen,
    playing: false,
    progress: 0,
    thought: screen !== "Share" ? "" : get().thought,
  });
}
export function fullscreen() {
  (document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.()
  )?.catch(() => {});
}
