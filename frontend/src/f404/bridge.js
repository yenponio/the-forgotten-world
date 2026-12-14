// Tiny store shared by the canvas engine and the React UI.
import { useSyncExternalStore } from 'react';

let state = {
  screen: 'boot', // boot | title | game | ending
  menu: null, // pause | inventory | settings | saves | ...
  hud: false,
  dialogue: null, // { who, name, style, look, text, choices }
  terminal: null, // { lines, input, red, prompt }
  card: null, // { num, title }
  prompt: null, // "E  Examine"
  objective: null,
  toasts: [],
  skiphint: false,
  ending: null,
  fade: 0,
  areaName: null,
};
const subs = new Set();

export const bridge = {
  get: () => state,
  set(patch) {
    state = { ...state, ...patch };
    subs.forEach((f) => f());
  },
  sub(f) {
    subs.add(f);
    return () => subs.delete(f);
  },
};

export const useBridge = () => useSyncExternalStore(bridge.sub, bridge.get);

let toastId = 0;
export function toast(text, kind = 'info', ms = 3600) {
  const id = ++toastId;
  bridge.set({ toasts: [...state.toasts, { id, text, kind }].slice(-4) });
  setTimeout(() => bridge.set({ toasts: state.toasts.filter((t) => t.id !== id) }), ms);
}

if (typeof window !== 'undefined') window.__bridge = bridge; // used by the automated play-test
