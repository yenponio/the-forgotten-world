// Controller (Gamepad API) and touch support.
// Every screen in the game already listens for keyboard events, so controller buttons and
// on-screen touch buttons are turned into the same key presses. Screens that are only
// mouse-driven (character creator, settings, save slots, inventory) get focus navigation.
import { bridge } from './bridge.js';

// ------------------------------------------------------------------ device / layout
// layout chosen on the start screen ('pc' | 'phone'); falls back to detecting a touch screen
const LAYOUT_KEY = 'f404:layout';
export const autoTouch = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
export function getLayout() { try { return localStorage.getItem(LAYOUT_KEY); } catch { return null; } }
export const isTouch = () => {
  const l = typeof window !== 'undefined' ? getLayout() : null;
  return l === 'phone' ? true : l === 'pc' ? false : autoTouch();
};
export function setLayout(l) {
  try { localStorage.setItem(LAYOUT_KEY, l); } catch { /* private mode */ }
  setDevice(l === 'phone' ? 'touch' : 'kb');
  window.dispatchEvent(new Event('resize'));
}
export const isPortrait = () => window.innerHeight > window.innerWidth;

// last input device: 'kb' | 'pad' | 'touch' (body class drives button labels in CSS)
let device = 'kb';
function setDevice(d) {
  if (d === device) return;
  device = d;
  document.body.classList.toggle('dev-pad', d === 'pad');
  document.body.classList.toggle('dev-touch', d === 'touch');
}
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => { if (e.isTrusted) setDevice('kb'); }, true);
  window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') setDevice('touch'); }, true);
  if (isTouch()) setDevice('touch');
}

// tutorial hint for whichever device the player is using
export function controlsHint() {
  if (device === 'pad') return 'D-pad / stick to move  ·  A to interact';
  if (device === 'touch' || isTouch()) return 'D-pad to move  ·  A to interact  ·  hold B to run';
  return 'WASD / Arrows to move  ·  E to interact';
}

// ------------------------------------------------------------------ synthetic keys
const held = new Set();
export function keyDown(key, repeat = false) {
  if (!repeat) held.add(key);
  window.dispatchEvent(new KeyboardEvent('keydown', { key, repeat, bubbles: true, cancelable: true }));
}
export function keyUp(key) {
  held.delete(key);
  window.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true }));
}
export function tap(key) { keyDown(key); keyUp(key); }

// Back button: Escape closes panels, documents and terminals, but in plain gameplay
// it would open the pause menu, so it does nothing there.
export function back() {
  const ui = bridge.get();
  if (ui.screen === 'game' && !ui.menu && !ui.terminal && !ui.doc && !ui.ending && !ui.tutorial) return;
  const ae = document.activeElement;
  if (ae && ae.tagName === 'INPUT' && ae.type !== 'range') {
    // text boxes handle Escape themselves (cancel a terminal answer, leave the name box)
    ae.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    return;
  }
  tap('Escape');
}

// ------------------------------------------------------------------ on-screen letter picker
// Controllers cannot type, so text boxes (save name, terminal answers) open a picker.
const kbListeners = new Set();
let kbTarget = null;
export const padKeyboard = {
  get target() { return kbTarget; },
  open(el) { kbTarget = el; kbListeners.forEach((f) => f(el)); },
  close() { kbTarget = null; kbListeners.forEach((f) => f(null)); },
  subscribe(f) { kbListeners.add(f); return () => kbListeners.delete(f); },
  nav: null, // set by the picker component: (action) => void
};
export function typeInto(el, fn) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  let v = fn(el.value);
  if (el.maxLength > 0) v = v.slice(0, el.maxLength);
  setter.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

// ------------------------------------------------------------------ focus navigation
const FOCUSABLE = 'button:not(:disabled), input:not([type=hidden]):not(:disabled), select, [tabindex]:not([tabindex="-1"])';
const visible = (el) => el.offsetParent !== null || getComputedStyle(el).position === 'fixed';

// The top layer that needs focus navigation, or null when the screen handles arrows itself.
function navLayer() {
  const ui = bridge.get();
  if (ui.dialogue || ui.terminal || ui.doc) return null;
  const overlays = document.querySelectorAll('.f404 .overlay .mbox');
  const top = overlays[overlays.length - 1] || document.querySelector('.f404 .cc');
  if (!top || top.querySelector('.menu, [data-keys]')) return null;
  return top;
}

