// The game engine for 404: THE FORGOTTEN WORLD.
// Canvas rendering, movement, collision, entities, the Null's AI, effects, cutscene primitives and saving.
import { T, mk, hash, shade, pine, tallGrass, PROPS, humanSprite, drawNull, pixText } from './art.js';
import { MAPS, SOLID, tileAt, LOCKERS } from './world.js';
import { audio } from './audio.js';
import { bridge, toast } from './bridge.js';
import { api } from './api.js';
import { isTouch, isPortrait } from './input.js';
import { applyPlayerChar, DEFAULT_CHAR } from './character.js';
import { LOOKS, SPEAKERS, LORE, HIDDEN_LORE, ACH, ITEMS, CHAPTERS } from './story.js';

const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const KEYDIR = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
const PLAYER_SPEED = 72;
const RUN_MULT = 1.7; // speed while Shift / LT / RT / RUN is held
export const TOUCH_VIEW = 0.6; // share of a portrait phone screen given to the game view
const LOS_BLOCK = new Set(['T', 'k', 'X', 'S', '#', 'W', ' ', 'L', 'D']);

export const DEFAULT_SETTINGS = { master: 0.8, music: 0.7, sfx: 0.8, text: 'normal', shake: true, reduceFlash: false, marker: true };
const newPersist = () => ({ ach: {}, endings: {}, lore: {}, seen: {}, settings: { ...DEFAULT_SETTINGS } });

const THEME = {
  room: { bg: '#07060d', dark: '#0b0a1e', light: 58 },
  cabin: { bg: '#07060d', dark: '#1a0c06', light: 60 },
  town: { bg: '#07060d', dark: '#0a0f2a', light: 70 },
  debug: { bg: '#000000', dark: '#000a04', light: 60 },
  forest: { bg: '#05040a', dark: '#05071a', light: 66 },
  facility: { bg: '#020306', dark: '#020308', light: 72 },
  final: { bg: '#000000', dark: '#000000', light: 90 },
};

class Engine {
  constructor() {
    this.persist = newPersist();
    this.flags = {};
    this.inv = [];
    this.ents = [];
    this.order = [];
    this.timers = [];
    this.tweens = [];
    this.waiters = new Set();
    this.parts = [];
    this.weather = [];
    this.fx = { shake: 0, shakeAmt: 0, glitch: 0, glitchK: 0, flash: 0, fade: 1, rgb: 0, static: 0 };
    this.busy = 0;
    this.skip = false;
    this.t = 0;
    this.playtime = 0;
    this.hooks = {};
    this.player = { x: 0, y: 0, dir: 'down', frame: 0, moving: false, animT: 0, stepT: 0, hidden: false, visible: true };
    this.cam = { x: 0, y: 0 };
    this.camOverride = null;
    this.mapId = null;
    this.mode = 'off'; // off | title | game
    this.lastClose = 0;
    this.chaseT = 0;
    this.heartT = 0;
    this.nullNear = 0;
    this.whisperT = 8;
    this.uiState = {};
  }

  // ================================================================ setup
  attach(canvas) {
    if (this.canvas === canvas) return;
    const first = !this.canvas;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
    // re-attaching (the page's UI reloaded) only swaps the canvas: keep the running game,
    // its listeners and its loop
    if (!first) return;
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => { this.order = []; this.running = false; });
    this.light = mk(16, 16);
    this.tmp = mk(16, 16);
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      try { this.frame(dt); } catch (err) { console.error(err); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // On a phone held upright during play, the game uses the top of the screen and the
  // touch controls sit underneath it.
  layoutKey() {
    const split = this.mode === 'game' && isTouch() && isPortrait();
    return `${window.innerWidth}x${window.innerHeight}:${split ? 1 : 0}`;
  }

  resize() {
    this.layout = this.layoutKey();
    const split = this.layout.endsWith(':1');
    const vw = window.innerWidth;
    const vh = split ? Math.round(window.innerHeight * TOUCH_VIEW) : window.innerHeight;
    // about 190 game pixels tall, and never fewer than ~170 across (narrow phones)
    const s = Math.max(1, Math.round(Math.min(vh / 190, vw / 170)));
    this.scale = s;
    this.W = Math.ceil(vw / s);
    this.H = Math.ceil(vh / s);
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    this.canvas.style.width = this.W * s + 'px';
    this.canvas.style.height = this.H * s + 'px';
    this.canvas.style.top = split ? vh / 2 + 'px' : '';
    this.ctx.imageSmoothingEnabled = false;
    this.weather = [];
  }

  get settings() { return this.persist.settings; }

  async loadPersist() {
    const p = await api.persist();
    this.persist = { ...newPersist(), ...p, settings: { ...DEFAULT_SETTINGS, ...(p.settings || {}) } };
    this.applySettings();
  }
  savePersist() {
    clearTimeout(this.persistTimer);
    this.persistTimer = setTimeout(() => api.savePersist(this.persist), 300);
  }
  applySettings() {
    const s = this.settings;
    audio.setVolumes({ master: s.master, music: s.music, sfx: s.sfx });
  }
  setSetting(k, v) {
    this.persist.settings[k] = v;
    this.applySettings();
    this.savePersist();
  }

  // ================================================================ input
  onKey(e, down) {
    const k = e.key.toLowerCase();
    const typing = document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName);
    if (typing) return;
    if (k === 'shift') { this.running = down; return; }
    if (KEYDIR[k]) {
      const d = KEYDIR[k];
      this.order = this.order.filter((x) => x !== d);
      if (down) this.order.push(d);
      if (this.mode === 'game') e.preventDefault();
      return;
    }
    if (!down || this.mode !== 'game') return;
    const ui = bridge.get();
    if (k === 'tab') {
      e.preventDefault();
      if (ui.skiphint) this.skipScene();
      return;
    }
    if (k === 'e' && !ui.menu && !ui.dialogue && !ui.terminal && !ui.doc && !ui.ending && !ui.tutorial) {
      if (performance.now() - this.lastClose < 250) return;
      this.interact();
    }
  }

  // ================================================================ main loop
  frame(dt) {
    if (this.layoutKey() !== this.layout) this.resize();
    const ui = bridge.get();
    const paused = this.mode !== 'game' || !!ui.menu || !!ui.ending;
    this.t += dt;
    if (this.mode === 'title') this.updateTitle(dt);
    if (!paused) this.update(dt);
    this.updateTweens(paused ? 0 : dt);
    if (this.mode !== 'off') this.render(dt);
  }

  update(dt) {
    this.playtime += dt;
    // timers (cutscene waits run on game time so pausing freezes them)
    for (const tm of [...this.timers]) {
      tm.t -= dt;
      if (tm.t <= 0) { this.timers.splice(this.timers.indexOf(tm), 1); tm.res(); }
    }
    const p = this.player;
    const ui = bridge.get();
    const locked = this.busy > 0 || ui.dialogue || ui.terminal || ui.doc || ui.tutorial;
    // ---- player movement
    p.moving = false;
    if (!locked && this.order.length && p.visible) {
      const dir = this.order[this.order.length - 1];
      p.dir = dir;
      const [vx, vy] = DIRV[dir];
      const run = this.running ? RUN_MULT : 1;
      const sp = PLAYER_SPEED * run * dt;
      const ox = p.x, oy = p.y;
      this.moveBox(p, vx * sp, vy * sp, 5, 6);
      p.moving = Math.abs(p.x - ox) + Math.abs(p.y - oy) > 0.01;
    }
    if (p.moving) {
      p.animT += dt * (this.running ? 1.5 : 1);
      p.frame = [1, 0, 2, 0][Math.floor(p.animT / 0.13) % 4];
      p.stepT -= dt * (this.running ? 1.5 : 1);
      if (p.stepT <= 0) { p.stepT = 0.3; audio.sfx('step', { surface: this.surface() }); }
    } else if (!p.scripted) { p.frame = 0; p.animT = 0; }
    const tile = this.tileAtPx(p.x, p.y - 2);
    const hidden = tile === 'h';
    if (hidden !== p.hidden) { p.hidden = hidden; bridge.set({ hidden }); }

    // ---- entities
    for (const e of this.ents) {
      if (e.npc) this.updateNpc(e, dt);
      if (e.isNull) this.updateNull(e, dt);
      if (e.update) e.update(dt, e);
      if (e.walkTo) this.stepWalk(e, dt);
    }
    if (p.walkTo) this.stepWalk(p, dt);
    // ---- zone triggers
    if (!locked) {
      for (const e of this.ents) {
        if (!e.zone) continue;
        const [x0, y0, x1, y1] = e.zone;
        const tx = p.x / T, ty = (p.y - 2) / T;
        const inside = tx >= x0 && tx < x1 + 1 && ty >= y0 && ty < y1 + 1;
        if (inside && !e.inside && (!e.cond || e.cond())) {
          e.inside = true;
          this.run(e.enter);
          break;
        }
        if (!inside) e.inside = false;
      }
    }
    // ---- prompt
    let prompt = null;
    if (!locked) {
      const target = this.probe();
      if (target) prompt = target.label || 'Examine';
    }
    if (prompt !== ui.prompt) bridge.set({ prompt });

    // ---- the Null: proximity effects and chase music
    let near = 0, chasing = false;
    for (const e of this.ents) {
      if (!e.isNull || e.hidden) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      near = Math.max(near, Math.max(0, 1 - d / 150) * (e.alpha ?? 1));
      if (e.state === 'chase' || e.state === 'search') chasing = true;
    }
    this.nullNear += (near - this.nullNear) * Math.min(1, dt * 4);
    if (this.nullNear > 0.3) {
      this.heartT -= dt;
      if (this.heartT <= 0) { audio.sfx('heartbeat', { vol: this.nullNear }); this.heartT = 1.25 - this.nullNear * 0.65; }
    }
    if (chasing) { this.chaseT = 3; if (!this.musicLock) audio.music('chase'); }
    else if (this.chaseT > 0) { this.chaseT -= dt; if (this.chaseT <= 0 && !this.musicLock) this.playMapMusic(); }
    // ---- ambience details
    if (this.map.theme === 'forest' || (this.map.theme === 'town' && (this.flags.stage || 0) >= 2)) {
      this.whisperT -= dt;
      if (this.whisperT <= 0) { audio.sfx('whisper', { pan: Math.random() * 2 - 1, vol: 0.7 }); this.whisperT = 14 + Math.random() * 18; }
    }
    audio.updateEmitters(p.x, p.y);
    if (this.pendingAutosave && !this.busy) { this.pendingAutosave = false; this.saveTo('auto'); }
    if (this.hooks.tick) this.hooks.tick(dt);
    this.updateParts(dt);
  }

