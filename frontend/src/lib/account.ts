import { get, set, Action, Session, tr } from "../store";
export const base = process.env.NEXT_PUBLIC_ACCOUNT_ORIGIN;
export async function api(path: string, method = "GET", body?: unknown) {
  if (!base)
    throw new Error(
      tr("Account sync is unavailable.", "खाता सिंक उपलब्ध नहीं है।"),
    );
  const response = await fetch(base + "/api/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + get().token,
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const data = await response.json();
    throw Error(
      typeof data.detail === "string"
        ? data.detail
        : tr("Check your entries and try again.", "जानकारी जाँचें।"),
    );
  }
  return response.json();
}
export function loadGuest() {
  try {
    const { sessions = [], actions = [] } = JSON.parse(
      localStorage.getItem("journey") || "{}",
    );
    set({ sessions, actions, email: "", token: "", refresh: "" });
  } catch {
    set({ sessions: [], actions: [], email: "", token: "", refresh: "" });
  }
}
export async function sync() {
  const token = get().token;
  const [sessions, actions] = await Promise.all([
    api("sessions"),
    api("commitments"),
  ]);
  if (get().token === token) set({ sessions, actions });
}
function fail() {
  alert(
    tr(
      "Could not sync. Sign in again or check your connection.",
      "सिंक नहीं हुआ। दोबारा लॉग इन करें।",
    ),
  );
}
export function save(
  type: "sessions" | "actions",
  item: Omit<Action, "id"> | Omit<Session, "id">,
) {
  if (get().token) {
    api(type === "sessions" ? type : "commitments", "POST", item)
      .then(sync)
      .catch(fail);
    return;
  }
  set({ [type]: [{ ...item, id: crypto.randomUUID() }, ...get()[type]] });
}
export async function complete(a: Action) {
  if (get().token) {
    await api("commitments/" + a.id, "PATCH", { done: !a.done })
      .then(sync)
      .catch(fail);
    return;
  }
  set({
    actions: get().actions.map((x) =>
      x.id === a.id ? { ...x, done: !x.done } : x,
    ),
  });
}
export async function clear() {
  if (!confirm(tr("Delete all session history?", "सभी सत्र हटाएँ?"))) return;
  if (get().token) {
    try {
      for (const s of get().sessions) await api("sessions/" + s.id, "DELETE");
      await sync();
    } catch {
      fail();
    }
  } else set({ sessions: [] });
}