function moveFocus(layer, dir) {
  const items = [...layer.querySelectorAll(FOCUSABLE)].filter(visible);
  if (!items.length) return;
  const cur = document.activeElement;
  if (!layer.contains(cur) || cur === layer) { items[0].focus(); items[0].scrollIntoView?.({ block: 'nearest' }); return; }
  if (cur.type === 'range' && (dir === 'left' || dir === 'right')) {
    const step = Number(cur.step) || 0.05;
    const v = Math.min(Number(cur.max), Math.max(Number(cur.min), Number(cur.value) + (dir === 'right' ? step : -step)));
    typeInto(cur, () => String(Math.round(v * 1000) / 1000));
    return;
  }
  const a = cur.getBoundingClientRect();
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  const [vx, vy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
  let best = null, bestScore = Infinity;
  for (const el of items) {
    if (el === cur) continue;
    const b = el.getBoundingClientRect();
    const dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay;
    const along = dx * vx + dy * vy;
    if (along <= 2) continue;
    const across = Math.abs(dx * vy - dy * vx);
    const score = along + across * 2.5;
    if (score < bestScore) { bestScore = score; best = el; }
  }
  if (best) { best.focus(); best.scrollIntoView?.({ block: 'nearest' }); }
}

function activate(layer) {
  const el = document.activeElement;
  if (!layer.contains(el) || el === layer) { moveFocus(layer, 'down'); return; }
  if (el.tagName === 'INPUT' && (el.type === 'text' || el.type === '')) { padKeyboard.open(el); return; }
  el.click();
}

// ------------------------------------------------------------------ gamepad polling
// Standard mapping: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 8 Select, 9 Start, 12-15 d-pad.
const DIR_KEYS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const prevBtn = {};
let prevDirs = new Set();
const repeatAt = {};

function readDirs(pad) {
  const d = new Set();
  const b = (i) => pad.buttons[i]?.pressed;
  const [x = 0, y = 0] = pad.axes;
  if (b(12) || y < -0.5) d.add('up');
  if (b(13) || y > 0.5) d.add('down');
  if (b(14) || x < -0.5) d.add('left');
  if (b(15) || x > 0.5) d.add('right');
  return d;
}

function onPress(i) {
  const ui = bridge.get();
  // picker open: it takes every button
  if (kbTarget) { padKeyboard.nav?.({ 0: 'press', 1: 'delete', 9: 'done', 3: 'close', 2: 'space' }[i]); return; }
  if (ui.screen === 'boot') { tap('Enter'); return; }
  // a terminal waiting for typed input
  const ae = document.activeElement;
  if (ui.terminal && ae?.tagName === 'INPUT') {
    if (i === 0) padKeyboard.open(ae);
    else if (i === 1) ae.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    return;
  }
  // triggers / left-stick click: hold to run (works in every screen; only gameplay uses it)
  if (i === 6 || i === 7 || i === 10) { keyDown('Shift'); return; }
  const layer = navLayer();
  const inCC = !!document.querySelector('.f404 .cc');
  if (layer) {
    if (i === 0) activate(layer);
    else if (i === 1) tap('Escape');
    else if (i === 4 && inCC) tap('q');
    else if (i === 5 && inCC) tap('e');
    else if (i === 4) tap('ArrowLeft');
    else if (i === 5) tap('ArrowRight');
    else if ((i === 3 || i === 8) && !inCC) tap('q');
    return;
  }
  switch (i) {
    case 0: keyDown('e'); break;
    case 1: back(); break;
    case 2: tap('Tab'); break;
    case 3: case 8: tap('q'); break;
    case 4: tap('ArrowLeft'); break;
    case 5: tap('ArrowRight'); break;
    case 9: tap('Escape'); break;
    default:
  }
}
function onRelease(i) {
  if (i === 0 && held.has('e')) keyUp('e');
  if ((i === 6 || i === 7 || i === 10) && held.has('Shift')) {
    const pad = [...(navigator.getGamepads?.() || [])].find((p) => p?.connected);
    if (!pad || ![6, 7, 10].some((b) => pad.buttons[b]?.pressed)) keyUp('Shift');
  }
}

function onDir(dir, down, repeat) {
  if (kbTarget) { if (down) padKeyboard.nav?.(dir); return; }
  const layer = navLayer();
  if (layer) { if (down) moveFocus(layer, dir); return; }
  if (down) keyDown(DIR_KEYS[dir], repeat); else keyUp(DIR_KEYS[dir]);
}

function poll(now) {
  const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
  const pad = pads.find((p) => p.connected);
  if (pad) {
    pad.buttons.forEach((btn, i) => {
      if (i >= 12 && i <= 15) return;
      const p = btn.pressed;
      if (p && !prevBtn[i]) { setDevice('pad'); onPress(i); }
      if (!p && prevBtn[i]) onRelease(i);
      prevBtn[i] = p;
    });
    const dirs = readDirs(pad);
    for (const d of dirs) {
      if (!prevDirs.has(d)) { setDevice('pad'); onDir(d, true, false); repeatAt[d] = now + 380; }
      else if (now >= repeatAt[d]) { onDir(d, true, true); repeatAt[d] = now + 110; }
    }
    for (const d of prevDirs) if (!dirs.has(d)) onDir(d, false, false);
    prevDirs = dirs;
  } else if (prevDirs.size) {
    for (const d of prevDirs) onDir(d, false, false);
    prevDirs = new Set();
  }
  requestAnimationFrame(poll);
}

let started = false;
export function startInput() {
  if (started || typeof window === 'undefined') return;
  started = true;
  window.addEventListener('gamepadconnected', () => setDevice('pad'));
  requestAnimationFrame(poll);
}