  surface() {
    const th = this.map.theme;
    if (th === 'facility' || th === 'debug' || th === 'final') return 'metal';
    if (th === 'room' || th === 'cabin') return 'wood';
    if (th === 'forest') return this.player.hidden ? 'grass' : 'snow';
    return 'snow';
  }

  // ================================================================ map & collision
  tileAtPx(x, y) { return tileAt(this.map, Math.floor(x / T), Math.floor(y / T)); }

  blocked(x0, y0, x1, y1, self) {
    for (let ty = Math.floor(y0 / T); ty <= Math.floor((y1 - 0.01) / T); ty++)
      for (let tx = Math.floor(x0 / T); tx <= Math.floor((x1 - 0.01) / T); tx++)
        if (SOLID.has(tileAt(this.map, tx, ty)) && !this.openTiles?.has(tx + ',' + ty)) return true;
    for (const e of this.ents) {
      if (!e.solid || e.hidden || e === self) continue;
      const b = this.box(e);
      if (x1 > b.x && x0 < b.x + b.w && y1 > b.y && y0 < b.y + b.h) return true;
    }
    return false;
  }

  box(e) {
    if (e.bx !== undefined) return { x: e.bx, y: e.by, w: e.bw, h: e.bh };
    const w = e.w ?? 12, h = e.h ?? 6;
    return { x: e.x - w / 2, y: e.y - h, w, h };
  }

  moveBox(o, dx, dy, hw, hh) {
    if (dx) {
      const nx = o.x + dx;
      if (!this.blocked(nx - hw, o.y - hh, nx + hw, o.y, o)) o.x = nx;
      else if (!dy) this.nudge(o, dx, 0, hw, hh);
    }
    if (dy) {
      const ny = o.y + dy;
      if (!this.blocked(o.x - hw, ny - hh, o.x + hw, ny, o)) o.y = ny;
      else if (!dx) this.nudge(o, 0, dy, hw, hh);
    }
  }

  // slide around corners when nearly lined up with a gap
  nudge(o, dx, dy, hw, hh) {
    for (const off of [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]) {
      if (dx) {
        const ny = o.y + off;
        if (!this.blocked(o.x + dx - hw, ny - hh, o.x + dx + hw, ny, o) && !this.blocked(o.x - hw, ny - hh, o.x + hw, ny, o)) { o.y += Math.sign(off) * Math.min(1, Math.abs(off)); return; }
      } else {
        const nx = o.x + off;
        if (!this.blocked(nx - hw, o.y + dy - hh, nx + hw, o.y + dy, o) && !this.blocked(nx - hw, o.y - hh, nx + hw, o.y, o)) { o.x += Math.sign(off) * Math.min(1, Math.abs(off)); return; }
      }
    }
  }

  walkable(tx, ty) { return !SOLID.has(tileAt(this.map, tx, ty)) || this.openTiles?.has(tx + ',' + ty); }

  // breadth-first path on the tile grid
  path(fx, fy, tx, ty) {
    const g = this.map.grid, W = g[0].length, H = g.length;
    const sx = Math.floor(fx / T), sy = Math.floor(fy / T), gx = Math.floor(tx / T), gy = Math.floor(ty / T);
    if (sx === gx && sy === gy) return [];
    const prev = new Int32Array(W * H).fill(-1);
    const q = [sy * W + sx];
    prev[sy * W + sx] = sy * W + sx;
    let found = false;
    for (let qi = 0; qi < q.length && qi < 4000; qi++) {
      const cur = q[qi];
      if (cur === gy * W + gx) { found = true; break; }
      const cx = cur % W, cy = (cur / W) | 0;
      for (const [ddx, ddy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + ddx, ny = cy + ddy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const ni = ny * W + nx;
        if (prev[ni] !== -1 || !this.walkable(nx, ny)) continue;
        prev[ni] = cur;
        q.push(ni);
      }
    }
    if (!found) return null;
    const out = [];
    let cur = gy * W + gx;
    while (cur !== sy * W + sx) { out.push([(cur % W) * T + 8, ((cur / W) | 0) * T + 12]); cur = prev[cur]; }
    return out.reverse();
  }

  los(x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.ceil(d / 6);
    for (let i = 1; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
      if (LOS_BLOCK.has(this.tileAtPx(x, y))) return false;
    }
    return true;
  }

  // ================================================================ entities
  add(e) { this.ents.push(e); return e; }
  ent(id) { return this.ents.find((e) => e.id === id); }
  remove(id) { this.ents = this.ents.filter((e) => e.id !== id); this.refreshEmitters(); }

  npc(o) {
    return this.add({
      npc: true, solid: true, w: 12, h: 6, dir: 'down', frame: 0, animT: 0, pose: 'stand', mode: 'stand', speed: 22, wt: Math.random() * 3,
      home: { x: o.x, y: o.y }, roam: 40, label: 'Talk', ...o,
    });
  }

  updateNpc(n, dt) {
    const p = this.player;
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (n.walkTo || this.busy) { if (!n.walkTo && !n.moving) n.frame = 0; return; }
    n.moving = false;
    // living-world behaviours
    if (n.freeze && d < 44) { n.frame = 0; n.frozen = true; if (n.stare) this.faceTo(n, p); return; }
    n.frozen = false;
    if (n.stare && d < (n.stareR || 56)) { this.faceTo(n, p); n.frame = 0; return; }
    if (n.mode === 'wander' || n.mode === 'pace') {
      n.wt -= dt;
      if (!n.target && n.wt <= 0) {
        if (n.mode === 'pace') {
          n.side = !n.side;
          n.target = { x: n.home.x + (n.side ? n.roam : 0), y: n.home.y };
        } else {
          const a = Math.random() * Math.PI * 2, r = Math.random() * n.roam;
          n.target = { x: n.home.x + Math.cos(a) * r, y: n.home.y + Math.sin(a) * r * 0.6 };
        }
      }
      if (n.target) {
        const dx = n.target.x - n.x, dy = n.target.y - n.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 2) { n.target = null; n.wt = 1.5 + Math.random() * 3; n.frame = 0; }
        else {
          const sp = n.speed * dt;
          const ox = n.x, oy = n.y;
          const mx = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0, my = mx ? 0 : Math.sign(dy);
          this.moveBox(n, mx * Math.min(sp, Math.abs(dx)), my * Math.min(sp, Math.abs(dy)), 5, 5);
          if (Math.abs(n.x - ox) + Math.abs(n.y - oy) < 0.01) { n.target = null; n.wt = 1; }
          else { n.moving = true; n.dir = mx > 0 ? 'right' : mx < 0 ? 'left' : my > 0 ? 'down' : 'up'; }
        }
      }
    }
    if (n.moving) { n.animT += dt; n.frame = [1, 0, 2, 0][Math.floor(n.animT / 0.16) % 4]; } else n.frame = 0;
  }

  faceTo(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  }

  // scripted walking for cutscenes
  walk(e, x, y, speed = 40) {
    if (this.skip) { e.x = x; e.y = y; return Promise.resolve(); }
    return new Promise((res) => {
      e.walkTo = { x, y, speed, res };
      e.scripted = true;
      this.waiters.add(res);
    });
  }
  stepWalk(e, dt) {
    const w = e.walkTo;
    const dx = w.x - e.x, dy = w.y - e.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1 || this.skip) {
      e.x = w.x; e.y = w.y; e.walkTo = null; e.frame = 0; e.scripted = false; e.moving = false;
      this.waiters.delete(w.res);
      w.res();
      return;
    }
    const sp = Math.min(dist, w.speed * dt);
    e.x += (dx / dist) * sp; e.y += (dy / dist) * sp;
    e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    e.animT = (e.animT || 0) + dt;
    e.frame = [1, 0, 2, 0][Math.floor(e.animT / 0.14) % 4];
    e.moving = true;
    if (e === this.player) { e.stepT -= dt; if (e.stepT <= 0) { e.stepT = 0.32; audio.sfx('step', { surface: this.surface() }); } }
  }

  // ================================================================ the Null
  addNull(o) {
    return this.add({
      isNull: true, id: 'null', x: 0, y: 0, state: 'patrol', patrol: [], pi: 0, speedP: 28, speedC: 60, range: 84,
      alpha: 1, lethal: true, repath: 0, route: null, lost: 0, ...o,
    });
  }

  updateNull(n, dt) {
    if (n.hidden || n.state === 'idle' || n.walkTo) return;
    if ((this.busy || bridge.get().dialogue) && !(n.force > 0)) return;
    const p = this.player;
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    const sees = this.nullSees(n, d);
    const goTo = (tx, ty, speed) => {
      n.repath -= dt;
      if (n.repath <= 0 || !n.route) { n.route = this.path(n.x, n.y - 4, tx, ty - 4) || []; n.repath = 0.35; }
      let target = n.route.length ? { x: n.route[0][0], y: n.route[0][1] } : { x: tx, y: ty };
      if (n.route.length && Math.hypot(target.x - n.x, target.y - n.y) < 3) { n.route.shift(); target = n.route.length ? { x: n.route[0][0], y: n.route[0][1] } : { x: tx, y: ty }; }
      const dx = target.x - n.x, dy = target.y - n.y, dist = Math.hypot(dx, dy);
      if (dist > 0.5) { const s = Math.min(dist, speed * dt); n.x += (dx / dist) * s; n.y += (dy / dist) * s; }
      return Math.hypot(tx - n.x, ty - n.y);
    };
    if (n.state === 'patrol') {
      if (n.patrol.length) {
        const [px, py] = n.patrol[n.pi];
        if (goTo(px * T + 8, py * T + 12, n.speedP) < 4) { n.pi = (n.pi + 1) % n.patrol.length; n.route = null; }
      }
      if (sees) this.nullDetect(n);
    } else if (n.state === 'chase') {
      if (sees || n.force > 0) { n.last = { x: p.x, y: p.y }; n.lost = 0; } else n.lost += dt;
      if (n.force > 0) n.force -= dt;
      goTo(n.last.x, n.last.y, n.speedC);
      if (n.lost > 2.2) { n.state = 'search'; n.searchT = 4; n.route = null; audio.sfx('static', { dur: 0.4, vol: 0.6 }); }
    } else if (n.state === 'search') {
      n.searchT -= dt;
      if (!n.wander || Math.hypot(n.wander.x - n.x, n.wander.y - n.y) < 4) {
        n.wander = { x: n.last.x + (Math.random() - 0.5) * 64, y: n.last.y + (Math.random() - 0.5) * 48 };
        n.route = null;
      }
      goTo(n.wander.x, n.wander.y, n.speedP * 1.4);
      if (sees) this.nullDetect(n);
      else if (n.searchT <= 0) {
        n.state = 'patrol'; n.route = null;
        if (n.onLost) n.onLost(n);
      }
    }
    if (d < 10 && n.lethal && !this.catching && n.state !== 'patrol') this.caught(n);
    else if (d < 9 && n.lethal && !this.catching) this.caught(n);
  }

  nullSees(n, d) {
    const p = this.player;
    if (!p.visible || this.busy) return false;
    if (p.hidden) return d < (p.moving ? 26 : 14);
    if (d > n.range) return false;
    return this.los(n.x, n.y - 10, p.x, p.y - 10);
  }

  nullDetect(n, force = 0) {
    if (n.state !== 'chase') {
      audio.sfx('detect');
      this.glitch(0.35, 0.6);
      this.shake(2, 0.3);
      if (n.onDetect) n.onDetect(n);
    }
    n.state = 'chase';
    n.force = force;
    n.last = { x: this.player.x, y: this.player.y };
    n.lost = 0;
    n.route = null;
  }

  async caught(n) {
    this.catching = true;
    this.busy++;
    this.order = [];
    audio.sfx('caught');
    this.glitch(1.2, 1);
    this.shake(5, 0.8);
    await this.wait(0.6);
    this.fx.fade = 1;
    bridge.set({ terminal: { lines: ['> PROCESS TERMINATED.', '> RESTORING FROM LAST CHECKPOINT...'], red: true, auto: true } });
    await this.wait(2.2, true);
    bridge.set({ terminal: null });
    this.busy--;
    try { if (this.hooks.onCaught) await this.hooks.onCaught(n); } finally { this.catching = false; }
  }

  // ================================================================ interaction
  probe() {
    const p = this.player;
    const [dx, dy] = DIRV[p.dir];
    const px = p.x + dx * 11, py = p.y - 4 + dy * 11;
    let best = null, bestA = Infinity;
    for (const e of this.ents) {
      if (!e.use || e.hidden || (e.cond && !e.cond())) continue;
      let b;
      if (e.ibox) b = { x: e.ibox[0], y: e.ibox[1], w: e.ibox[2], h: e.ibox[3] };
      else if (e.solid || e.bx !== undefined) { b = this.box(e); b = { x: b.x - 3, y: b.y - 3, w: b.w + 6, h: b.h + 6 }; }
      else b = { x: e.x - 8, y: e.y - 14, w: 16, h: 16 };
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        const a = b.w * b.h;
        if (a < bestA) { best = e; bestA = a; }
      }
    }
    return best;
  }

  interact() {
    if (this.busy) return;
    const e = this.probe();
    if (!e) return;
    if (e.npc && !e.noFace) this.faceTo(e, this.player);
    audio.sfx('use');
    this.run(() => e.use(e));
  }

  // run an async story function with the world locked
  async run(fn) {
    this.busy++;
    this.order = [];
    bridge.set({ prompt: null });
    try { await fn(); } catch (err) { console.error(err); }
    finally {
      this.busy = Math.max(0, this.busy - 1);
      bridge.set({ dialogue: null });
    }
  }

  // ================================================================ cutscene primitives
  wait(sec, unskippable = false) {
    if (this.skip && !unskippable) return Promise.resolve();
    return new Promise((res) => {
      const tm = { t: sec, res };
      this.timers.push(tm);
      if (!unskippable) {
        const done = () => { const i = this.timers.indexOf(tm); if (i >= 0) this.timers.splice(i, 1); res(); };
        tm.res = () => { this.waiters.delete(done); res(); };
        this.waiters.add(done);
      }
    });
  }

  uiWait(setup, skippable = true) {
    return new Promise((res) => {
      const done = (v) => { this.waiters.delete(done); res(v); };
      if (skippable) this.waiters.add(done);
      setup(done);
    });
  }

  parseLine(line) {
    const i = line.indexOf('|');
    if (i > 0 && i < 10 && SPEAKERS[line.slice(0, i)]) return { who: line.slice(0, i), text: line.slice(i + 1) };
    return { who: 'note', text: line };
  }

  async say(lines) {
    if (typeof lines === 'string') lines = [lines];
    for (const line of lines) {
      if (typeof line === 'function') { await line(); continue; }
      if (this.skip) continue;
      const { who, text } = this.parseLine(line);
      const sp = SPEAKERS[who];
      await this.uiWait((done) => bridge.set({ dialogue: { who, name: this.speakerName(who, sp), style: sp.style || '', look: sp.look, pitch: sp.pitch, wave: sp.wave, text: this.fmt(text), resolve: done } }));
    }
    bridge.set({ dialogue: null });
    this.lastClose = performance.now();
  }

  async ask(line, options) {
    const { who, text } = this.parseLine(line);
    const sp = SPEAKERS[who];
    const wasSkip = this.skip;
    this.skip = false;
    const r = await this.uiWait((done) => bridge.set({ dialogue: { who, name: this.speakerName(who, sp), style: sp.style || '', look: sp.look, pitch: sp.pitch, wave: sp.wave, text: this.fmt(text), choices: options.map((o) => this.fmt(o)), resolve: done } }), false);
    bridge.set({ dialogue: null });
    this.lastClose = performance.now();
    this.skip = wasSkip;
    return r;
  }

  // CRT terminal. opt.input -> returns the typed text (or null when cancelled)
  async terminal(lines, opt = {}) {
    if (this.skip && !opt.input) return null;
    audio.sfx('crt');
    const r = await this.uiWait((done) => bridge.set({ terminal: { lines: lines.map((l) => this.fmt(l)), input: !!opt.input, prompt: opt.prompt || '>', red: !!opt.red, resolve: done } }), !opt.input);
    bridge.set({ terminal: null });
    this.lastClose = performance.now();
    return r;
  }

  async readDoc(loreId, style = 'paper') {
    this.discover(loreId);
    const L = LORE[loreId];
    await this.uiWait((done) => bridge.set({ doc: { title: this.fmt(L.title), text: this.fmt(L.text), style, resolve: done } }), false);
    bridge.set({ doc: null });
    this.lastClose = performance.now();
  }

  tween(obj, key, to, dur) {
    if (this.skip || dur <= 0) { obj[key] = to; return Promise.resolve(); }
    return new Promise((res) => {
      const tw = { obj, key, from: obj[key], to, t: 0, dur, res };
      this.tweens = this.tweens.filter((x) => !(x.obj === obj && x.key === key));
      this.tweens.push(tw);
      const done = () => { obj[key] = to; this.tweens = this.tweens.filter((x) => x !== tw); res(); };
      tw.done = done;
      this.waiters.add(done);
    });
  }
  updateTweens(dt) {
    for (const tw of [...this.tweens]) {
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.dur);
      tw.obj[tw.key] = tw.from + (tw.to - tw.from) * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
      if (k >= 1) { this.waiters.delete(tw.done); tw.done(); }
    }
    for (const k of ['shake', 'glitch', 'flash', 'rgb']) if (this.fx[k] > 0) this.fx[k] = Math.max(0, this.fx[k] - dt);
  }

  fadeOut(sec = 0.6) { return this.tween(this.fx, 'fade', 1, sec); }
  fadeIn(sec = 0.6) { return this.tween(this.fx, 'fade', 0, sec); }
  shake(amt = 3, sec = 0.4) { if (!this.settings.shake) return; this.fx.shake = sec; this.fx.shakeAmt = amt; }
  glitch(sec = 0.3, k = 0.6) {
    if (this.settings.reduceFlash) k = Math.min(k, 0.25);
    this.fx.glitch = Math.max(this.fx.glitch, sec); this.fx.glitchK = k; this.fx.rgb = Math.max(this.fx.rgb, sec);
  }
  flash(sec = 0.4) { this.fx.flash = this.settings.reduceFlash ? 0 : sec; this.fx.flashDur = sec; }

  async panTo(x, y, sec = 1.2) {
    const from = { x: this.cam.x + this.W / 2, y: this.cam.y + this.H / 2 };
    this.camOverride = { ...from };
    await Promise.all([this.tween(this.camOverride, 'x', x, sec), this.tween(this.camOverride, 'y', y, sec)]);
  }
  camBack(sec = 0.8) {
    if (!this.camOverride) return Promise.resolve();
    const p = this.player;
    return Promise.all([this.tween(this.camOverride, 'x', p.x, sec), this.tween(this.camOverride, 'y', p.y - 8, sec)]).then(() => { this.camOverride = null; });
  }

  async chapterCard(n) {
    this.flags.ch = n;
    this.updateObjective();
    audio.sfx('glitch');
    bridge.set({ card: { num: n, title: CHAPTERS[n] } });
    await this.wait(3.6, !this.persist.seen['card' + n]);
    bridge.set({ card: null });
    this.persist.seen['card' + n] = true;
    this.savePersist();
    this.pendingAutosave = true;
  }

  // the how-to-play pages; resolves when the player finishes or skips them
  tutorial() {
    return new Promise((res) => bridge.set({ tutorial: { resolve: () => { bridge.set({ tutorial: null }); res(); } } }));
  }

  // a skippable cinematic: TAB skips it once it has been seen before
  async scene(id, fn) {
    const seen = !!this.persist.seen[id];
    this.busy++;
    this.order = [];
    if (seen) bridge.set({ skiphint: true });
    try { await fn(); } catch (err) { console.error(err); }
    finally {
      this.skip = false;
      this.busy = Math.max(0, this.busy - 1);
      bridge.set({ skiphint: false, dialogue: null });
      this.persist.seen[id] = true;
      this.savePersist();
    }
  }
  skipScene() {
    this.skip = true;
    bridge.set({ skiphint: false });
    for (const w of [...this.waiters]) w();
    this.waiters.clear();
  }

  // ================================================================ items, lore, achievements
  has(id) { return this.inv.includes(id); }
  give(id, quiet = false) {
    if (this.has(id)) return;
    this.inv.push(id);
    if (!quiet) { audio.sfx(ITEMS[id]?.kind === 'fragment' ? 'fragment' : 'pickup'); toast(`Got: ${ITEMS[id]?.name || id}`, 'item'); }
    if (ITEMS[id]?.lore) this.discover(ITEMS[id].lore, true);
    if (ITEMS[id]?.kind === 'fragment') this.achieve('lost_memory');
    this.updateObjective();
  }
  take(id) { this.inv = this.inv.filter((x) => x !== id); this.updateObjective(); }

  discover(id, quiet = false) {
    if (!LORE[id]) return;
    this.flags.lore = this.flags.lore || {};
    const newRun = !this.flags.lore[id];
    this.flags.lore[id] = 1;
    const first = !this.persist.lore[id];
    this.persist.lore[id] = 1;
    if (LORE[id].hidden) {
      if (newRun && !quiet) toast(`HIDDEN FILE RECOVERED: ${LORE[id].title}`, 'secret', 4500);
      this.achieve('something_wrong');
      if (HIDDEN_LORE.every((k) => this.persist.lore[k])) this.achieve('nothing_left');
    } else if (newRun && !quiet && first) toast(`Archive updated: ${LORE[id].title}`, 'info');
    this.savePersist();
    this.updateObjective();
  }

  achieve(id) {
    if (this.persist.ach[id]) return;
    this.persist.ach[id] = Date.now();
    this.savePersist();
    setTimeout(() => { audio.sfx('achieve'); toast(`ACHIEVEMENT — ${ACH[id].name}`, 'ach', 5000); }, 400);
  }

  updateObjective() {
    if (this.hooks.objective) bridge.set({ objective: this.hooks.objective() });
  }
  setFlag(k, v = true) { this.flags[k] = v; this.updateObjective(); }

  // ================================================================ maps
  playMapMusic() {
    const m = this.hooks.music ? this.hooks.music(this.mapId) : this.map.music;
    if (m) audio.music(m); else audio.stopTrack();
  }

  loadMap(id) {
    this.mapId = id;
    this.map = MAPS[id];
    this.ents = [];
    this.parts = [];
    this.openTiles = new Set();
    this.ground = null;
    this.camOverride = null;
    if (this.hooks.populate) this.hooks.populate(id);
    this.refreshEmitters();
  }

  refreshEmitters() {
    audio.setEmitters(this.ents.filter((e) => e.emit && !e.hidden).map((e) => ({ id: e.id || e.emit + e.x + e.y, kind: e.emit, x: e.x, y: e.y, range: e.emitRange || 110 })));
  }

  async warp(id, tx, ty, dir = 'down', fade = true) {
    this.busy++;
    this.order = [];
    if (fade) { audio.sfx('door'); await this.tween(this.fx, 'fade', 1, 0.35); }
    this.enterMap(id, tx, ty, dir);
    if (fade) await this.tween(this.fx, 'fade', 0, 0.4);
    this.busy = Math.max(0, this.busy - 1);
    if (this.hooks.afterEnter) await this.hooks.afterEnter(id);
  }

  enterMap(id, tx, ty, dir = 'down') {
    this.loadMap(id);
    const p = this.player;
    p.x = tx * T + 8; p.y = ty * T + 12; p.dir = dir; p.walkTo = null; p.visible = true;
    this.snapCam();
    this.playMapMusic();
    const amb = this.hooks.ambience ? this.hooks.ambience(id) : this.map.amb;
    audio.ambience(amb || []);
    audio.corrupt = id === 'town' ? (this.flags.stage || 0) * 0.12 : id === 'forest' ? 0.25 : id === 'facility' ? 0.15 : 0;
    this.checkpoint = { map: id, x: tx, y: ty, dir };
    bridge.set({ areaName: this.map.name });
    this.updateObjective();
  }

  setCheckpoint(tx, ty, dir = 'down') { this.checkpoint = { map: this.mapId, x: tx, y: ty, dir }; }

  // ================================================================ saving
  snapshot() {
    const p = this.player;
    return {
      v: 1, map: this.mapId, x: p.x, y: p.y, dir: p.dir, flags: JSON.parse(JSON.stringify(this.flags)), inv: [...this.inv], playtime: this.playtime,
      meta: { name: this.playerName, chapter: this.flags.ch || 1, chapterName: CHAPTERS[this.flags.ch || 1], place: this.map?.name || '', playtime: Math.round(this.playtime), date: Date.now() },
    };
  }
  async saveTo(slot) {
    if (this.mode !== 'game' || !this.map) return;
    await api.save(slot, this.snapshot());
  }
  canSave() { return this.mode === 'game' && !this.busy && !this.catching && !this.ents.some((e) => e.isNull && (e.state === 'chase' || e.state === 'search')); }

  async startGame(data, char) {
    this.resetRun();
    this.mode = 'game';
    this.fx.fade = 1;
    if (data) {
      this.flags = data.flags || {};
      this.flags.char = applyPlayerChar(this.flags.char);
      this.inv = data.inv || [];
      this.playtime = data.playtime || 0;
      this.enterMap(data.map, 0, 0, data.dir);
      this.player.x = data.x; this.player.y = data.y;
      this.snapCam();
      this.checkpoint = { map: data.map, x: Math.floor(data.x / T), y: Math.floor((data.y - 4) / T), dir: data.dir };
      bridge.set({ screen: 'game', hud: true });
      await this.fadeIn(0.8);
      if (this.hooks.afterLoad) await this.hooks.afterLoad();
    } else {
      this.flags = { ch: 1, stage: 0, talk: {}, lore: {}, log: [], char: applyPlayerChar(char || DEFAULT_CHAR) };
      this.inv = [];
      this.playtime = 0;
      bridge.set({ screen: 'game', hud: false });
      if (this.hooks.newGame) await this.hooks.newGame();
    }
    this.updateObjective();
  }

  resetRun() {
    this.busy = 0;
    this.skip = false;
    this.catching = false;
    this.musicLock = false;
    for (const w of [...this.waiters]) w();
    this.waiters.clear();
    this.timers = [];
    this.tweens = [];
    this.camOverride = null;
    this.fx = { shake: 0, shakeAmt: 0, glitch: 0, glitchK: 0, flash: 0, fade: 1, rgb: 0, static: 0 };
    this.player.walkTo = null;
    this.player.visible = true;
    this.order = [];
    bridge.set({ dialogue: null, terminal: null, doc: null, card: null, prompt: null, skiphint: false, ending: null, menu: null, hidden: false });
  }

  quitToTitle() {
    this.resetRun();
    this.mode = 'title';
    audio.stopAll();
    audio.corrupt = 0;
    this.titleMode();
    bridge.set({ screen: 'title', hud: false, objective: null });
  }

  // the title screen shows the town in the background, drifting slowly
  titleMode() {
    this.mode = 'title';
    this.flags = { ch: 2, stage: 1, talk: {}, lore: {}, title: true };
    this.inv = [];
    this.loadMap('town');
    this.player.visible = false;
    this.player.x = 23 * T; this.player.y = 16 * T;
    this.titleT = 0;
    this.fx.fade = 0;
    this.snapCam();
    audio.music('menu');
    audio.ambience(['wind']);
  }
  updateTitle(dt) {
    this.titleT += dt;
    this.player.x = (23 + Math.sin(this.titleT * 0.05) * 12) * T;
    this.player.y = (16 + Math.cos(this.titleT * 0.037) * 6) * T;
    for (const e of this.ents) if (e.npc) this.updateNpc(e, dt);
    this.updateParts(dt);
    this.updateTweens(0);
  }

  // ================================================================ particles
  burst(x, y, n, col, opt = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = (opt.speed || 30) * (0.3 + Math.random());
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (opt.up || 0), life: (opt.life || 0.8) * (0.5 + Math.random()), col: Array.isArray(col) ? col[i % col.length] : col, g: opt.g ?? 0 });
    }
  }
  updateParts(dt) {
    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; }
    if (this.parts.length) this.parts = this.parts.filter((p) => p.life > 0);
  }

  // ================================================================ rendering
  snapCam() {
    const t = this.camTarget();
    this.cam.x = t.x; this.cam.y = t.y;
  }
  camTarget() {
    const p = this.camOverride || { x: this.player.x, y: this.player.y - 8 };
    const mw = this.map.grid[0].length * T, mh = this.map.grid.length * T;
    let x = p.x - this.W / 2, y = p.y - this.H / 2;
    x = mw <= this.W ? (mw - this.W) / 2 : Math.max(0, Math.min(mw - this.W, x));
    y = mh <= this.H ? (mh - this.H) / 2 : Math.max(0, Math.min(mh - this.H, y));
    return { x, y };
  }

  render(dt) {
    const c = this.ctx, W = this.W, H = this.H;
    if (!this.map) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); return; }
    const th = THEME[this.map.theme];
    // camera
    const tgt = this.camTarget();
    const k = this.camOverride ? 1 : Math.min(1, dt * 7);
    this.cam.x += (tgt.x - this.cam.x) * k;
    this.cam.y += (tgt.y - this.cam.y) * k;
    let cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    if (this.fx.shake > 0) { cx += Math.round((Math.random() - 0.5) * this.fx.shakeAmt * 2); cy += Math.round((Math.random() - 0.5) * this.fx.shakeAmt * 2); }
    this.cx = cx; this.cy = cy;

    c.fillStyle = th.bg;
    c.fillRect(0, 0, W, H);
    if (!this.ground || this.groundStage !== this.groundKey()) this.buildGround();
    c.drawImage(this.ground, -cx, -cy);
    if (this.map.theme === 'final' || this.map.theme === 'debug') this.drawVoidStars(c);
    this.drawAnimatedTiles(c);

    // ---- y-sorted objects
    const list = [];
    const g = this.map.grid;
    const tx0 = Math.max(0, Math.floor(cx / T) - 2), tx1 = Math.min(g[0].length - 1, Math.floor((cx + W) / T) + 2);
    const ty0 = Math.max(0, Math.floor(cy / T) - 1), ty1 = Math.min(g.length - 1, Math.floor((cy + H) / T) + 3);
    for (let ty = ty0; ty <= ty1; ty++)
      for (let tx = tx0; tx <= tx1; tx++) {
        const ch = g[ty][tx];
        if (ch === 'T' || ch === 'k' || ch === 'S' || ch === 'L' || ch === 'h') list.push({ y: ty * T + (ch === 'h' ? 15.5 : 15), d: () => this.drawTileObj(c, ch, tx, ty) });
      }
    for (const e of this.ents) {
      if (e.hidden || (!e.draw && !e.npc && !e.isNull && !e.img)) continue;
      list.push({ y: e.sortY ?? e.y, d: () => this.drawEnt(c, e) });
    }
    const p = this.player;
    if (p.visible && this.mode === 'game') list.push({ y: p.y + 0.1, d: () => this.drawPlayer(c) });
    list.sort((a, b) => a.y - b.y);
    for (const o of list) o.d();

    // world particles
    for (const pt of this.parts) {
      c.globalAlpha = Math.min(1, pt.life * 2);
      c.fillStyle = pt.col;
      c.fillRect(Math.round(pt.x - cx), Math.round(pt.y - cy), 1, 1);
    }
    c.globalAlpha = 1;
    this.drawWeather(c, dt);
    this.drawLighting(c, th);
    this.drawMarker(c);
    if (this.hooks.drawOver) this.hooks.drawOver(c, cx, cy);
    this.drawPost(c, W, H);
  }

  // objective arrow: bobs over the next goal, or sits at the screen edge pointing toward it
  drawMarker(c) {
    if (!this.settings.marker || this.mode !== 'game' || this.busy > 0 || !this.hooks.target) return;
    const ui = bridge.get();
    if (ui.dialogue || ui.terminal || ui.doc || ui.menu || ui.card || ui.ending) return;
    const t = this.hooks.target();
    if (!t) return;
    let x = t.x, y = t.y;
    if (t.map !== this.mapId) {
      // inside a house or your room: point at the way out
      const ex = this.ent('exit') || (this.mapId === 'room' ? this.ent('door') : null);
      if (!ex) return;
      x = ex.x; y = ex.y - 20;
    }
    const p = this.player;
    if (Math.hypot(x - p.x, y + 14 - p.y) < 22) return;
    const W = this.W, H = this.H, sx = x - this.cx, sy = y - this.cy;
    const bob = Math.round(Math.sin(this.t * 4) * 2);
    const pulse = 0.75 + 0.25 * Math.sin(this.t * 5);
    c.save();
    if (sx > 8 && sx < W - 8 && sy > 14 && sy < H - 6) {
      c.translate(Math.round(sx), Math.round(sy) + bob);
      c.rotate(Math.PI / 2);
    } else {
      const mx = W / 2, my = H / 2, a = Math.atan2(sy - my, sx - mx);
      const k = Math.min((W / 2 - 12) / Math.max(1e-3, Math.abs(Math.cos(a))), (H / 2 - 12) / Math.max(1e-3, Math.abs(Math.sin(a))));
      c.translate(Math.round(mx + Math.cos(a) * k), Math.round(my + Math.sin(a) * k));
      c.rotate(a);
      c.translate(bob, 0);
    }
    c.globalAlpha = pulse;
    c.fillStyle = '#05060d';
    c.beginPath(); c.moveTo(7, 0); c.lineTo(-5, -7); c.lineTo(-2, 0); c.lineTo(-5, 7); c.closePath(); c.fill();
    c.fillStyle = '#ffe27a';
    c.beginPath(); c.moveTo(5, 0); c.lineTo(-3, -5); c.lineTo(-1, 0); c.lineTo(-3, 5); c.closePath(); c.fill();
    c.restore();
  }

  groundKey() { return this.mapId + '|' + (this.mapId === 'town' ? this.flags.stage || 0 : 0) + '|' + [...(this.openTiles || [])].join(';') + '|' + (this.groundExtra || ''); }

  blinking(seed) { return (this.t + (Math.abs(seed) % 7) * 0.53) % 3.7 < 0.13; }

  // the player's chosen name, used by the {NAME} token in every line of text
  get playerName() { return (this.flags && this.flags.char && this.flags.char.name) || DEFAULT_CHAR.name; }
  fmt(text) { return typeof text === 'string' ? text.replace(/\{NAMEU\}/g, this.playerName.toUpperCase()).replace(/\{NAME\}/g, this.playerName) : text; }
  speakerName(who, sp) { return who === 'you' ? this.playerName : sp.name; }

  drawPlayer(c) {
    const p = this.player;
    const img = humanSprite('player', LOOKS.player, p.dir, p.frame, p.frame === 0 && this.blinking(0) ? 'blink' : 'stand');
    c.fillStyle = 'rgba(0,0,0,0.22)';
    c.fillRect(Math.round(p.x - 6 - this.cx), Math.round(p.y - 1 - this.cy), 12, 2);
    if (p.hidden) c.globalAlpha = 0.6;
    c.drawImage(img, Math.round(p.x - 9 - this.cx), Math.round(p.y - 25 - this.cy));
    c.globalAlpha = 1;
  }

  drawEnt(c, e) {
    const x = Math.round(e.x - this.cx), y = Math.round(e.y - this.cy);
    const a = e.alpha ?? 1;
    if (a <= 0) return;
    if (e.isNull) {
      const fl = hash(Math.floor(this.t * 20), 3, 1) < 0.06 ? 0.4 : 1;
      drawNull(c, x, y, this.t, a * fl, e.big || 1);
      return;
    }
    c.globalAlpha = a;
    if (e.npc) {
      if (e.shadow !== false) { c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x - 6, y - 1, 12, 2); }
      const pose = e.pose === 'stand' && e.frame === 0 && e.mode !== 'sleep' && this.blinking(e.x) ? 'blink' : e.pose;
      const img = humanSprite(e.look, LOOKS[e.look], e.dir, e.frame, pose);
      if (e.glitchy && hash(Math.floor(this.t * 12), e.x | 0, 2) < (e.glitchy || 0)) this.drawSliced(c, img, x - 9, y - 25);
      else c.drawImage(img, x - 9, y - 25);
      if (e.mode === 'sleep' && !e.awake) {
        const zt = (this.t * 0.6 + (e.x % 3)) % 2;
        c.globalAlpha = a * Math.max(0, 1 - zt / 2);
        pixText(c, 'z', x + 4 + Math.round(zt * 3), y - 28 - Math.round(zt * 8), '#e6e4f5');
      }
      if (e.mark) {
        const bob = Math.round(Math.sin(this.t * 4) * 1.5);
        c.fillStyle = '#08070d'; c.fillRect(x - 2, y - 36 + bob, 5, 8);
        c.fillStyle = e.mark === '?' ? '#8fd0ff' : '#ffe27a'; pixText(c, e.mark, x - 1, y - 35 + bob, c.fillStyle);
      }
    } else if (e.img) {
      const img = typeof e.img === 'function' ? e.img(e) : e.img;
      const dx = x + (e.ox ?? -Math.round(img.width / 2)), dy = y + (e.oy ?? -img.height);
      if (e.vanish) this.drawSliced(c, img, dx, dy, e.vanish);
      else c.drawImage(img, dx, dy);
    }
    if (e.draw) e.draw(c, x, y, this.t, e);
    if (e.sparkle) {
      const s = (this.t * 2 + e.x) % 1;
      c.fillStyle = s < 0.5 ? '#ffffff' : '#c8b8ff';
      c.fillRect(x + Math.round(Math.sin(this.t * 3 + e.x) * 6), y - 10 - Math.round(s * 10), 1, 1);
    }
    c.globalAlpha = 1;
  }

  drawSliced(c, img, x, y, amount = 0.5) {
    const h = img.height;
    for (let row = 0; row < h; row += 2) {
      const r = hash(row, Math.floor(this.t * 18), 5);
      if (r < amount * 0.5) continue;
      const off = r > 1 - amount * 0.6 ? Math.round((hash(row, Math.floor(this.t * 18), 6) - 0.5) * 12 * amount) : 0;
      c.drawImage(img, 0, row, img.width, 2, x + off, y + row, img.width, 2);
    }
  }

  drawTileObj(c, ch, tx, ty) {
    const x = tx * T - this.cx, y = ty * T - this.cy;
    const th = this.map.theme;
    if (ch === 'T') {
      const v = Math.floor(hash(tx, ty, 3) * 4);
      let kind = 'snow';
      if (th === 'forest') kind = hash(tx, ty, 9) < 0.25 ? 'grey' : 'dead';
      else if (th === 'town') { const st = this.flags.stage || 0; if (st >= 2 && hash(tx, ty, 5) < st * 0.2) kind = 'grey'; }
      const img = pine(kind, v);
      const sway = th === 'forest' && hash(tx, ty, 4) < 0.15 && hash(Math.floor(this.t * 9), tx, ty) < 0.08 ? 2 : 0;
      c.drawImage(img, x + 8 - 13 + sway, y + 16 - 35);
    } else if (ch === 'k') c.drawImage(PROPS.rock(), x - 1, y + 1);
    else if (ch === 'S') {
      const flick = this.hooks.rackFlicker && this.hooks.rackFlicker(tx, ty) && hash(Math.floor(this.t * 10), tx, 1) < 0.5;
      c.drawImage(PROPS.server((tx + ty) % 4, !!flick), x - 1, y + 16 - 32);
    } else if (ch === 'L') {
      const n = LOCKERS.indexOf(tx) + 1;
      c.drawImage(PROPS.locker(n, !!this.flags['locker' + n]), x, y + 16 - 32);
    } else if (ch === 'h') tallGrass(c, x, y, this.t, this.map.theme === 'forest' ? 1 : 0);
  }

  drawAnimatedTiles(c) {
    const g = this.map.grid, cx = this.cx, cy = this.cy;
    const tx0 = Math.max(0, Math.floor(cx / T)), tx1 = Math.min(g[0].length - 1, Math.floor((cx + this.W) / T));
    const ty0 = Math.max(0, Math.floor(cy / T)), ty1 = Math.min(g.length - 1, Math.floor((cy + this.H) / T));
    const fr = Math.floor(this.t * 6);
    for (let ty = ty0; ty <= ty1; ty++)
      for (let tx = tx0; tx <= tx1; tx++) {
        const ch = g[ty][tx];
        const x = tx * T - cx, y = ty * T - cy;
        if (ch === 'w') {
          // open water in the middle of the ice: moving ripples
          c.fillStyle = '#ffffff';
          const ph = (this.t * 0.8 + hash(tx, ty, 1) * 6) % 6;
          if (ph < 3) c.fillRect(x + 3 + Math.round(ph * 2), y + 6 + Math.floor(hash(tx, ty, 2) * 6), 3, 1);
          if (hash(tx, ty, fr % 7) < 0.05) c.fillRect(x + Math.floor(hash(fr, tx, ty) * 14), y + Math.floor(hash(ty, fr, tx) * 14), 1, 1);
        } else if (ch === 'x') {
          for (let i = 0; i < 3; i++) {
            if (hash(tx * 7 + i, ty, fr) < 0.5) continue;
            c.fillStyle = ['#ff2a6a', '#2ad0d0', '#e6e4f5'][i];
            c.fillRect(x + Math.floor(hash(i, tx, fr) * 14), y + Math.floor(hash(ty, i, fr) * 14), 1 + Math.floor(hash(fr, i, tx) * 4), 1);
          }
        } else if (ch === 'X') {
          const j = hash(tx, ty, fr) < 0.15 ? 1 : 0;
          c.fillStyle = '#050307'; c.fillRect(x + j, y - 4, 16, 20);
          c.fillStyle = '#ff2a3a'; c.fillRect(x + j, y - 4, 16, 1); c.fillRect(x + j, y + 15, 16, 1);
          c.fillStyle = '#2ad0d0'; c.fillRect(x + j, y - 4, 1, 20); c.fillRect(x + 15 + j, y - 4, 1, 20);
          for (let i = 0; i < 4; i++) { c.fillStyle = hash(i, tx, fr) < 0.5 ? '#8f74e0' : '#ff2a3a'; c.fillRect(x + 2 + Math.floor(hash(tx, i, fr) * 12), y - 2 + Math.floor(hash(i, ty, fr) * 16), 2, 1); }
        } else if (ch === 'v') {
          if (hash(tx, ty, Math.floor(this.t * 3)) < 0.1) { c.fillStyle = '#3fff9f'; c.fillRect(x + Math.floor(hash(tx, fr, 2) * 15), y + Math.floor(hash(fr, ty, 3) * 15), 1, 1); }
        }
      }
  }

  drawVoidStars(c) {
    const n = 40;
    for (let i = 0; i < n; i++) {
      const px = (hash(i, 1, 1) * this.W + this.t * (2 + hash(i, 2, 2) * 4)) % this.W;
      const py = (hash(i, 3, 3) * this.H - this.t * (3 + hash(i, 4, 4) * 6) + this.H * 10) % this.H;
      c.fillStyle = this.map.theme === 'final' ? (i % 5 ? '#3a1018' : '#ff2a3a') : '#1a5a3a';
      c.fillRect(Math.round(px), Math.round(py), 1, 1);
    }
  }

  drawWeather(c, dt) {
    const th = this.map.theme, W = this.W, H = this.H;
    const want = th === 'town' ? 70 : th === 'forest' ? 90 : th === 'facility' || th === 'room' || th === 'cabin' ? 24 : th === 'final' ? 40 : 0;
    while (this.weather.length < want) this.weather.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random(), k: Math.random() });
    if (this.weather.length > want) this.weather.length = want;
    const stage = this.flags.stage || 0;
    const still = this.freezeWeather;
    for (const w of this.weather) {
      if (still) { c.fillStyle = th === 'town' ? '#ffffff' : 'rgba(230,228,245,0.5)'; c.fillRect(Math.round(w.x), Math.round(w.y), 1, 1); continue; }
      if (th === 'town') {
        const bad = stage >= 2 && w.k < stage * 0.08;
        w.y += (bad ? -10 : 12 + w.s * 14) * dt;
        w.x += (Math.sin(this.t + w.k * 9) * 6 + 4) * dt;
        c.fillStyle = bad ? (w.k < 0.05 ? '#ff2a3a' : '#08070d') : w.s > 0.7 ? '#ffffff' : '#dfe8ff';
        c.fillRect(Math.round(w.x), Math.round(w.y), w.s > 0.8 ? 2 : 1, w.s > 0.8 ? 2 : 1);
      } else if (th === 'forest') {
        if (w.k < 0.7) {
          w.y += (160 + w.s * 60) * dt; w.x -= 40 * dt;
          c.fillStyle = 'rgba(150,160,220,0.35)';
          c.fillRect(Math.round(w.x), Math.round(w.y), 1, 4);
        } else if (w.k < 0.85) {
          w.y += 14 * dt; w.x += Math.sin(this.t * 2 + w.s * 9) * 18 * dt;
          c.fillStyle = w.s < 0.5 ? '#5a4a6a' : '#4a5a52';
          c.fillRect(Math.round(w.x), Math.round(w.y), 2, 1);
        } else {
          w.y -= 8 * dt;
          if (hash(Math.floor(this.t * 4), Math.floor(w.k * 100), 1) < 0.7) { c.fillStyle = w.s < 0.5 ? '#2ad0d0' : '#8f74e0'; c.fillRect(Math.round(w.x), Math.round(w.y), 1, 1); }
        }
      } else if (th === 'final') {
        w.y -= (6 + w.s * 10) * dt;
        c.fillStyle = w.k < 0.2 ? '#ff2a3a' : '#e6e4f5';
        c.globalAlpha = 0.5;
        c.fillRect(Math.round(w.x), Math.round(w.y), 1, 1);
        c.globalAlpha = 1;
      } else {
        w.y += Math.sin(this.t * 0.5 + w.k * 9) * 3 * dt; w.x += 3 * dt;
        c.fillStyle = 'rgba(230,228,245,0.35)';
        c.fillRect(Math.round(w.x), Math.round(w.y), 1, 1);
      }
      if (w.y > H + 4) { w.y = -4; w.x = Math.random() * W; }
      if (w.y < -6) { w.y = H + 2; w.x = Math.random() * W; }
      if (w.x > W + 4) w.x = -4;
      if (w.x < -6) w.x = W + 2;
    }
    // drifting cloud shadows over the town
    if (th === 'town') {
      c.fillStyle = 'rgba(40,50,90,0.07)';
      for (let i = 0; i < 3; i++) {
        const x = ((this.t * 6 + i * 260) % (W + 300)) - 150, y = (i * 97 + 40) % H;
        c.beginPath(); c.ellipse(x, y, 90, 34, 0, 0, Math.PI * 2); c.fill();
      }
    }
  }

  drawLighting(c, th) {
    let dark = this.darkOverride ?? this.map.dark;
    if (this.map.theme === 'town') dark += (this.flags.stage || 0) * 0.07;
    if (dark <= 0.01) return;
    const W = this.W, H = this.H;
    if (this.light.width !== W || this.light.height !== H) { this.light.width = W; this.light.height = H; }
    const l = this.light.getContext('2d');
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, W, H);
    l.fillStyle = th.dark;
    l.globalAlpha = Math.min(0.95, dark);
    l.fillRect(0, 0, W, H);
    l.globalAlpha = 1;
    l.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a = 1) => {
      const gr = l.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.55, `rgba(0,0,0,${a * 0.6})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      l.fillStyle = gr;
      l.fillRect(x - r, y - r, r * 2, r * 2);
    };
    const p = this.player;
    if (p.visible && this.mode === 'game') hole(p.x - this.cx, p.y - 10 - this.cy, (this.playerLight ?? th.light) + Math.sin(this.t * 3) * 1.5);
    const glows = [];
    for (const e of this.ents) {
      if (!e.light || e.hidden) continue;
      const L = typeof e.light === 'function' ? e.light(e, this.t) : e.light;
      if (!L || L.r <= 0) continue;
      const x = e.x + (L.dx || 0) - this.cx, y = e.y + (L.dy ?? -10) - this.cy;
      if (x < -L.r || y < -L.r || x > W + L.r || y > H + L.r) continue;
      hole(x, y, L.r, L.a ?? 1);
      if (L.col) glows.push([x, y, L.r, L.col]);
    }
    c.drawImage(this.light, 0, 0);
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, r, col] of glows) {
      const gr = c.createRadialGradient(x, y, 0, x, y, r * 0.8);
      gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gr;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    c.globalCompositeOperation = 'source-over';
  }

  drawPost(c, W, H) {
    const fx = this.fx;
    // static when the Null is close
    const st = Math.max(this.nullNear * 0.5, fx.static);
    if (st > 0.02) {
      const n = Math.floor(st * 220);
      for (let i = 0; i < n; i++) {
        c.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.6)';
        c.fillRect(Math.floor(Math.random() * W), Math.floor(Math.random() * H), 1 + Math.floor(Math.random() * 3), 1);
      }
      c.fillStyle = `rgba(80,0,10,${st * 0.35})`;
      c.fillRect(0, 0, W, H);
    }
    // slice glitch
    const gk = fx.glitch > 0 ? fx.glitchK : this.nullNear > 0.6 && Math.random() < 0.05 ? 0.3 : 0;
    if (gk > 0) {
      const slices = 2 + Math.floor(gk * 8);
      for (let i = 0; i < slices; i++) {
        const y = Math.floor(Math.random() * H), h = 1 + Math.floor(Math.random() * 10 * gk);
        const off = Math.round((Math.random() - 0.5) * 30 * gk);
        c.drawImage(this.canvas, 0, y, W, h, off, y, W, h);
      }
    }
    // RGB split
    if (fx.rgb > 0 && !this.settings.reduceFlash) {
      const tmp = this.tmp;
      if (tmp.width !== W || tmp.height !== H) { tmp.width = W; tmp.height = H; }
      const t = tmp.getContext('2d');
      t.globalCompositeOperation = 'source-over';
      t.clearRect(0, 0, W, H);
      t.drawImage(this.canvas, 0, 0);
      t.globalCompositeOperation = 'multiply';
      t.fillStyle = '#ff0000';
      t.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.35;
      c.drawImage(tmp, 2, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
    }
    // vignette
    const vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(0,0,0,${0.45 + this.nullNear * 0.3})`);
    c.fillStyle = vg;
    c.fillRect(0, 0, W, H);
    // scanlines
    c.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = 0; y < H; y += 2) c.fillRect(0, y, W, 1);
    // flicker
    if (this.flickerK && Math.random() < this.flickerK) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, 0, W, H); }
    if (fx.flash > 0) { c.fillStyle = `rgba(255,255,255,${Math.min(1, fx.flash / (fx.flashDur || 0.4))})`; c.fillRect(0, 0, W, H); }
    if (fx.fade > 0) { c.fillStyle = `rgba(0,0,0,${fx.fade})`; c.fillRect(0, 0, W, H); }
    if (fx.white > 0) { c.fillStyle = `rgba(240,238,250,${fx.white})`; c.fillRect(0, 0, W, H); }
  }

  // ================================================================ ground layer
  buildGround() {
    const g = this.map.grid, Wt = g[0].length, Ht = g.length;
    const cv = mk(Wt * T, Ht * T);
    const c = cv.getContext('2d');
    const th = this.map.theme;
    const stage = this.mapId === 'town' ? this.flags.stage || 0 : 0;
    for (let ty = 0; ty < Ht; ty++)
      for (let tx = 0; tx < Wt; tx++) {
        let ch = g[ty][tx];
        if (this.openTiles.has(tx + ',' + ty)) ch = th === 'facility' ? '.' : ',';
        this.drawGroundTile(c, th, ch, tx, ty, stage, g);
      }
    if (this.hooks.groundExtra) this.hooks.groundExtra(c, this.mapId);
    this.ground = cv;
    this.groundStage = this.groundKey();
  }

  drawGroundTile(c, th, ch, tx, ty, stage, g) {
    const x = tx * T, y = ty * T;
    const r = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(x + a, y + b, w, h); };
    const h = (s) => hash(tx, ty, s);
    const nb = (dx, dy) => (g[ty + dy] && g[ty + dy][tx + dx]) || ' ';
    if (th === 'town') {
      const snow = ['#e4ebf7', '#dbe0f0', '#ccc9de', '#b4adc8'][stage];
      const speck = shade(snow, -0.07);
      const base = () => {
        r(0, 0, 16, 16, snow);
        for (let i = 0; i < 4; i++) if (h(10 + i) < 0.5) r(Math.floor(h(20 + i) * 15), Math.floor(h(30 + i) * 15), 2, 1, speck);
        if (h(40) < 0.12) r(Math.floor(h(41) * 14), Math.floor(h(42) * 14), 1, 1, '#ffffff');
        if (stage >= 2 && h(43) < 0.04 * stage) for (let i = 0; i < 10; i++) r(Math.floor(h(50 + i) * 15), Math.floor(h(60 + i) * 15), 1, 1, h(70 + i) < 0.5 ? '#08070d' : '#8a8fb8');
      };
      if (ch === ',' || ch === 'T' || ch === 'f') {
        base();
        if (ch === 'T') { c.fillStyle = 'rgba(40,50,90,0.18)'; c.beginPath(); c.ellipse(x + 8, y + 15, 10, 3, 0, 0, Math.PI * 2); c.fill(); }
        if (ch === 'f') {
          const horiz = nb(-1, 0) === 'f' || nb(1, 0) === 'f';
          const col = '#7a4a36', colL = '#a8704e', out = '#08070d';
          if (horiz) { r(0, 5, 16, 5, out); r(0, 6, 16, 1, colL); r(0, 8, 16, 1, col); r(2, 2, 4, 12, out); r(3, 3, 2, 10, col); r(3, 3, 2, 1, '#ffffff'); r(10, 2, 4, 12, out); r(11, 3, 2, 10, col); r(11, 3, 2, 1, '#ffffff'); }
          else { r(5, 0, 6, 16, out); r(6, 0, 1, 16, colL); r(8, 0, 2, 16, col); r(4, 4, 8, 5, out); r(5, 5, 6, 3, col); r(5, 5, 6, 1, '#ffffff'); }
        }
      } else if (ch === '=') {
        r(0, 0, 16, 16, shade(snow, -0.1));
        for (let i = 0; i < 3; i++) if (h(80 + i) < 0.6) r(Math.floor(h(83 + i) * 14), Math.floor(h(86 + i) * 14), 2, 1, shade(snow, -0.17));
        if (h(90) < 0.3) { r(4, 3, 2, 3, shade(snow, -0.2)); r(9, 10, 2, 3, shade(snow, -0.2)); }
        for (const [dx, dy, ex, ey, ew, eh] of [[-1, 0, 0, 0, 1, 16], [1, 0, 15, 0, 1, 16], [0, -1, 0, 0, 16, 1], [0, 1, 0, 15, 16, 1]]) {
          const n = nb(dx, dy);
          if (n !== '=' && n !== 'p') r(ex, ey, ew, eh, shade(snow, -0.04));
        }
      } else if (ch === 'p') {
        r(0, 0, 16, 16, ['#a9aec8', '#a2a4bc', '#9a96b0', '#8a84a0'][stage]);
        r(0, 7, 16, 1, '#8a8fab'); r(0, 15, 16, 1, '#8a8fab');
        r((ty % 2) * 8 + 3, 0, 1, 7, '#8a8fab'); r(((ty + 1) % 2) * 8 + 3, 8, 1, 7, '#8a8fab');
        r(1, 1, 5, 1, '#c4c8de');
        if (h(5) < 0.25) r(Math.floor(h(6) * 10), Math.floor(h(7) * 10), 5, 3, snow);
      } else if (ch === 'w') {
        const edge = ['w'].includes(nb(0, -1)) && nb(0, 1) === 'w' && nb(-1, 0) === 'w' && nb(1, 0) === 'w';
        r(0, 0, 16, 16, edge ? '#3a7ab8' : '#a6d2f0');
        if (!edge) { r(2, 3, 6, 1, '#e6f4ff'); r(9, 9, 5, 1, '#e6f4ff'); if (h(3) < 0.5) r(4, 11, 1, 3, '#7ab0d8'); }
        else { r(0, 0, 16, 1, '#5a9ad0'); }
        if (nb(0, -1) !== 'w') r(0, 0, 16, 2, '#ffffff');
        if (nb(0, 1) !== 'w') r(0, 14, 16, 2, '#7aa6d0');
        if (nb(-1, 0) !== 'w') r(0, 0, 1, 16, '#7aa6d0');
        if (nb(1, 0) !== 'w') r(15, 0, 1, 16, '#7aa6d0');
      } else if (ch === 'v') {
        r(0, 0, 16, 16, '#05040a');
        r(0, 0, 16, 1, '#0f3a24'); r(0, 0, 1, 16, '#0f3a24');
        if (h(4) < 0.2) r(Math.floor(h(5) * 14), Math.floor(h(6) * 14), 2, 1, '#1a5a3a');
      } else base();
      return;
    }
    if (th === 'forest') {
      const ground = '#232a3c', moss = '#2b3a3e';
      if (ch === '.' ) {
        r(0, 0, 16, 16, '#353448');
        for (let i = 0; i < 3; i++) if (h(i) < 0.6) r(Math.floor(h(10 + i) * 14), Math.floor(h(20 + i) * 14), 2, 1, '#45445a');
        if (h(9) < 0.3) r(Math.floor(h(8) * 12), Math.floor(h(7) * 12), 3, 2, '#2a293a');
      } else if (ch === 'o' || ch === 'h') {
        r(0, 0, 16, 16, '#2a3244');
        for (let i = 0; i < 4; i++) if (h(30 + i) < 0.5) { const gx = Math.floor(h(40 + i) * 14), gy = Math.floor(h(50 + i) * 12); r(gx, gy, 1, 3, '#3e4c52'); r(gx + 1, gy + 1, 1, 2, '#4a5a5a'); }
      } else if (ch === 'x' || ch === 'X') {
        r(0, 0, 16, 16, '#150c1e');
        for (let i = 0; i < 6; i++) r(Math.floor(h(60 + i) * 14), Math.floor(h(70 + i) * 15), 1 + Math.floor(h(80 + i) * 4), 1, i % 2 ? '#5a1a5a' : '#1a3a4a');
      } else {
        r(0, 0, 16, 16, ground);
        if (h(1) < 0.4) r(Math.floor(h(2) * 12), Math.floor(h(3) * 12), 4, 2, moss);
        if (ch === 'T') { c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x + 8, y + 15, 10, 3, 0, 0, Math.PI * 2); c.fill(); }
      }
      return;
    }
    if (th === 'cabin') {
      if (ch === '.') {
        r(0, 0, 16, 16, '#7a4a2a');
        for (let yy = 0; yy < 16; yy += 4) { r(0, yy + 3, 16, 1, '#5a3418'); r(((ty * 5 + yy) * 7) % 16, yy, 1, 3, '#5a3418'); }
        r(0, 0, 16, 1, '#8a5a34');
      } else if (ch === 'W') {
        r(0, 0, 16, 16, '#6a3a1e');
        for (let yy = 0; yy < 13; yy += 4) { r(0, yy, 16, 3, '#8a5028'); r(0, yy, 16, 1, '#a0643a'); r(0, yy + 3, 16, 1, '#3a1e0e'); }
        r((tx * 5) % 12, 1, 2, 2, '#4a2a14');
        r(0, 13, 16, 3, '#3a2010'); r(0, 13, 16, 1, '#5a3418');
      } else r(0, 0, 16, 16, '#140a06');
      return;
    }
    if (th === 'room') {
      if (ch === '.') {
        r(0, 0, 16, 16, '#5a4038');
        for (let yy = 0; yy < 16; yy += 4) { r(0, yy + 3, 16, 1, '#46302a'); r(((ty * 4 + yy) * 7) % 16, yy, 1, 3, '#46302a'); }
        r(0, 0, 16, 1, '#6a4c42');
      } else if (ch === 'W') {
        r(0, 0, 16, 16, '#34345c');
        for (let xx = 2; xx < 16; xx += 6) r(xx, 0, 2, 13, '#2c2c50');
        r(0, 13, 16, 3, '#4a3430'); r(0, 13, 16, 1, '#6a4c42'); r(0, 0, 16, 1, '#4a4a78');
      } else r(0, 0, 16, 16, '#100e1a');
      return;
    }
    if (th === 'debug') {
      if (ch === '.') { r(0, 0, 16, 16, '#020604'); r(0, 0, 16, 1, '#0f3a24'); r(0, 0, 1, 16, '#0f3a24'); }
      else if (ch === 'W') { r(0, 0, 16, 16, '#03100a'); for (let yy = 2; yy < 16; yy += 4) r(0, yy, 16, 1, '#0a2a18'); r(0, 15, 16, 1, '#3fff9f'); }
      else r(0, 0, 16, 16, '#000');
      return;
    }
    if (th === 'facility') {
      if (ch === '.' || ch === 'c' || ch === 'S' || ch === 'L' || ch === 'D') {
        r(0, 0, 16, 16, '#232838');
        r(0, 0, 16, 1, '#2c3246'); r(0, 0, 1, 16, '#2c3246'); r(15, 0, 1, 16, '#1a1e2a'); r(0, 15, 16, 1, '#1a1e2a');
        r(2, 2, 1, 1, '#3a4058'); r(13, 13, 1, 1, '#3a4058');
        if (ch === 'c') { r(0, 6, 16, 2, '#14161f'); r(0, 9, 16, 1, '#2a4a7a'); }
      } else if (ch === 'd') {
        r(0, 0, 16, 16, '#232838');
        r(0, 2, 16, 10, '#08070d'); r(0, 3, 16, 7, '#3e4258'); r(0, 3, 16, 1, '#5a5e76'); r(0, 10, 16, 3, '#2a2e3e');
        if (h(1) < 0.5) r(3 + Math.floor(h(2) * 8), 4, 4, 3, '#d8d4c8');
      } else if (ch === 'W' || ch === 'P') {
        r(0, 0, 16, 16, '#1b1f2e');
        r(0, 0, 16, 1, '#2a3044'); r(7, 0, 1, 16, '#141826'); r(0, 12, 16, 2, '#24304a'); r(0, 12, 16, 1, '#3a5a8a');
        if (ch === 'P') { r(1, 2, 14, 9, '#222738'); r(2, 3, 1, 1, '#8a8fb8'); r(13, 3, 1, 1, '#8a8fb8'); r(2, 9, 1, 1, '#8a8fb8'); r(12, 8, 2, 2, '#08070d'); }
      } else r(0, 0, 16, 16, '#07080d');
      return;
    }
    if (th === 'final') {
      if (ch === 'r') {
        r(0, 0, 16, 16, '#0d0508');
        r(0, 0, 16, 1, '#2a0a12'); r(0, 0, 1, 16, '#2a0a12');
        if (h(1) < 0.1) r(Math.floor(h(2) * 14), Math.floor(h(3) * 14), 2, 1, '#5a0a1a');
      } else r(0, 0, 16, 16, '#000000');
    }
  }
}

export const G = new Engine();
if (typeof window !== 'undefined') window.__G = G; // handy for testing in the console
