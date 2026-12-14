import { drawSprite, ICON_COLORS } from './sprites.js';
import { sfx } from './sfx.js';
import { disc, treeSprites, TREE_BASE_X, TREE_BASE_Y } from './art.js';
import { drawOutlined, DEFAULT_LOOK, CANVAS_W, CANVAS_H, PAD_X, CH } from './character.js';
import { NPCS } from './npcs.js';

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * (amt > 0 ? 255 - v : v))));
  return `#${((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1)}`;
}
import {
  T, WT, HT, MAP, WATER, WALK, TREES, HOUSE, HOUSES, hash, tile, tileAt, baseAt, riverX, isBeach,
  depthAtTile, waterArea, regionName, MAP_COLORS, applyWorld, setTile, SHOP, BIN,
} from './world.js';

export let W = 320, H = 192;
export const TOOLS = ['rod', 'axe', 'pick'];
const WORLD_W = WT * T, WORLD_H = HT * T;
const START = { x: 18 * T, y: 13 * T + 10 };
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SWING = 0.3;
export const MAX_ENERGY = 100;
const DOOR = { tx: HOUSE.x + Math.floor(HOUSE.w / 2), ty: HOUSE.y + HOUSE.h - 1 };
const SHOP_DOOR = { tx: SHOP.x + 1, ty: SHOP.y + SHOP.h - 1 };
const PLACE_OK = new Set(['g', 'f', 's', 'p', 'q', 'e', 'c']);

// ---- house interior (room coordinates in tiles; walls are rows 0-1 and 7)
const ROOM_W = 10, ROOM_H = 8, ROOM_DOOR = 4;
const FURNITURE = [
  { id: 'bed', x: 1, y: 2, w: 1, h: 2 },
  { id: 'stand', x: 2, y: 2, w: 1, h: 1 },
  { id: 'counter', x: 5, y: 2, w: 2, h: 1 },
  { id: 'shelf', x: 8, y: 2, w: 1, h: 1 },
  { id: 'table', x: 6, y: 4, w: 2, h: 1 },
  { id: 'plant', x: 9, y: 6, w: 1, h: 1 },
  { id: 'plant', x: 0, y: 6, w: 1, h: 1 },
];
const BED_SPOT = { x: 2 * 16 + 8, y: 3 * 16 + 14, dir: 'left' };
const furnAt = (tx, ty) => FURNITURE.find((f) => tx >= f.x && tx < f.x + f.w && ty >= f.y && ty < f.y + f.h);

// grass colours per season: [base A, base B, blade dark, blade light]
const GRASS = {
  spring: ['#5fb83c', '#58b038', '#3a8a2a', '#8ee05a'],
  summer: ['#4ea83a', '#48a035', '#2f7a28', '#7cd04e'],
  fall: ['#c89a3a', '#c09236', '#8a6420', '#e8c060'],
  winter: ['#e8eef4', '#e2e9f0', '#c4d0dc', '#ffffff'],
};
const SWAMP_GRASS = {
  spring: ['#5a8a48', '#56843f', '#46703a', '#7aa45a'],
  summer: ['#5a8a48', '#56843f', '#46703a', '#7aa45a'],
  fall: ['#8a7a40', '#84743a', '#6a5a2a', '#a8984a'],
  winter: ['#c8d4d8', '#c2ced4', '#a8b8c0', '#e8f0f4'],
};
const FLOWERS = {
  spring: ['#f25f5c', '#ffe066', '#f5a3c7', '#70c1ff'],
  summer: ['#f25f5c', '#ffe066', '#e9d7ff', '#ff9a3a'],
  fall: ['#e8762a', '#c84a2a', '#f0c030', '#a83a2a'],
};

// tiny seeded random generator
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WATER_RGB = {
  w: [[70, 196, 214], [34, 120, 178]],
  l: [[70, 196, 214], [34, 120, 178]],
  v: [[72, 200, 210], [32, 130, 170]],
  o: [[64, 190, 226], [20, 90, 170]],
  k: [[78, 186, 220], [26, 96, 160]],
  m: [[104, 136, 84], [58, 84, 52]],
  u: [[64, 110, 160], [24, 44, 90]],
};

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export class Game {
  constructor(canvas, hooks) {
    this.ctx = canvas.getContext('2d');
    this.canvas = canvas;
    this.hooks = hooks;
    this.p = { ...START, dir: 'down', moving: false, anim: 0 };
    this.cam = { x: 0, y: 0 };
    this.keys = new Set();
    this.state = 'walk';
    this.tool = 'rod';
    this.t = 0;
    this.minutes = 360;
    this.acc = 0;
    this.paused = true;
    this.weather = 'sun';
    this.ripples = [];
    this.particles = [];
    this.dmg = new Map();
    this.shake = new Map();
    this.showMap = false;
    this.rain = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H }));
    this.minimap = makeCanvas(WT, HT);
    this.pc = makeCanvas(CANVAS_W, CANVAS_H);
    this.po = makeCanvas(CANVAS_W, CANVAS_H);
    this.energy = MAX_ENERGY;
    this.flies = Array.from({ length: 22 }, () => ({ x: Math.random(), y: Math.random(), ph: Math.random() * 6, vx: 0, vy: 0 }));
    this.look = DEFAULT_LOOK;
    this.dark = makeCanvas(W, H);
    this.season = 'spring';
    this.trees = treeSprites(this.season);
    this.rodLevel = 0;
    this.forage = [];
    this.npcMarks = {};
    this.clouds = Array.from({ length: 4 }, (_, i) => ({ x: Math.random() * WT * T, y: Math.random() * HT * T, r: 40 + i * 12 }));
    this.npcs = NPCS.map((n) => {
      let [hx, hy] = n.home;
      outer: for (let rad = 0; rad < 5; rad++)
        for (let dy = -rad; dy <= rad; dy++)
          for (let dx = -rad; dx <= rad; dx++)
            if (WALK.has(tile(hx + dx, hy + dy))) { hx += dx; hy += dy; break outer; }
      return {
        id: n.id, data: n, x: hx * T + 8, y: hy * T + 12, hx: hx * T + 8, hy: hy * T + 12,
        dir: 'down', moving: false, anim: 0, wait: Math.random() * 3, target: null,
        pc: makeCanvas(CANVAS_W, CANVAS_H), po: makeCanvas(CANVAS_W, CANVAS_H),
      };
    });
    this.redrawMinimap();

    this.onKeyDown = (e) => {
      if (e.target?.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
      if (e.repeat || this.paused) return;
      if (k === ' ') this.actionDown();
      else if (k === 'm') this.showMap = !this.showMap;
      else if (k === '1' || k === '2' || k === '3') this.setTool(TOOLS[+k - 1]);
      else this.keys.add(k);
    };
    this.onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === ' ') this.actionUp();
      else this.keys.delete(k);
    };
    this.onDown = (e) => {
      e.preventDefault();
      if (this.paused) return;
      if (this.indoors && this.state === 'walk') {
        const r = canvas.getBoundingClientRect();
        const mx = ((e.clientX - r.left) / r.width) * W + this.cam.x, my = ((e.clientY - r.top) / r.height) * H + this.cam.y;
        const bed = FURNITURE[0];
        if (mx >= bed.x * T && mx < (bed.x + bed.w) * T && my >= bed.y * T - 6 && my < (bed.y + bed.h) * T) {
          this.hooks.onUse?.('bed');
          return;
        }
      }
      this.actionDown();
    };
    this.onUp = () => this.actionUp();
    this.onWheel = (e) => {
      e.preventDefault();
      const i = TOOLS.indexOf(this.tool) + (e.deltaY > 0 ? 1 : -1);
      this.setTool(TOOLS[(i + TOOLS.length) % TOOLS.length]);
    };
    this.onBlur = () => { this.keys.clear(); this.holding = false; };
    addEventListener('keydown', this.onKeyDown);
    addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    addEventListener('pointerup', this.onUp);
    addEventListener('blur', this.onBlur);

    this.last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.update(dt);
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    removeEventListener('keydown', this.onKeyDown);
    removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('pointerdown', this.onDown);
    this.canvas.removeEventListener('wheel', this.onWheel);
    removeEventListener('pointerup', this.onUp);
    removeEventListener('blur', this.onBlur);
  }

  setLook(look) { this.look = look || DEFAULT_LOOK; }

  resize(w, h) {
    W = w; H = h;
    this.dark = makeCanvas(w, h);
    this.canvas.width = w;
    this.canvas.height = h;
    this.rain = Array.from({ length: Math.round((w * h) / 900) }, () => ({ x: Math.random() * W, y: Math.random() * H }));
  }

  snapshot() {
    return { minutes: this.minutes, x: Math.round(this.p.x), y: Math.round(this.p.y), dir: this.p.dir, tool: this.tool, energy: Math.round(this.energy), indoors: !!this.indoors };
  }

  restore(s) {
    if (!s) return;
    this.minutes = s.minutes ?? 360;
    this.energy = s.energy ?? MAX_ENERGY;
    this.hooks.onEnergy?.(this.energy);
    if (s.indoors) { this.indoors = true; Object.assign(this.p, { x: s.x, y: s.y, dir: s.dir || 'down' }); if (!this.canStandIn(s.x, s.y)) Object.assign(this.p, BED_SPOT); }
    else if (this.canStand(s.x, s.y)) { this.indoors = false; Object.assign(this.p, { x: s.x, y: s.y, dir: s.dir || 'down' }); this.camSnap = true; }
    if (TOOLS.includes(s.tool)) { this.tool = s.tool; this.hooks.onTool?.(s.tool); }
    this.hooks.onClock(this.minutes - (this.minutes % 10));
  }

  redrawMinimap() {
    const x = this.minimap.getContext('2d');
    for (let ty = 0; ty < HT; ty++)
      for (let tx = 0; tx < WT; tx++) {
        x.fillStyle = MAP_COLORS[MAP[ty][tx]] || '#000';
        x.fillRect(tx, ty, 1, 1);
      }
  }

  // ---------------------------------------------------------------- public
  setPaused(p) {
    this.paused = p;
    this.holding = false;
    this.keys.clear();
    if (p && this.state === 'charge') this.setState('walk');
  }
  setWeather(w) { this.weather = w; }
  setSeason(s) { if (s !== this.season) { this.season = s; this.trees = treeSprites(s); } }
  setRod(n) { this.rodLevel = n || 0; }
  setNpcMarks(m) { this.npcMarks = m || {}; }
  setObjects(list) {
    this.objects = list || [];
    this.objAtMap = new Map(this.objects.map((o) => [o.x + ',' + o.y, o]));
  }
  objAt(tx, ty) { return this.objAtMap?.get(tx + ',' + ty); }
  startPlace(kind) { if (this.indoors) { this.hooks.onToast?.('Go outside to place things.'); return; } this.placing = kind; this.hooks.onToast?.('SPACE to place · ESC to cancel'); }
  cancelPlace() { this.placing = null; }
  canPlace(tx, ty) {
    const t = tile(tx, ty);
    if (!PLACE_OK.has(t) || this.objAt(tx, ty)) return false;
    const pt = [Math.floor(this.p.x / T), Math.floor((this.p.y - 2) / T)];
    if (pt[0] === tx && pt[1] === ty) return false;
    if (tx === DOOR.tx && ty === DOOR.ty + 1) return false;
    if (ty === SHOP_DOOR.ty + 1 && tx >= SHOP.x && tx < SHOP.x + SHOP.w) return false;
    if (Math.abs(tx - BIN.x) + Math.abs(ty - BIN.y) <= 1) return false;
    if (this.npcs.some((n) => Math.floor(n.x / T) === tx && Math.floor((n.y - 2) / T) === ty)) return false;
    return true;
  }
  faceNpc(id) {
    const n = this.npcs.find((q) => q.id === id);
    if (!n) return;
    const dx = this.p.x - n.x, dy = this.p.y - n.y;
    n.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    n.moving = false; n.target = null; n.wait = 3;
  }

  updateNpcs(dt) {
    for (const n of this.npcs) {
      if (n.target) {
        const dx = n.target[0] - n.x, dy = n.target[1] - n.y, d = Math.hypot(dx, dy);
        if (d < 1.5) { n.target = null; n.moving = false; n.wait = 1.5 + Math.random() * 4; continue; }
        const sp = 28 * dt, nx = n.x + (dx / d) * sp, ny = n.y + (dy / d) * sp;
        if (!this.canStand(nx, ny) || Math.hypot(nx - this.p.x, ny - this.p.y) < 10) {
          n.target = null; n.moving = false; n.wait = 1; continue;
        }
        n.x = nx; n.y = ny; n.moving = true; n.anim += dt;
        n.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      } else {
        n.wait -= dt;
        if (n.wait <= 0) {
          const rad = n.data.radius * T;
          const tx = n.hx + (Math.random() * 2 - 1) * rad, ty = n.hy + (Math.random() * 2 - 1) * rad;
          if (this.canStand(tx, ty)) n.target = [tx, ty];
          else n.wait = 0.5;
        }
      }
    }
  }

  // Scatter today's forage items (same spots for the whole day).
  spawnForage(day, picked, byId) {
    const rand = rng(day * 9973 + 17);
    const taken = new Set(picked || []);
    const out = [];
    const used = new Set();
    for (let tries = 0; tries < 3000 && out.length < 26; tries++) {
      const tx = Math.floor(rand() * WT), ty = Math.floor(rand() * HT);
      const c = MAP[ty][tx], b = baseAt(tx, ty);
      if (!'gsqcf'.includes(c) || used.has(tx + ',' + ty)) continue;
      let id = null;
      if (b === 'c') id = 'quartz';
      else if (b === 's' && isBeach(tx, ty)) id = rand() < 0.7 ? 'shell' : 'coral';
      else if (b === 'q' || (b === 'g' && tx > riverX(ty) + 4)) id = this.season === 'winter' ? null : 'mushroom';
      else if (b === 'g' || b === 'f') id = this.season === 'spring' ? 'daffodil' : this.season === 'winter' ? null : 'berry';
      if (!id || !byId[id]) continue;
      const key = `${day}:${tx},${ty}`;
      used.add(tx + ',' + ty);
      if (taken.has(key)) continue;
      out.push({ key, id, fish: byId[id], x: tx * T + 8, y: ty * T + 13 });
    }
    this.forage = out;
  }
  setTool(t) {
    if (!TOOLS.includes(t) || t === this.tool) return;
    if (['charge', 'fly', 'wait', 'bite', 'reel', 'swing'].includes(this.state)) return;
    this.tool = t;
    sfx.click();
    this.hooks.onTool?.(t);
  }
  loadWorld(changes) {
    applyWorld(changes);
    this.dmg.clear();
    this.redrawMinimap();
  }
  newDay(weather, changes, passedOut) {
    this.energy = passedOut ? Math.round(MAX_ENERGY * 0.6) : MAX_ENERGY;
    this.hooks.onEnergy?.(this.energy);
    this.weather = weather;
    this.minutes = 360;
    this.dayEnding = false;
    this.cancelLine();
    if (changes) this.loadWorld(changes);
    this.wakeAtHome();
  }
  wakeAtHome() {
    this.indoors = true;
    this.placing = null;
    Object.assign(this.p, BED_SPOT);
    this.area = 'Your House'; this.hooks.onArea?.(this.area);
  }
  enterHouse() {
    this.indoors = true;
    this.placing = null;
    Object.assign(this.p, { x: ROOM_DOOR * T + 8, y: 7 * T + 4, dir: 'up' });
    this.area = 'Your House'; this.hooks.onArea?.(this.area);
    sfx.click();
  }
  exitHouse() {
    this.hooks.onEvent?.('exit');
    this.indoors = false;
    Object.assign(this.p, { x: DOOR.tx * T + 8, y: (DOOR.ty + 1) * T + 10, dir: 'down' });
    this.camSnap = true;
    sfx.click();
  }
  canStandIn(x, y) {
    return [[x - 4, y - 3], [x + 4, y - 3], [x - 4, y], [x + 4, y]].every(([a, b]) => {
      const tx = Math.floor(a / T), ty = Math.floor(b / T);
      if (tx < 0 || tx >= ROOM_W) return false;
      if (ty === 7) return tx === ROOM_DOOR;
      return ty >= 2 && ty < 7 && !furnAt(tx, ty);
    });
  }
  updateIndoor(dt) {
    const p = this.p, k = this.keys;
    let dx = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    let dy = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0);
    p.moving = !!(dx || dy);
    if (p.moving) {
      if (dx && dy) { dx *= 0.707; dy *= 0.707; }
      p.dir = dx ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      const sp = 60 * dt;
      if (this.canStandIn(p.x + dx * sp, p.y)) p.x += dx * sp;
      if (this.canStandIn(p.x, p.y + dy * sp) || p.y + dy * sp > 7 * T + 8) p.y += dy * sp;
      p.anim += dt;
    }
    if (p.moving) this.hooks.onEvent?.('move');
    if (p.y > 7 * T + 12) { this.exitHouse(); return; }
    const [fx, fy] = this.facingTile();
    const f = furnAt(fx, fy);
    const near = f?.id === 'bed' ? 'bed' : null;
    if (near !== this.interact) { this.interact = near; this.hooks.onInteract?.(near); }
  }
  setState(s) { this.state = s; this.hooks.onState?.(s, this.tool); }

  // ---------------------------------------------------------------- input
  actionDown() {
    this.holding = true;
    if (this.state === 'walk' && this.indoors) {
      this.holding = false;
      if (this.interact) this.hooks.onUse?.(this.interact);
      return;
    }
    if (this.state === 'walk') {
      if (this.placing) {
        this.holding = false;
        const [tx, ty] = this.facingTile();
        if (this.canPlace(tx, ty)) { sfx.thud(); this.hooks.onPlace?.(this.placing, tx, ty); this.placing = null; }
        else { sfx.fail(); this.hooks.onToast?.("Can't place that here."); }
        return;
      }
      if (this.interact) { this.holding = false; this.hooks.onUse?.(this.interact); return; }
      if (this.energy < 2) { sfx.thud(); this.hooks.onToast('Too tired... eat something or go to bed.'); return; }
      if (this.tool === 'rod') { this.power = 0; this.powerDir = 1; this.setState('charge'); }
      else this.startSwing();
    } else if (this.state === 'wait') this.cancelLine();
    else if (this.state === 'bite') this.hook();
  }
  actionUp() {
    this.holding = false;
    if (this.state === 'charge') this.cast();
  }

  // ---------------------------------------------------------------- tools
  facingTile() {
    const [vx, vy] = DIRS[this.p.dir];
    return [Math.floor((this.p.x + vx * 12) / T), Math.floor((this.p.y - 4 + vy * 12) / T)];
  }

  useEnergy(n) {
    this.energy = Math.max(0, this.energy - n);
    this.hooks.onEnergy?.(this.energy);
  }
  addEnergy(n) {
    this.energy = Math.min(MAX_ENERGY, this.energy + n);
    this.hooks.onEnergy?.(this.energy);
  }

  startSwing() {
    if (this.energy < 2) { this.holding = false; this.setState('walk'); this.hooks.onToast('Too tired... eat something or go to bed.'); return; }
    this.useEnergy(2);
    this.swingT = 0;
    this.hitDone = false;
    this.target = this.facingTile();
    sfx.swish();
    this.setState('swing');
  }

  burst(x, y, cols, n = 8, up = 60) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x, y, vx: (Math.random() - 0.5) * 70, vy: -Math.random() * up - 10,
        t: 0, max: 0.5 + Math.random() * 0.4, col: cols[Math.floor(Math.random() * cols.length)],
        size: Math.random() < 0.3 ? 2 : 1, floaty: false,
      });
    }
  }

  hit() {
    const [tx, ty] = this.target;
    const c = tile(tx, ty), key = `${tx},${ty}`;
    const cx = tx * T + 8, cy = ty * T + 8;
    const add = () => { const d = (this.dmg.get(key) || 0) + 1; this.dmg.set(key, d); return d; };
    const done = (newTile, item, amount) => {
      this.dmg.delete(key);
      setTile(tx, ty, newTile);
      const m = this.minimap.getContext('2d');
      m.fillStyle = MAP_COLORS[newTile]; m.fillRect(tx, ty, 1, 1);
      this.hooks.gather({ x: tx, y: ty, tile: newTile, item, amount });
      this.floatText(`+${amount} ${item}`, cx, cy - 10);
    };

    if (this.tool === 'axe') {
      if (TREES.has(c)) {
        this.hooks.onEvent?.('chop');
        sfx.chop();
        this.shake.set(key, 0.25);
        this.burst(cx, cy - 6, ['#2a6a30', '#3c8a3a', '#5fb050'], 6);
        this.burst(cx, cy + 4, ['#c9925a', '#9a6234'], 3, 40);
        if (add() >= 3) {
          sfx.fell();
          this.burst(cx, cy - 14, ['#2a6a30', '#3c8a3a', '#5fb050', '#8fd16a'], 26, 90);
          done('S', 'wood', 3);
        }
      } else if (c === 'S') {
        sfx.chop();
        this.burst(cx, cy + 4, ['#c9925a', '#9a6234', '#7a4a28'], 6, 40);
        if (add() >= 2) { sfx.pop(); done('g', 'wood', 1); }
      } else if (c === 'r' || c === 'O') {
        sfx.mine(); this.hooks.onToast('Use the pickaxe on rocks.');
      }
    } else if (this.tool === 'pick') {
      if (c === 'r' || c === 'O') this.hooks.onEvent?.('mine');
      if (c === 'r') {
        sfx.mine();
        this.shake.set(key, 0.2);
        this.burst(cx, cy + 3, ['#8d8d96', '#b5b5bd', '#6a6a73'], 7, 60);
        if (add() >= 3) { sfx.pop(); this.burst(cx, cy + 3, ['#8d8d96', '#b5b5bd', '#6a6a73'], 16, 80); done('g', 'stone', 2); }
      } else if (c === 'O') {
        sfx.mine();
        this.shake.set(key, 0.2);
        this.burst(cx, cy + 3, ['#d8843a', '#f0b070', '#6a6a73'], 7, 60);
        if (add() >= 4) { sfx.pop(); this.burst(cx, cy + 3, ['#d8843a', '#f0b070', '#fff0c0'], 18, 80); done('g', 'ore', 1); }
      } else if (TREES.has(c) || c === 'S') {
        sfx.chop(); this.hooks.onToast('Use the axe on trees.');
      }
    }
  }

  floatText(text, x, y) {
    this.particles.push({ text, x, y, vx: 0, vy: -18, t: 0, max: 1.1, floaty: true });
  }

  // ---------------------------------------------------------------- fishing
  hand() {
    const { x, y, dir } = this.p;
    return { down: [x + 5, y - 7], up: [x - 5, y - 9], left: [x - 1, y - 8], right: [x + 1, y - 8] }[dir];
  }
  rodTip() {
    const { x, y, dir } = this.p;
    return { down: [x + 9, y + 2], up: [x - 4, y - 28], left: [x - 16, y - 21], right: [x + 16, y - 21] }[dir];
  }

  cast() {
    this.hooks.onEvent?.('cast');
    const [vx, vy] = DIRS[this.p.dir];
    const dist = 20 + this.power * 100;
    const [sx, sy] = this.rodTip();
    const tx = clamp(this.p.x + vx * dist, 4, WORLD_W - 4);
    const ty = clamp(this.p.y - 4 + vy * dist, 4, WORLD_H - 4);
    this.bob = { sx, sy, tx, ty, x: sx, y: sy, k: 0 };
    this.useEnergy(2);
    sfx.cast();
    this.setState('fly');
  }

  land() {
    const { tx, ty } = this.bob;
    const c = tileAt(tx, ty);
    if (!WATER.has(c)) {
      sfx.thud();
      this.hooks.onToast('Cast into the water!');
      this.cancelLine();
      return;
    }
    sfx.splash();
    this.ripple(tx, ty, 1);
    this.burst(tx, ty, ['#e2f4fc', '#a6dcf3'], 6, 40);
    this.waitT = 0;
    this.waitFor = 1.5 + Math.random() * 4.5;
    this.pending = null;
    const id = (this.castId = (this.castId || 0) + 1);
    const depth = depthAtTile(Math.floor(tx / T), Math.floor(ty / T));
    this.hooks.requestCast({ depth, hour: this.minutes / 60, area: waterArea(c) })
      .then((r) => { if (this.castId === id) this.pending = r; })
      .catch(() => { if (this.castId === id) { this.hooks.onToast('Cannot reach the Python server.'); this.cancelLine(); } });
    this.setState('wait');
  }

  cancelLine() {
    this.castId = (this.castId || 0) + 1;
    this.bob = null;
    this.pending = null;
    this.mg = null;
    this.setState('walk');
  }

  hook() {
    const f = this.pending.fish;
    if (f.trash) return this.succeed(false);
    const d = f.difficulty / 100, barH = 140, zoneH = Math.round(46 - d * 20 + this.rodLevel * 8);
    this.mg = {
      f, d, barH, zoneH, zoneY: barH - zoneH, zoneV: 0, fishY: barH * 0.65, fy: barH * 0.65,
      target: barH / 2, fishT: 0, progress: 0.3, perfect: true, tick: 0, y: Math.round((H - barH - 10) / 2),
    };
    sfx.hook();
    this.setState('reel');
  }

  pickTarget(m) {
    let mode = m.f.behavior;
    if (mode === 'mixed') mode = ['smooth', 'dart', 'sinker', 'floater'][Math.floor(Math.random() * 4)];
    m.mode = mode;
    const B = m.barH, r = Math.random();
    if (mode === 'dart') { m.target = r < 0.5 ? 6 + Math.random() * B * 0.4 : B * 0.6 + Math.random() * B * 0.4; m.fishT = 0.25 + Math.random() * 0.7; }
    else if (mode === 'sinker') { m.target = r < 0.75 ? B * 0.55 + Math.random() * B * 0.45 : Math.random() * B * 0.5; m.fishT = 0.5 + Math.random(); }
    else if (mode === 'floater') { m.target = r < 0.75 ? Math.random() * B * 0.45 : B * 0.5 + Math.random() * B * 0.5; m.fishT = 0.5 + Math.random(); }
    else { m.target = Math.random() * B; m.fishT = 0.6 + Math.random() * 1.2 - m.d * 0.4; }
    m.target = clamp(m.target, 6, B - 6);
    if (Math.random() < m.d * 0.25) m.fishT *= 0.5;
  }

  succeed(perfect) {
    this.hooks.onEvent?.('catch');
    const p = this.pending;
    this.showFish = p.fish;
    this.showT = 1.6;
    this.castId++;
    if (this.bob) this.burst(this.bob.x, this.bob.y, ['#e2f4fc', '#a6dcf3'], 10, 60);
    this.bob = null; this.mg = null; this.pending = null;
    sfx.catch();
    this.hooks.reportCatch({ token: p.token, perfect }).catch(() => this.hooks.onToast('Could not save the catch.'));
    this.setState('show');
  }

  ripple(x, y, big = 0) { this.ripples.push({ x, y, t: 0, max: big ? 1 : 0.6 }); }

  // ---------------------------------------------------------------- update
  update(dt) {
    this.t += dt;
    for (const r of this.ripples) r.t += dt;
    this.ripples = this.ripples.filter((r) => r.t < r.max);
    for (const q of this.particles) {
      q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt;
      if (!q.floaty) q.vy += 220 * dt;
    }
    this.particles = this.particles.filter((q) => q.t < q.max);
    for (const [k, v] of this.shake) { if (v - dt <= 0) this.shake.delete(k); else this.shake.set(k, v - dt); }

    if (this.weather === 'rain') {
      for (const d of this.rain) {
        d.y += 170 * dt; d.x -= 40 * dt;
        if (d.y > H) { d.y = -4; d.x = Math.random() * (W + 40); }
      }
      if (Math.random() < dt * 10) {
        const rx = this.cam.x + Math.random() * W, ry = this.cam.y + Math.random() * H;
        if (WATER.has(tileAt(rx, ry))) this.ripple(rx, ry);
      }
    }
    for (const f of this.flies) {
      f.vx += (Math.random() - 0.5) * dt * 0.6; f.vy += (Math.random() - 0.5) * dt * 0.6;
      f.vx *= 0.97; f.vy *= 0.97;
      f.x = (f.x + f.vx * dt + 1) % 1; f.y = (f.y + f.vy * dt + 1) % 1;
    }
    if (this.paused) { this.updateCam(dt); return; }

    // clock: 10 game minutes every 7 real seconds
    if (!this.dayEnding) {
      this.acc += dt;
      while (this.acc >= 0.7) {
        this.acc -= 0.7;
        this.minutes++;
        if (this.minutes % 10 === 0) this.hooks.onClock(this.minutes);
      }
      if (this.minutes >= 26 * 60) { this.dayEnding = true; this.hooks.onDayEnd(); }
    }

    this.updateNpcs(dt);
    const p = this.p;
    switch (this.state) {
      case 'walk': {
        if (this.indoors) { this.updateIndoor(dt); break; }
        const k = this.keys;
        let dx = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
        let dy = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0);
        p.moving = !!(dx || dy);
        if (p.moving) {
          if (dx && dy) { dx *= 0.707; dy *= 0.707; }
          p.dir = dx ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
          const sp = (k.has('shift') ? 100 : 66) * dt;
          if (this.canStand(p.x + dx * sp, p.y) && !this.blockedByNpc(p.x + dx * sp, p.y)) p.x += dx * sp;
          if (this.canStand(p.x, p.y + dy * sp) && !this.blockedByNpc(p.x, p.y + dy * sp)) p.y += dy * sp;
          p.anim += dt;
        }
        if (p.moving && k.has('shift') && Math.random() < dt * 14) {
          this.particles.push({ x: p.x + (Math.random() - 0.5) * 6, y: p.y - 1, vx: (Math.random() - 0.5) * 20, vy: -20, t: 0, max: 0.35, col: 'rgba(230,215,180,0.8)', size: 2 });
        }
        const [fx, fy] = this.facingTile();
        let near = null;
        const [vx, vy] = DIRS[p.dir];
        const ax = p.x + vx * 10, ay = p.y - 4 + vy * 10;
        const npc = this.npcs.find((n) => Math.hypot(n.x - ax, n.y - 5 - ay) < 13);
        if (npc) near = 'npc:' + npc.id;
        else if (p.dir === 'up' && fx === DOOR.tx && fy === DOOR.ty) near = 'door';
        else if (p.dir === 'up' && fy === SHOP_DOOR.ty && fx >= SHOP.x && fx < SHOP.x + SHOP.w) near = 'shop';
        else if (tile(fx, fy) === 'X') near = 'bin';
        else if (this.objAt(fx, fy)) near = 'obj:' + this.objAt(fx, fy).id;
        if (this.placing) near = null;
        // walking into your own front door goes inside
        if (near === 'door' && p.moving && !this.placing) { this.enterHouse(); break; }
        if (near !== this.interact) { this.interact = near; this.hooks.onInteract?.(near); }

        // pick up forage by walking over it
        for (let i = this.forage.length - 1; i >= 0; i--) {
          const f = this.forage[i];
          if (Math.abs(f.x - p.x) < 9 && Math.abs(f.y - p.y) < 8) {
            this.forage.splice(i, 1);
            sfx.pop();
            this.burst(f.x, f.y - 4, ['#fff6c8', '#ffe066'], 8, 50);
            this.floatText(`+ ${f.fish.name}`, f.x, f.y - 16);
            this.hooks.onPickup?.(f);
          }
        }
        const area = regionName(p.x, p.y);
        if (area !== this.area) { this.area = area; this.hooks.onArea?.(area); }
        break;
      }
      case 'swing':
        this.swingT += dt;
        if (!this.hitDone && this.swingT > SWING * 0.5) { this.hitDone = true; this.hit(); }
        if (this.swingT >= SWING) {
          if (this.holding) this.startSwing();
          else this.setState('walk');
        }
        break;
      case 'charge':
        this.power += dt * 1.3 * this.powerDir;
        if (this.power > 1) { this.power = 1; this.powerDir = -1; }
        if (this.power < 0) { this.power = 0; this.powerDir = 1; }
        break;
      case 'fly': {
        const b = this.bob;
        b.k = Math.min(1, b.k + dt / 0.5);
        b.x = b.sx + (b.tx - b.sx) * b.k;
        b.y = b.sy + (b.ty - b.sy) * b.k - Math.sin(Math.PI * b.k) * 26;
        if (b.k >= 1) this.land();
        break;
      }
      case 'wait':
        this.waitT += dt;
        if (Math.random() < dt * 0.6) { this.nibble = 0.15; this.ripple(this.bob.x, this.bob.y); sfx.nibble(); }
        if (this.waitT >= this.waitFor && this.pending) {
          const f = this.pending.fish;
          this.biteT = f.trash ? 1.1 : 1.0 - (f.difficulty / 100) * 0.35;
          this.ripple(this.bob.x, this.bob.y, 1);
          sfx.bite();
          this.setState('bite');
        }
        break;
      case 'bite':
        this.biteT -= dt;
        if (this.biteT <= 0) { sfx.fail(); this.hooks.onToast('Too slow... it got away.'); this.cancelLine(); }
        break;
      case 'reel': {
        const m = this.mg;
        m.zoneV = clamp(m.zoneV + (this.holding ? -420 : 300) * dt, -170, 200);
        m.zoneY += m.zoneV * dt;
        const maxY = m.barH - m.zoneH;
        if (m.zoneY > maxY) { m.zoneY = maxY; m.zoneV = m.zoneV > 60 ? -m.zoneV * 0.35 : 0; }
        if (m.zoneY < 0) { m.zoneY = 0; m.zoneV = Math.max(0, m.zoneV); }

        m.fishT -= dt;
        if (m.fishT <= 0) this.pickTarget(m);
        const speed = (1.1 + m.d * 3.2) * (m.mode === 'dart' ? 1.9 : 1);
        m.fishY += (m.target - m.fishY) * Math.min(1, dt * speed);
        m.fy = clamp(m.fishY + Math.sin(this.t * (4 + m.d * 6)) * (1 + m.d * 3), 4, m.barH - 4);

        m.inZone = m.fy >= m.zoneY && m.fy <= m.zoneY + m.zoneH;
        if (m.inZone) {
          m.progress += 0.3 * dt;
          m.tick += dt;
          if (m.tick > 0.12) { m.tick = 0; sfx.tick(); }
        } else {
          m.progress -= (0.2 + m.d * 0.12) * dt;
          m.perfect = false;
        }
        if (m.progress >= 1) this.succeed(m.perfect);
        else if (m.progress <= 0) { sfx.fail(); this.hooks.onToast('The fish escaped!'); this.cancelLine(); }
        break;
      }
      case 'show':
        this.showT -= dt;
        if (this.showT <= 0) this.setState('walk');
        break;
    }
    if (this.nibble > 0) this.nibble -= dt;

    this.updateCam(dt);
  }

  updateCam(dt) {
    const p = this.p;
    if (this.indoors) {
      this.cam.x = -Math.floor((W - ROOM_W * T) / 2);
      this.cam.y = -Math.floor((H - ROOM_H * T) / 2);
      this.camSnap = true;
      return;
    }
    // smooth follow camera
    const tx = clamp(p.x - W / 2, 0, Math.max(0, WORLD_W - W));
    const ty = clamp(p.y - 8 - H / 2, 0, Math.max(0, WORLD_H - H));
    const k = this.camSnap ? 1 : Math.min(1, dt * 7);
    this.camSnap = false;
    this.camF = this.camF || { x: tx, y: ty };
    this.camF.x += (tx - this.camF.x) * k;
    this.camF.y += (ty - this.camF.y) * k;
    this.cam.x = Math.round(this.camF.x);
    this.cam.y = Math.round(this.camF.y);
  }

  blockedByNpc(x, y) {
    return this.npcs.some((n) => Math.abs(n.x - x) < 8 && Math.abs(n.y - y) < 5);
  }

  canStand(x, y) {
    if (x < 4 || x > WORLD_W - 4 || y < 4 || y > WORLD_H) return false;
    return [[x - 4, y - 3], [x + 4, y - 3], [x - 4, y], [x + 4, y]].every(
      ([a, b]) => WALK.has(tileAt(a, b)) && !this.objAt(Math.floor(a / T), Math.floor(b / T)),
    );
  }

  // ---------------------------------------------------------------- draw
  draw() {
    const c = this.ctx, cam = this.cam;
    c.imageSmoothingEnabled = false;
    if (this.indoors) { this.drawIndoor(); return; }
    c.save();
    c.translate(-cam.x, -cam.y);

    const tx0 = Math.floor(cam.x / T), ty0 = Math.floor(cam.y / T);
    const tx1 = tx0 + Math.ceil(W / T), ty1 = ty0 + Math.ceil(H / T);
    for (let ty = ty0; ty <= ty1; ty++)
      for (let tx = tx0; tx <= tx1; tx++)
        if (ty < HT && tx < WT) this.drawTile(tx, ty);

    for (const r of this.ripples) this.drawRipple(r);

    // depth-sorted tall objects (trees, house, player)
    const objs = [];
    for (let ty = ty0; ty <= Math.min(HT - 1, ty1 + 2); ty++)
      for (let tx = Math.max(0, tx0 - 1); tx <= Math.min(WT - 1, tx1 + 1); tx++)
        if (TREES.has(MAP[ty][tx])) objs.push({ y: ty * T + 15, draw: () => this.drawTree(tx, ty) });
        else if (MAP[ty][tx] === 'F') objs.push({ y: ty * T + 12, draw: () => this.drawFence(tx, ty) });
    for (const hs of HOUSES) {
      if ((hs.x + hs.w + 1) * T < cam.x || (hs.x - 1) * T > cam.x + W || (hs.y + hs.h) * T < cam.y || (hs.y - 1) * T > cam.y + H) continue;
      objs.push({ y: (hs.y + hs.h) * T - 1, draw: () => this.drawHouse(hs) });
    }
    for (const n of this.npcs) {
      if (n.x < cam.x - 20 || n.x > cam.x + W + 20 || n.y < cam.y - 10 || n.y > cam.y + H + 30) continue;
      objs.push({ y: n.y, draw: () => this.drawNpc(n) });
    }
    objs.push({ y: (SHOP.y + SHOP.h) * T - 1, draw: () => this.drawShop() });
    for (const o of this.objects || []) {
      const ox = o.x * T - this.cam.x, oy = o.y * T - this.cam.y;
      if (ox < -32 || ox > W + 16 || oy < -32 || oy > H + 32) continue;
      objs.push({ y: o.y * T + 14, draw: () => this.drawObject(o) });
    }
    for (const f of this.forage) {
      if (f.x < cam.x - 16 || f.x > cam.x + W + 16 || f.y < cam.y - 16 || f.y > cam.y + H + 16) continue;
      objs.push({ y: f.y - 8, draw: () => this.drawForage(f) });
    }
    objs.push({ y: this.p.y, draw: () => this.drawPlayerAll() });
    objs.sort((a, b) => a.y - b.y);
    for (const o of objs) o.draw();

    if (this.state === 'fly') this.drawBobber();
    if (this.state === 'show' && this.showFish) {
      const f = this.showFish;
      const bounce = Math.abs(Math.sin(this.t * 6)) * 2;
      drawSprite(c, f.shape, f.colors, this.p.x - 8, this.p.y - 40 - bounce);
    }
    for (const q of this.particles) {
      if (q.floaty) continue;
      c.globalAlpha = clamp(1 - q.t / q.max + 0.3, 0, 1);
      c.fillStyle = q.col;
      c.fillRect(Math.round(q.x), Math.round(q.y), q.size, q.size);
    }
    c.globalAlpha = 1;
    c.restore();

    this.drawClouds();
    this.drawButterflies();
    if (this.weather === 'rain') {
      c.fillStyle = 'rgba(190,215,240,0.6)';
      for (const d of this.rain) c.fillRect(Math.round(d.x), Math.round(d.y), 1, 3);
    }
    this.drawLight();

    // screen-space UI
    c.font = '8px monospace';
    c.textAlign = 'center';
    for (const q of this.particles) {
      if (!q.floaty) continue;
      const x = Math.round(q.x - cam.x), y = Math.round(q.y - cam.y);
      c.globalAlpha = clamp(1.4 - q.t / q.max, 0, 1);
      c.fillStyle = '#2a1a10'; c.fillText(q.text, x + 1, y + 1);
      c.fillStyle = '#fff6c8'; c.fillText(q.text, x, y);
    }
    c.globalAlpha = 1;

    const px = Math.round(this.p.x - cam.x), py = Math.round(this.p.y - cam.y);
    if (this.state === 'walk' && this.tool !== 'rod') {
      const [tx, ty] = this.facingTile();
      const tc = tile(tx, ty);
      const ok = (this.tool === 'axe' && (TREES.has(tc) || tc === 'S')) || (this.tool === 'pick' && (tc === 'r' || tc === 'O'));
      if (ok) {
        c.strokeStyle = 'rgba(255,255,255,0.7)';
        c.strokeRect(tx * T - cam.x + 0.5, ty * T - cam.y + 0.5, 15, 15);
      }
    }
    if (this.state === 'walk' && this.placing) {
      const [tx, ty] = this.facingTile();
      const ok = this.canPlace(tx, ty);
      c.save();
      c.globalAlpha = 0.55;
      drawSprite(c, this.placing, ICON_COLORS[this.placing], tx * T - this.cam.x + 2, ty * T - this.cam.y + 4);
      c.globalAlpha = 1;
      c.strokeStyle = ok ? '#6aff6a' : '#ff5a4a'; c.lineWidth = 1;
      c.strokeRect(tx * T - this.cam.x + 0.5, ty * T - this.cam.y + 0.5, 15, 15);
      c.restore();
    }
    if (this.state === 'walk' && this.interact) {
      c.strokeStyle = 'rgba(255,240,160,0.9)';
      if (this.interact.startsWith('npc:')) { /* name tag shows instead */ }
      else if (this.interact === 'door') c.strokeRect(DOOR.tx * T - cam.x + 1.5, DOOR.ty * T - cam.y - 6.5, 14, 23);
      else if (this.interact === 'shop') c.strokeRect(SHOP.x * T + 25 - cam.x + 0.5, (SHOP.y + SHOP.h) * T - 22 - cam.y + 0.5, 14, 21);
      else c.strokeRect(BIN.x * T - cam.x + 0.5, BIN.y * T - cam.y + 0.5, 15, 15);
    }
    if (this.state === 'charge') {
      const x = px - 12, y = py - 34;
      c.fillStyle = '#3a2414'; c.fillRect(x, y, 24, 5);
      c.fillStyle = '#222'; c.fillRect(x + 1, y + 1, 22, 3);
      c.fillStyle = `hsl(${120 - this.power * 120},80%,50%)`;
      c.fillRect(x + 1, y + 1, Math.round(this.power * 22), 3);
    }
    if (this.state === 'bite' && Math.sin(this.t * 20) > -0.5) {
      const x = px - 4, y = py - 38;
      c.fillStyle = '#2b1a10'; c.fillRect(x - 1, y - 1, 11, 13);
      c.fillStyle = '#fff'; c.fillRect(x, y, 9, 11);
      c.fillStyle = '#d6302a'; c.fillRect(x + 3, y + 2, 3, 5); c.fillRect(x + 3, y + 8, 3, 2);
    }
    if (this.state === 'reel') {
      this.mg.x = px < W / 2 ? Math.min(px + 18, W - 34) : Math.max(px - 50, 4);
      this.drawMinigame();
    }
    if (this.showMap) this.drawMinimap();
  }

  drawIndoor() {
    const c = this.ctx, cam = this.cam, h = this.minutes / 60;
    c.fillStyle = '#1a1210'; c.fillRect(0, 0, W, H);
    c.save();
    c.translate(-cam.x, -cam.y);
    const RW = ROOM_W * T;
    // floor planks
    for (let ty = 2; ty < 7; ty++)
      for (let tx = 0; tx < ROOM_W; tx++) {
        const x = tx * T, y = ty * T;
        c.fillStyle = (tx + ty) % 2 ? '#b97a45' : '#b47442'; c.fillRect(x, y, T, T);
        c.fillStyle = '#9a6036'; c.fillRect(x, y + 7, T, 1); c.fillRect(x, y + 15, T, 1);
        c.fillRect(x + ((tx * 7 + ty * 3) % 12) + 2, y, 1, 7); c.fillRect(x + ((tx * 5 + ty * 11) % 12) + 2, y + 8, 1, 7);
        c.fillStyle = '#c98a52'; c.fillRect(x + 1, y + 1, 4, 1); c.fillRect(x + 8, y + 9, 4, 1);
      }
    // door mat + doorway
    c.fillStyle = '#b97a45'; c.fillRect(ROOM_DOOR * T, 7 * T, T, T);
    c.fillStyle = '#7a2a2a'; c.fillRect(ROOM_DOOR * T + 1, 6 * T + 9, 14, 6);
    c.fillStyle = '#a84a3a'; c.fillRect(ROOM_DOOR * T + 2, 6 * T + 10, 12, 4);
    // rug
    c.fillStyle = '#4a6aa8'; c.fillRect(2 * T + 4, 4 * T + 2, 3 * T, 2 * T - 4);
    c.fillStyle = '#6a8ac8'; c.fillRect(2 * T + 6, 4 * T + 4, 3 * T - 4, 2 * T - 8);
    c.fillStyle = '#e8d8a0'; for (let i = 0; i < 6; i++) c.fillRect(2 * T + 10 + i * 7, 5 * T - 1, 3, 2);
    // back wall (rows 0-1)
    c.fillStyle = '#e8c890'; c.fillRect(0, 0, RW, 2 * T);
    c.fillStyle = '#dcb878'; for (let x = 4; x < RW; x += 8) c.fillRect(x, 2, 2, 2 * T - 10);
    c.fillStyle = '#8a5a2e'; c.fillRect(0, 2 * T - 8, RW, 8);
    c.fillStyle = '#a8703e'; c.fillRect(0, 2 * T - 8, RW, 2);
    c.fillStyle = '#6b3f1d'; c.fillRect(0, 0, RW, 2);
    // window showing the sky
    const sky = h < 6 || h >= 20 ? '#1a2550' : h < 7.5 ? '#f0a080' : h >= 18 ? '#e8885a' : this.weather === 'rain' ? '#8a9ab0' : '#7ac8f0';
    for (const wx of [3 * T + 4, 7 * T + 6]) {
      c.fillStyle = '#6b3f1d'; c.fillRect(wx - 1, 4, 20, 16);
      c.fillStyle = sky; c.fillRect(wx + 1, 6, 16, 12);
      if (h < 6 || h >= 20) { c.fillStyle = '#fff8c0'; c.fillRect(wx + 12, 8, 2, 2); c.fillRect(wx + 4, 12, 1, 1); }
      c.fillStyle = '#6b3f1d'; c.fillRect(wx + 8, 6, 2, 12); c.fillRect(wx + 1, 11, 16, 2);
      c.fillStyle = '#c84a4a'; c.fillRect(wx - 3, 3, 4, 17); c.fillRect(wx + 17, 3, 4, 17);
    }
    // side & bottom walls
    c.fillStyle = '#6b3f1d';
    c.fillRect(-4, 0, 4, ROOM_H * T); c.fillRect(RW, 0, 4, ROOM_H * T);
    c.fillStyle = '#8a5a2e';
    c.fillRect(-4, 7 * T, ROOM_DOOR * T + 4, T); c.fillRect((ROOM_DOOR + 1) * T, 7 * T, RW - (ROOM_DOOR + 1) * T + 4, T);
    c.fillStyle = '#a8703e';
    c.fillRect(-4, 7 * T, ROOM_DOOR * T + 4, 2); c.fillRect((ROOM_DOOR + 1) * T, 7 * T, RW - (ROOM_DOOR + 1) * T + 4, 2);

    // y-sorted furniture + player
    const objs = FURNITURE.map((f) => ({ y: (f.y + f.h) * T - 1, draw: () => this.drawFurniture(f) }));
    objs.push({ y: this.p.y, draw: () => this.drawPlayer() });
    objs.sort((a, b) => a.y - b.y);
    for (const o of objs) o.draw();

    if (this.interact === 'bed') {
      c.strokeStyle = 'rgba(255,240,160,0.9)';
      c.strokeRect(T + 0.5, 2 * T - 5.5, 15, 2 * T + 4);
    }
    c.restore();
    // warm night tint + lamp glow
    if (h >= 19 || h < 6) {
      c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.45; c.fillStyle = '#4a4a8a'; c.fillRect(0, 0, W, H); c.restore();
      c.save(); c.globalCompositeOperation = 'lighter';
      const lx = 2 * T + 8 - cam.x, ly = 2 * T - cam.y;
      const g = c.createRadialGradient(lx, ly, 2, lx, ly, 60);
      g.addColorStop(0, 'rgba(255,190,100,0.45)'); g.addColorStop(1, 'rgba(255,190,100,0)');
      c.fillStyle = g; c.fillRect(lx - 60, ly - 60, 120, 120); c.restore();
    }
  }

  drawFurniture(f) {
    const c = this.ctx, x = f.x * T, y = f.y * T;
    if (f.id === 'bed') {
      c.fillStyle = '#5a3a1e'; c.fillRect(x, y - 6, 16, 38);
      c.fillStyle = '#8a5a2e'; c.fillRect(x + 1, y - 5, 14, 4);
      c.fillStyle = '#f6f0e0'; c.fillRect(x + 2, y, 12, 7);
      c.fillStyle = '#ffffff'; c.fillRect(x + 3, y + 1, 10, 4);
      c.fillStyle = '#c84a4a'; c.fillRect(x + 1, y + 8, 14, 22);
      c.fillStyle = '#e86a5a'; c.fillRect(x + 1, y + 8, 14, 3);
      c.fillStyle = '#a83a3a'; for (let i = 0; i < 3; i++) c.fillRect(x + 1, y + 14 + i * 6, 14, 1);
      c.fillStyle = '#5a3a1e'; c.fillRect(x, y + 30, 16, 2);
    } else if (f.id === 'stand') {
      c.fillStyle = '#6b3f1d'; c.fillRect(x + 2, y + 4, 12, 12);
      c.fillStyle = '#8a5a2e'; c.fillRect(x + 2, y + 4, 12, 3);
      c.fillStyle = '#5a3a1e'; c.fillRect(x + 6, y + 10, 4, 1);
      c.fillStyle = '#e8c870'; c.fillRect(x + 5, y - 4, 6, 5);
      c.fillStyle = '#a8703e'; c.fillRect(x + 7, y + 1, 2, 3);
    } else if (f.id === 'counter') {
      c.fillStyle = '#e8e0d0'; c.fillRect(x, y - 2, 32, 4);
      c.fillStyle = '#8a5a2e'; c.fillRect(x, y + 2, 32, 14);
      c.fillStyle = '#6b3f1d'; c.fillRect(x + 15, y + 2, 2, 14); c.fillRect(x + 6, y + 8, 4, 1); c.fillRect(x + 22, y + 8, 4, 1);
      c.fillStyle = '#4a4a4a'; c.fillRect(x + 20, y - 4, 8, 3);
      c.fillStyle = '#c84a4a'; c.fillRect(x + 4, y - 5, 5, 4);
    } else if (f.id === 'shelf') {
      c.fillStyle = '#6b3f1d'; c.fillRect(x + 1, y - 14, 14, 30);
      c.fillStyle = '#3d2414'; c.fillRect(x + 2, y - 12, 12, 26);
      const cols = ['#c84a4a', '#4a7ac8', '#4ab84a', '#e8b84a', '#a84ac8'];
      for (let r = 0; r < 3; r++) {
        for (let i = 0; i < 4; i++) { c.fillStyle = cols[(i + r * 2) % 5]; c.fillRect(x + 3 + i * 3, y - 11 + r * 9, 2, 7); }
        c.fillStyle = '#8a5a2e'; c.fillRect(x + 2, y - 4 + r * 9, 12, 1);
      }
    } else if (f.id === 'table') {
      c.fillStyle = '#6b3f1d'; c.fillRect(x + 3, y + 8, 2, 8); c.fillRect(x + 27, y + 8, 2, 8);
      c.fillStyle = '#a8703e'; c.fillRect(x + 1, y + 1, 30, 8);
      c.fillStyle = '#c98a52'; c.fillRect(x + 1, y + 1, 30, 2);
      c.fillStyle = '#ffffff'; c.fillRect(x + 8, y + 2, 6, 4);
      c.fillStyle = '#e8d8a0'; c.fillRect(x + 20, y, 4, 5);
      c.fillStyle = '#e84a6a'; c.fillRect(x + 20, y - 3, 4, 3);
    } else if (f.id === 'plant') {
      c.fillStyle = '#a8552e'; c.fillRect(x + 4, y + 8, 8, 8);
      c.fillStyle = '#c86a3a'; c.fillRect(x + 4, y + 8, 8, 2);
      c.fillStyle = '#3a8a3a'; c.fillRect(x + 3, y - 2, 10, 10);
      c.fillStyle = '#5ab84a'; c.fillRect(x + 5, y - 4, 4, 6); c.fillRect(x + 1, y + 2, 4, 3); c.fillRect(x + 10, y, 4, 4);
    }
  }

  drawTile(tx, ty) {
    const c = this.ctx, x = tx * T, y = ty * T, ch = tile(tx, ty), under = baseAt(tx, ty);
    const r = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(x + a, y + b, w, h); };
    const sk = this.shake.get(`${tx},${ty}`);
    const sx = sk ? Math.round(Math.sin(sk * 80)) : 0;

    if (WATER.has(under)) {
      const d = depthAtTile(tx, ty);
      const [s, e] = WATER_RGB[under];
      const col = `rgb(${s.map((v, i) => Math.round(v + (e[i] - v) * d)).join(',')})`;
      r(0, 0, 16, 16, col);
      for (let i = 0; i < 2; i++) {
        const h = hash(tx, ty, i);
        if (Math.sin(this.t * 1.5 + h * 20) > 0.1) {
          if (under === 'v') r(1 + Math.floor(h * 12), Math.floor((this.t * 8 + h * 16) % 13), 1, 3, '#a6dcf3');
          else r(2 + Math.floor((Math.sin(this.t * 0.8 + h * 10) * 0.5 + 0.5) * 10), 3 + Math.floor(hash(tx, ty, i + 5) * 11), 3, 1, '#a6dcf3');
        }
      }
      const land = (a, b) => { const n = baseAt(a, b); return n !== '#' && !WATER.has(n); };
      const step = Math.floor(this.t * (under === 'o' ? 6 : 4));
      if (under !== 'm' && under !== 'u') {
        const band = 'rgba(15,60,90,0.28)';
        if (land(tx, ty - 1)) r(0, 0, 16, 4, band);
        if (land(tx - 1, ty)) r(0, 0, 3, 16, band);
        if (land(tx + 1, ty)) r(13, 0, 3, 16, band);
        if (land(tx, ty + 1)) r(0, 14, 16, 2, 'rgba(255,255,255,0.18)');
      }
      if (land(tx, ty - 1)) {
        r(0, 0, 16, 1, 'rgba(40,60,90,0.35)');
        for (let i = 0; i < 16; i++) if ((i + step) % 5 < 2) r(i, 1, 1, 1, '#e2f4fc');
        if (under === 'o') r(0, Math.round(Math.sin(this.t * 2 + tx * 0.7) * 1.5 + 3), 16, 1, '#f4fbff');
      }
      if (land(tx - 1, ty)) for (let i = 0; i < 16; i++) if ((i + step) % 5 < 2) r(0, i, 1, 1, '#e2f4fc');
      if (land(tx + 1, ty)) for (let i = 0; i < 16; i++) if ((i + step) % 5 < 2) r(15, i, 1, 1, '#e2f4fc');
      if (ch === 'l') {
        r(3, 5, 10, 7, '#2f6e2c'); r(4, 4, 8, 9, '#2f6e2c');
        r(4, 5, 8, 6, '#4e9a3c'); r(5, 5, 3, 2, '#6dbb52');
        r(9, 8, 3, 2, col);
        if (hash(tx, ty, 9) > 0.4) { r(6, 7, 2, 2, '#f29bc1'); r(7, 7, 1, 1, '#ffe3ef'); }
      }
    } else if (under === 's') {
      r(0, 0, 16, 16, this.season === 'winter' && !isBeach(tx, ty) ? '#eae6dc' : hash(tx, ty, 50) < 0.5 ? '#e7cf8d' : '#e3ca86');
      for (let i = 0; i < 4; i++) r(Math.floor(hash(tx, ty, i) * 15), Math.floor(hash(tx, ty, i + 7) * 13), 1, 1, '#cfb370');
      for (let i = 0; i < 2; i++) r(Math.floor(hash(tx, ty, i + 40) * 14), Math.floor(hash(tx, ty, i + 41) * 14), 2, 1, '#f3e0a8');
      const wet = (a, b) => WATER.has(baseAt(a, b));
      if (wet(tx, ty + 1)) { r(0, 12, 16, 4, '#d4b674'); r(0, 15, 16, 1, '#c4a462'); }
      if (wet(tx, ty - 1)) { r(0, 0, 16, 3, '#d4b674'); }
      if (wet(tx - 1, ty)) { r(0, 0, 3, 16, '#d4b674'); }
      if (wet(tx + 1, ty)) { r(13, 0, 3, 16, '#d4b674'); }
      this.fringe(tx, ty, x, y);
      const hs = hash(tx, ty, 30);
      if (hs < 0.08) { r(6, 7, 3, 2, '#f5e6e0'); r(7, 6, 1, 1, '#f5e6e0'); r(7, 8, 1, 1, '#e0a8a0'); }
      else if (hs < 0.11 && isBeach(tx, ty)) {
        r(7, 5, 1, 7, '#e8704a'); r(4, 8, 7, 1, '#e8704a'); r(5, 6, 1, 1, '#e8704a'); r(9, 6, 1, 1, '#e8704a');
        r(5, 10, 1, 1, '#e8704a'); r(9, 10, 1, 1, '#e8704a'); r(7, 8, 1, 1, '#ffb08a');
      } else if (hs < 0.13 && isBeach(tx, ty)) { r(5, 8, 5, 3, '#e8a0b8'); r(6, 7, 3, 1, '#e8a0b8'); r(6, 8, 1, 2, '#fff0f4'); }
    } else if (under === 'q' || under === 'e') {
      const G = SWAMP_GRASS[this.season];
      r(0, 0, 16, 16, hash(tx, ty, 50) < 0.5 ? G[0] : G[1]);
      for (let i = 0; i < 4; i++) {
        const px = Math.floor(hash(tx, ty, i) * 13) + 1, py = Math.floor(hash(tx, ty, i + 9) * 12) + 2;
        r(px, py, 1, 2, G[2]); r(px + 2, py, 1, 2, G[2]); r(px, py - 1, 1, 1, G[3]);
      }
      if (hash(tx, ty, 60) < 0.3) r(3 + Math.floor(hash(tx, ty, 61) * 8), 4 + Math.floor(hash(tx, ty, 62) * 8), 4, 2, '#6a5a3a');
    } else if (under === 'c') {
      r(0, 0, 16, 16, hash(tx, ty, 50) < 0.5 ? '#4a4238' : '#463e35');
      for (let i = 0; i < 4; i++) r(Math.floor(hash(tx, ty, i) * 15), Math.floor(hash(tx, ty, i + 7) * 15), 1, 1, '#5e5448');
      if (hash(tx, ty, 63) < 0.15) { r(6, 9, 2, 3, '#7ad8e8'); r(7, 8, 1, 1, '#c8f6ff'); r(8, 10, 2, 2, '#5ab8d8'); }
      if (baseAt(tx, ty - 1) === 'C') { r(0, 0, 16, 4, '#2a241e'); r(0, 4, 16, 1, '#3a322a'); }
    } else if (under === 'C') {
      r(0, 0, 16, 16, '#7a6a5a');
      r(0, 0, 16, 1, '#9a8a78');
      for (let i = 0; i < 3; i++) {
        const px = Math.floor(hash(tx, ty, i) * 11), py = Math.floor(hash(tx, ty, i + 7) * 11);
        r(px, py, 5, 4, '#8a7a68'); r(px, py + 4, 5, 1, '#5a4c40'); r(px, py, 5, 1, '#a89884');
      }
      const below = baseAt(tx, ty + 1);
      if (below !== 'C') {
        r(0, 8, 16, 8, '#5a4c40');
        for (let i = 0; i < 16; i += 3) r(i, 8, 1, 8, '#4a3e34');
        r(0, 8, 16, 1, '#3a3028'); r(0, 15, 16, 1, '#2e261f');
      }
    } else if (ch === 'p') {
      r(0, 0, 16, 16, '#c9a26a');
      for (let i = 0; i < 5; i++) r(Math.floor(hash(tx, ty, i) * 15), Math.floor(hash(tx, ty, i + 7) * 15), 2, 1, '#b08850');
      // rounded cobblestones
      for (let i = 0; i < 4; i++) {
        const cx = 1 + ((i % 2) * 8) + Math.floor(hash(tx, ty, i + 90) * 3), cy = 1 + (i >> 1) * 8 + Math.floor(hash(tx, ty, i + 95) * 3);
        if (hash(tx, ty, i + 99) < 0.25) continue;
        r(cx, cy + 1, 6, 3, '#6e5a44'); r(cx + 1, cy, 4, 5, '#6e5a44');
        r(cx + 1, cy + 1, 4, 3, '#a8957c'); r(cx + 1, cy + 1, 3, 1, '#c8b89c');
      }
      this.fringe(tx, ty, x, y);
    } else {
      const G = GRASS[this.season];
      // large soft patches so the field doesn't look tiled
      const big = hash(tx >> 1, ty >> 1, 51);
      r(0, 0, 16, 16, big < 0.5 ? G[0] : G[1]);
      if (hash(tx, ty, 52) < 0.5) r(Math.floor(hash(tx, ty, 53) * 8), Math.floor(hash(tx, ty, 54) * 9), 8, 6, big < 0.5 ? G[1] : G[0]);
      // grass tufts with a lit tip
      for (let i = 0; i < 7; i++) {
        const px = Math.floor(hash(tx, ty, i) * 12) + 1, py = Math.floor(hash(tx, ty, i + 9) * 11) + 3;
        r(px, py, 1, 2, G[2]); r(px + 1, py + 1, 1, 1, G[2]); r(px + 2, py - 1, 1, 3, G[2]); r(px + 3, py + 1, 1, 1, G[2]);
        r(px + 2, py - 2, 1, 1, G[3]); r(px, py - 1, 1, 1, G[3]);
      }
      const deco = hash(tx, ty, 55);
      if (deco < 0.07 && this.season !== 'winter') {
        const cx = 3 + Math.floor(hash(tx, ty, 56) * 9), cy = 3 + Math.floor(hash(tx, ty, 57) * 9);
        r(cx, cy, 2, 2, G[2]); r(cx + 2, cy, 2, 2, G[2]); r(cx + 1, cy + 2, 2, 2, G[2]); r(cx, cy, 1, 1, G[3]); r(cx + 2, cy, 1, 1, G[3]);
      } else if (deco < 0.13 && (this.season === 'spring' || this.season === 'summer')) {
        const cx = 2 + Math.floor(hash(tx, ty, 58) * 11), cy = 2 + Math.floor(hash(tx, ty, 59) * 11);
        r(cx, cy, 1, 1, '#ffffff'); r(cx + 3, cy + 2, 1, 1, '#fff3a0'); r(cx + 1, cy + 4, 1, 1, '#ffffff');
      } else if (deco < 0.16) {
        const cx = 2 + Math.floor(hash(tx, ty, 60) * 11), cy = 4 + Math.floor(hash(tx, ty, 61) * 9);
        r(cx, cy, 3, 2, '#8d8d96'); r(cx, cy, 2, 1, '#b5b5bd'); r(cx, cy + 2, 3, 1, 'rgba(0,0,0,0.15)');
      }
    }

    if (ch === 'd') {
      for (let py = 0; py < 16; py += 4) {
        r(0, py, 16, 4, '#a8703e'); r(0, py, 16, 1, '#bf8550'); r(0, py + 3, 16, 1, '#6e4220');
        r(Math.floor(hash(tx, ty, py) * 12) + 2, py + 1, 1, 2, '#8a5a2e');
      }
      if (tile(tx - 1, ty) !== 'd') r(0, 0, 1, 16, '#5a3418');
      if (tile(tx + 1, ty) !== 'd') r(15, 0, 1, 16, '#5a3418');
      if (tile(tx, ty + 1) !== 'd') r(0, 14, 16, 2, '#5a3418');
    } else if (ch === 'B') {
      for (let px = 0; px < 16; px += 4) {
        r(px, 0, 4, 16, '#a8703e'); r(px, 0, 1, 16, '#bf8550'); r(px + 3, 0, 1, 16, '#6e4220');
        r(px + 1, Math.floor(hash(tx, ty, px) * 12) + 2, 2, 1, '#8a5a2e');
      }
      if (tile(tx, ty - 1) !== 'B') { r(0, 0, 16, 2, '#6a4020'); r(0, 2, 16, 1, '#3d2414'); }
      if (tile(tx, ty + 1) !== 'B') { r(0, 13, 16, 3, '#6a4020'); r(0, 15, 16, 1, '#3d2414'); }
    } else if (ch === 'f' && this.season === 'winter') {
      r(4, 9, 5, 2, '#ffffff'); r(9, 5, 4, 2, '#ffffff'); r(5, 8, 3, 1, '#f4f8fb');
    } else if (ch === 'f') {
      const cols = FLOWERS[this.season];
      for (let i = 0; i < 3; i++) {
        const px = 2 + Math.floor(hash(tx, ty, i + 20) * 11), py = 2 + Math.floor(hash(tx, ty, i + 30) * 11);
        const col = cols[Math.floor(hash(tx, ty, i + 40) * 4)];
        r(px, py + 2, 1, 2, '#3f7f2a');
        r(px - 1, py, 3, 1, col); r(px, py - 1, 1, 3, col); r(px, py, 1, 1, '#fff7c2');
      }
    } else if (ch === 'X') {
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x + 1, y + 13, 15, 3);
      r(1, 4, 14, 11, '#3d2414'); r(2, 5, 12, 9, '#a8703e');
      r(2, 8, 12, 1, '#7a4a28'); r(2, 11, 12, 1, '#7a4a28'); r(2, 5, 12, 1, '#c99a62');
      r(0, 2, 16, 4, '#3d2414'); r(1, 3, 14, 2, '#8a5a32'); r(1, 3, 14, 1, '#b07840');
      r(7, 6, 2, 2, '#e8b84a');
    } else if (ch === 'O') {
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x + 3, y + 13, 11, 2);
      r(3 + sx, 6, 10, 8, '#3d3d45'); r(2 + sx, 8, 12, 5, '#3d3d45'); r(4 + sx, 5, 8, 10, '#3d3d45');
      r(4 + sx, 6, 8, 8, '#7a7a84'); r(3 + sx, 8, 10, 4, '#7a7a84'); r(4 + sx, 11, 9, 2, '#5a5a63');
      r(5 + sx, 7, 2, 2, '#d8843a'); r(9 + sx, 8, 2, 2, '#d8843a'); r(6 + sx, 10, 2, 1, '#f0b070'); r(10 + sx, 11, 1, 1, '#f0b070');
      if (Math.sin(this.t * 3 + tx) > 0.7) r(9 + sx, 8, 1, 1, '#fff0c0');
    } else if (ch === 'e') {
      for (const [ox, hgt] of [[3, 9], [6, 12], [9, 8], [12, 11]]) {
        r(ox, 15 - hgt, 1, hgt, '#4a7a2a'); r(ox, 15 - hgt, 1, 3, '#7a4a28');
        r(ox + 1, 16 - hgt + 4, 1, 2, '#5a9a3a');
      }
    } else if (ch === 'r') {
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x + 3, y + 13, 11, 2);
      r(3 + sx, 6, 10, 8, '#3d3d45'); r(2 + sx, 8, 12, 5, '#3d3d45'); r(4 + sx, 5, 8, 10, '#3d3d45');
      r(4 + sx, 6, 8, 8, '#8d8d96'); r(3 + sx, 8, 10, 4, '#8d8d96');
      r(4 + sx, 11, 9, 2, '#6a6a73'); r(5 + sx, 13, 6, 1, '#6a6a73');
      r(5 + sx, 6, 4, 2, '#b5b5bd'); r(4 + sx, 8, 2, 1, '#b5b5bd'); r(10 + sx, 9, 1, 1, '#6a6a73');
    } else if (ch === 'b') {
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x + 2, y + 13, 12, 2);
      disc(c, x + 8, y + 9, 7, '#1d4a22'); disc(c, x + 8, y + 9, 6, '#3f8a3a');
      disc(c, x + 7, y + 7, 3, '#5aa84e');
      r(5, 9, 2, 2, '#d23c3c'); r(10, 8, 2, 2, '#d23c3c'); r(8, 12, 2, 2, '#d23c3c'); r(5, 9, 1, 1, '#ff9a9a');
    } else if (ch === 'S') {
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x + 3, y + 13, 10, 2);
      r(4 + sx, 7, 8, 8, '#3d2414'); r(5 + sx, 8, 6, 6, '#7a4a28'); r(5 + sx, 8, 2, 6, '#9a6234');
      r(4 + sx, 5, 8, 4, '#3d2414'); r(5 + sx, 6, 6, 2, '#d6a468'); r(7 + sx, 6, 2, 1, '#b07840');
      r(3 + sx, 13, 2, 2, '#3d2414'); r(11 + sx, 13, 2, 2, '#3d2414');
    }
  }

  // grass from neighbouring tiles spills over the edge of paths and sand
  fringe(tx, ty, x, y) {
    const c = this.ctx, G = GRASS[this.season];
    const grassy = (a, b) => {
      const t = tile(a, b), bs = baseAt(a, b);
      return (bs === 'g' || bs === 'f') && t !== 'p' && t !== 'H' && t !== 'Z' && t !== 'X';
    };
    const sides = [
      [grassy(tx, ty - 1), (i, h) => [x + i, y, 1, h]],
      [grassy(tx, ty + 1), (i, h) => [x + i, y + 16 - h, 1, h]],
      [grassy(tx - 1, ty), (i, h) => [x, y + i, h, 1]],
      [grassy(tx + 1, ty), (i, h) => [x + 16 - h, y + i, h, 1]],
    ];
    sides.forEach(([on, rect], si) => {
      if (!on) return;
      for (let i = 0; i < 16; i++) {
        const h = 1 + (hash(tx * 16 + i, ty, 70 + si) < 0.55 ? 1 : 0) + (hash(tx * 16 + i, ty, 80 + si) < 0.18 ? 1 : 0);
        c.fillStyle = G[0]; c.fillRect(...rect(i, h));
        if (h === 3) { c.fillStyle = G[2]; c.fillRect(...rect(i, 1)); }
      }
    });
  }

  drawClouds() {
    const h = this.minutes / 60;
    if (this.weather !== 'sun' || this.area === 'Crystal Cave' || h < 7 || h > 18.5) return;
    const c = this.ctx, span = WT * T + 300;
    c.fillStyle = 'rgba(20,30,70,0.10)';
    c.beginPath();
    for (const cl of this.clouds) {
      const wx = ((cl.x + this.t * 6) % span) - 150, wy = cl.y;
      const sx = wx - this.cam.x, sy = wy - this.cam.y;
      if (sx < -150 || sx > W + 150 || sy < -100 || sy > H + 100) continue;
      for (const [ox, oy, rr] of [[0, 0, 1], [0.8, 0.2, 0.7], [-0.8, 0.25, 0.65], [0.3, -0.4, 0.6]]) {
        c.moveTo(sx + ox * cl.r + rr * cl.r, sy + oy * cl.r);
        c.ellipse(sx + ox * cl.r, sy + oy * cl.r, rr * cl.r, rr * cl.r * 0.6, 0, 0, Math.PI * 2);
      }
    }
    c.fill();
  }

  drawButterflies() {
    const h = this.minutes / 60;
    if (this.season === 'winter' || this.weather !== 'sun' || h < 8 || h > 17.5 || this.area === 'Crystal Cave') return;
    const c = this.ctx, cols = ['#ffffff', '#ffe066', '#f5a3c7', '#ffb050', '#a0d8ff'];
    this.flies.slice(0, 8).forEach((f, i) => {
      const sx = Math.round(f.x * W), sy = Math.round(f.y * H + Math.sin(this.t * 3 + f.ph) * 3);
      const tc = tileAt(sx + this.cam.x, sy + this.cam.y);
      if (WATER.has(tc) || tc === 'C' || tc === '#') return;
      const open = Math.sin(this.t * 18 + f.ph * 5) > 0;
      c.fillStyle = cols[i % cols.length];
      if (open) { c.fillRect(sx - 2, sy - 1, 2, 2); c.fillRect(sx + 1, sy - 1, 2, 2); }
      else { c.fillRect(sx - 1, sy - 2, 1, 2); c.fillRect(sx + 1, sy - 2, 1, 2); }
      c.fillStyle = '#3d2414'; c.fillRect(sx, sy - 1, 1, 2);
    });
  }

  drawTree(tx, ty) {
    const c = this.ctx;
    const h = hash(tx, ty, 11);
    const east = tx > riverX(ty) + 4;
    const ch = MAP[ty][tx];
    const kind = ch === 'P' ? 'palm' : ch === 'W' ? 'willow'
      : h < (east ? 0.55 : 0.3) ? 'pine' : h > 0.93 ? 'fruit' : h > 0.86 ? 'blossom' : 'oak';
    const sk = this.shake.get(`${tx},${ty}`);
    const sx = sk ? Math.round(Math.sin(sk * 70) * 1.5) : 0;
    const bx = tx * T + 8, by = ty * T + 15;
    c.fillStyle = 'rgba(0,0,0,0.22)';
    c.fillRect(bx - 9, by - 1, 18, 3); c.fillRect(bx - 7, by - 2, 14, 5);
    c.drawImage(this.trees[kind], bx - TREE_BASE_X + sx, by - TREE_BASE_Y + 1);
  }

  drawFence(tx, ty) {
    const c = this.ctx, x = tx * T, y = ty * T;
    const r = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(x + a, y + b, w, h); };
    const F = (a, b) => tile(a, b) === 'F';
    const O = '#3d2414', W = '#b07840', L = '#d8a868', D = '#7a4a28';
    if (F(tx - 1, ty)) { r(0, 3, 8, 4, O); r(0, 4, 8, 2, W); r(0, 4, 8, 1, L); r(0, 8, 8, 3, O); r(0, 9, 8, 1, W); }
    if (F(tx + 1, ty)) { r(8, 3, 8, 4, O); r(8, 4, 8, 2, W); r(8, 4, 8, 1, L); r(8, 8, 8, 3, O); r(8, 9, 8, 1, W); }
    if (F(tx, ty + 1)) { r(6, 6, 4, 10, O); r(7, 6, 2, 10, W); }
    if (F(tx, ty - 1)) { r(6, -4, 4, 6, O); r(7, -4, 2, 6, W); }
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x + 4, y + 13, 8, 2);
    r(5, -1, 6, 15, O); r(6, 0, 4, 13, W); r(6, 0, 1, 13, L); r(9, 0, 1, 13, D); r(6, 0, 4, 1, L);
  }

  // window rectangles of a house, relative to its top-left corner
  houseWindows(hs) {
    const w = hs.w * T, Hh = hs.h * T;
    if (hs.w >= 4) return [[6, Hh - 25, 12, 11], [w - 14, Hh - 25, 12, 11]];
    return [[6, Hh - 22, 10, 9], [w - 15, Hh - 22, 10, 9]];
  }

  drawHouse(hs = HOUSE) {
    const c = this.ctx, x = hs.x * T, y = hs.y * T, w = hs.w * T, Hh = hs.h * T;
    const r = (a, b, ww, h, col) => { c.fillStyle = col; c.fillRect(x + a, y + b, ww, h); };
    const WALL = hs.wall, WD = shade(WALL, -0.18), WL = shade(WALL, 0.2);
    const ROOF = hs.roof, RD = shade(ROOF, -0.15), RL = shade(ROOF, 0.2), RS = shade(ROOF, -0.35);
    const RB = hs.h >= 4 ? Hh - 40 : Hh - 30; // where the roof meets the wall
    const n = RB / 2 + 1;
    const dx = Math.floor(hs.w / 2) * T + 2; // door x (door is on its own tile)
    const O = '#3d2414';
    // walls
    r(0, Hh - 2, w, 3, 'rgba(0,0,0,0.25)');
    r(1, RB - 1, w - 2, Hh - RB + 1, O);
    r(2, RB, w - 4, Hh - RB - 1, WALL);
    for (let i = RB + 4; i < Hh - 1; i += 5) { r(2, i, w - 4, 1, WD); r(2, i + 1, w - 4, 1, WL); }
    r(2, RB, 2, Hh - RB - 1, WD); r(w - 4, RB, 2, Hh - RB - 1, WD);
    r(2, Hh - 4, w - 4, 3, '#7a6a5a'); r(2, Hh - 4, w - 4, 1, '#9a8a78'); // stone foundation
    // door
    const dh = hs.h >= 4 ? 22 : 19;
    r(dx, Hh - dh, 13, dh, O); r(dx + 1, Hh - dh + 1, 11, dh - 1, '#7a4a28'); r(dx + 1, Hh - dh + 1, 5, dh - 1, '#8a5a32');
    r(dx + 2, Hh - dh + 3, 9, 1, '#5a3418'); r(dx + 8, Hh - dh / 2, 2, 2, '#e8b84a');
    r(dx - 1, Hh - 1, 15, 1, '#5a3418');
    // windows with flower boxes
    const fl = ['#f25f5c', '#ffe066', '#f5a3c7', '#70c1ff'];
    for (const [wx, wy, ww, wh] of this.houseWindows(hs)) {
      r(wx, wy, ww, wh, O); r(wx + 1, wy + 1, ww - 2, wh - 2, '#9fd6f3'); r(wx + 1, wy + 1, 3, 2, '#e2f4fc');
      r(wx + Math.floor(ww / 2) - 1, wy + 1, 1, wh - 2, O); r(wx + 1, wy + Math.floor(wh / 2), ww - 2, 1, O);
      r(wx - 1, wy + wh, ww + 2, 2, '#7a4a28');
      if (this.season !== 'winter') {
        const a = fl[hs.x % 4], b = fl[(hs.x + 1) % 4];
        for (let k = 0; k < ww; k += 4) r(wx + k, wy + wh + 2, 3, 2, (k / 4) % 2 ? b : a);
        r(wx + 1, wy + wh + 2, 1, 1, '#fff6d0');
      }
    }
    // roof: stepped rows with shingles and a dark outline
    for (let i = 0; i < n; i++) r(-3 + i, RB - i * 2, w + 6 - i * 2, 2, i % 2 ? RD : ROOF);
    for (let i = 1; i < n; i += 3) r(-3 + i + 2, RB - i * 2, 6, 1, RL);
    for (let i = 0; i < n; i++) for (let k = (i % 2) * 3; k < w + 6 - i * 2; k += 6) r(-3 + i + k, RB - i * 2 + 1, 1, 1, RS);
    for (let i = 0; i < n; i++) { r(-4 + i, RB - i * 2, 1, 2, O); r(w + 3 - i, RB - i * 2, 1, 2, O); }
    r(-4 + n, -1, w + 8 - 2 * n, 1, O);
    if (this.season === 'winter') for (let i = n - 4; i < n; i++) r(-3 + i, RB - i * 2, w + 6 - i * 2, 2, i % 2 ? '#e8f0f6' : '#ffffff');
    r(-3, RB, w + 6, 2, hs.trim); r(-3, RB + 2, w + 6, 1, O);
    r(-3 + n - 1, 0, w + 8 - 2 * n, 1, hs.trim);
    // round attic window on big houses
    if (hs.h >= 4) { r(w / 2 - 4, RB - 12, 8, 8, O); r(w / 2 - 3, RB - 11, 6, 6, '#f0d890'); r(w / 2 - 1, RB - 11, 1, 6, O); r(w / 2 - 3, RB - 9, 6, 1, O); }
    if (this.season !== 'winter') {
      // sunflower pot beside the door
      const px = dx - 14;
      r(px, Hh - 8, 6, 7, O); r(px + 1, Hh - 7, 4, 5, '#b0582e'); r(px + 1, Hh - 7, 4, 1, '#d8784a');
      r(px + 2, Hh - 17, 1, 10, '#3f7f2a'); r(px, Hh - 13, 2, 2, '#4e9a3c');
      r(px - 1, Hh - 21, 7, 5, '#e8a010'); r(px, Hh - 22, 5, 7, '#e8a010'); r(px, Hh - 20, 5, 3, '#ffd23f'); r(px + 1, Hh - 20, 3, 3, '#6a3a1a');
    }
    // barrel beside the door
    const bx = dx - 8;
    r(bx, Hh - 11, 7, 10, O); r(bx + 1, Hh - 10, 5, 8, '#9a6234'); r(bx + 1, Hh - 10, 2, 8, '#b07840');
    r(bx + 1, Hh - 8, 5, 1, '#5a5a63'); r(bx + 1, Hh - 4, 5, 1, '#5a5a63'); r(bx + 1, Hh - 10, 5, 1, '#c99a62');
    if (hs.chimney) { r(w - 16, -6, 7, 12, O); r(w - 15, -5, 5, 11, '#7a7a82'); r(w - 15, -5, 5, 1, '#9a9aa3'); }
  }

  drawNpc(n) {
    const frame = n.moving ? [0, 1, 0, 2][Math.floor(n.anim * 7) % 4] : 0;
    drawOutlined(n.pc, n.po, n.data.look, n.dir, frame, frame ? 1 : 0);
    const c = this.ctx, L = Math.round(n.x) - 7 - PAD_X, Tp = Math.round(n.y) - CH - 3;
    const fx = Math.round(n.x), fy = Math.round(n.y);
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(fx - 5, fy - 1, 10, 2); c.fillRect(fx - 4, fy - 2, 8, 4);
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.drawImage(n.po, L + ox, Tp + oy);
    c.drawImage(n.pc, L, Tp);
    const mark = this.npcMarks[n.id];
    if (mark) {
      const by = Tp - 9 + Math.round(Math.sin(this.t * 4) * 1.5);
      c.fillStyle = '#2b1a10'; c.fillRect(fx - 4, by - 1, 9, 11);
      c.fillStyle = mark === '!' ? '#ffd23f' : '#7ad8ff'; c.fillRect(fx - 3, by, 7, 9);
      c.fillStyle = '#2b1a10';
      if (mark === '!') { c.fillRect(fx - 1, by + 1, 3, 4); c.fillRect(fx - 1, by + 6, 3, 2); }
      else { c.fillRect(fx - 2, by + 1, 5, 1); c.fillRect(fx + 2, by + 2, 1, 2); c.fillRect(fx, by + 4, 2, 1); c.fillRect(fx - 1, by + 4, 1, 1); c.fillRect(fx - 1, by + 6, 2, 2); }
    }
    if (Math.hypot(n.x - this.p.x, n.y - this.p.y) < 40) {
      c.font = '7px monospace'; c.textAlign = 'center';
      const name = n.data.name, tw = name.length * 4 + 6, ty = Tp + (mark ? -13 : -2);
      c.fillStyle = 'rgba(30,18,8,0.75)'; c.fillRect(fx - tw / 2, ty - 7, tw, 9);
      c.fillStyle = '#fff5d8'; c.fillText(name, fx, ty);
    }
  }

  drawShop() {
    const c = this.ctx, x = SHOP.x * T, y = SHOP.y * T, w = SHOP.w * T;
    const r = (a, b, ww, h, col) => { c.fillStyle = col; c.fillRect(x + a, y + b, ww, h); };
    r(0, 46, w, 3, 'rgba(0,0,0,0.25)');
    r(1, 14, w - 2, 34, '#3d2414');
    r(2, 15, w - 4, 32, '#e8d8b0');
    for (let i = 19; i < 47; i += 5) r(2, i, w - 4, 1, '#d0bc90');
    // door
    r(25, 26, 14, 22, '#3d2414'); r(26, 27, 12, 21, '#4f7ab8'); r(26, 27, 5, 21, '#6a94d0'); r(35, 37, 2, 2, '#e8b84a');
    // window with fish sign
    r(6, 28, 14, 11, '#3d2414'); r(7, 29, 12, 9, '#9fd6f3'); r(7, 29, 4, 3, '#e2f4fc');
    drawSprite(c, 'mini', { b: '#f2b62c', l: '#fff1b8', f: '#e8762a', d: '#ffffff' }, x + 9, y + 31);
    r(46, 28, 14, 11, '#3d2414'); r(47, 29, 12, 9, '#9fd6f3'); r(47, 29, 4, 3, '#e2f4fc');
    // striped awning roof
    for (let i = 0; i < 8; i++) r(-3 + i, 14 - i * 2, w + 6 - i * 2, 2, i % 2 ? '#2f5f9a' : '#3f7cc4');
    for (let i = 0; i < w + 6; i += 8) { r(-3 + i, 14, 4, 5, '#f4f4f4'); r(1 + i, 14, 4, 5, '#3f7cc4'); }
    r(-3, 19, w + 6, 1, '#3d2414');
    // sign
    r(18, -4, 28, 10, '#3d2414'); r(19, -3, 26, 8, '#f6e7c1');
    c.fillStyle = '#6b3f1d'; c.font = '6px monospace'; c.textAlign = 'center'; c.fillText('SHOP', x + 32, y + 3);
  }

  drawObject(o) {
    const c = this.ctx, x = o.x * T, y = o.y * T;
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(x + 2, y + 13, 12, 2);
    if (o.kind === 'chest') {
      drawSprite(c, 'chest', ICON_COLORS.chest, x + 2, y + 6);
    } else if (o.kind === 'bench') {
      drawSprite(c, 'bench', ICON_COLORS.bench, x + 3, y + 8);
    } else if (o.kind === 'campfire') {
      drawSprite(c, 'campfire', ICON_COLORS.campfire, x + 3, y + 8);
      for (let i = 0; i < 3; i++) {
        const fl = Math.sin(this.t * 9 + i * 2.1 + o.x);
        c.fillStyle = fl > 0.3 ? '#ffe066' : '#ff9a2a';
        c.fillRect(x + 6 + i * 2, y + 8 - Math.round(fl * 2 + 1), 1, 2);
      }
      if (Math.random() < 0.04) this.particles.push({ x: x + 8, y: y + 6, vx: (Math.random() - 0.5) * 6, vy: -14, t: 0, max: 1, col: 'rgba(150,150,150,0.5)', size: 2 });
    } else if (o.kind === 'lantern') {
      c.fillStyle = '#3a2a2a'; c.fillRect(x + 7, y - 2, 2, 16); c.fillRect(x + 5, y + 13, 6, 2);
      c.fillStyle = '#c8733a'; c.fillRect(x + 4, y - 9, 8, 8);
      const h = this.minutes / 60, lit = h >= 18 || h < 6.5;
      c.fillStyle = lit ? '#fff3a0' : '#e8c870'; c.fillRect(x + 5, y - 8, 6, 6);
      c.fillStyle = '#8a4a1a'; c.fillRect(x + 3, y - 10, 10, 2); c.fillRect(x + 7, y - 2, 2, 1);
    }
  }

  drawForage(f) {
    const c = this.ctx;
    const bob = Math.round(Math.sin(this.t * 2.5 + f.x) * 1);
    const sh = f.fish.shape;
    const wdt = sh === 'flower' || sh === 'crystal' ? 7 : 8;
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(f.x - 4, f.y - 1, 8, 2);
    drawSprite(c, sh, f.fish.colors, f.x - Math.floor(wdt / 2), f.y - 10 + bob);
    if (Math.sin(this.t * 4 + f.y) > 0.85) { c.fillStyle = '#ffffff'; c.fillRect(f.x + 3, f.y - 11 + bob, 1, 1); }
  }

  drawRipple({ x, y, t, max }) {
    const c = this.ctx, rad = 2 + (t / max) * (max > 0.8 ? 12 : 7);
    c.fillStyle = `rgba(225,242,255,${1 - t / max})`;
    const n = Math.max(8, Math.round(rad * 4));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      c.fillRect(Math.round(x + Math.cos(a) * rad), Math.round(y + Math.sin(a) * rad * 0.5), 1, 1);
    }
  }

  drawBobber() {
    const c = this.ctx, b = this.bob;
    const x = Math.round(b.x) - 2;
    let y = Math.round(b.y) - 4;
    const inWater = this.state !== 'fly';
    if (inWater) y += Math.round(Math.sin(this.t * 3) * 0.7);
    if (this.nibble > 0) y += 1;
    if (this.state === 'bite' || this.state === 'reel') y += 2;
    c.fillStyle = '#5a1010'; c.fillRect(x, y - 1, 5, 1);
    c.fillStyle = '#e04040'; c.fillRect(x + 1, y, 3, 1); c.fillRect(x, y + 1, 5, 2);
    c.fillStyle = '#ff9a9a'; c.fillRect(x + 1, y + 1, 1, 1);
    if (!inWater) { c.fillStyle = '#fff'; c.fillRect(x, y + 3, 5, 1); c.fillRect(x + 1, y + 4, 3, 1); }
    else if (this.state === 'wait') { c.fillStyle = '#fff'; c.fillRect(x, y + 3, 5, 1); }
  }

  drawRod() {
    const c = this.ctx;
    const [hx, hy] = this.hand(), [tx, ty] = this.rodTip();
    c.fillStyle = '#6b3f1d';
    const steps = Math.max(Math.abs(tx - hx), Math.abs(ty - hy));
    for (let i = 0; i <= steps; i++) c.fillRect(Math.round(hx + (tx - hx) * i / steps), Math.round(hy + (ty - hy) * i / steps), 1, 1);
    if (!this.bob) return;
    const bx = this.bob.x, by = this.bob.y - 3;
    const cx = (tx + bx) / 2, cy = Math.max(ty, by) + (this.state === 'reel' ? 0 : 10);
    c.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i <= 40; i++) {
      const k = i / 40;
      const px = (1 - k) * (1 - k) * tx + 2 * (1 - k) * k * cx + k * k * bx;
      const py = (1 - k) * (1 - k) * ty + 2 * (1 - k) * k * cy + k * k * by;
      c.fillRect(Math.round(px), Math.round(py), 1, 1);
    }
  }

  drawToolSwing() {
    const c = this.ctx, [hx, hy] = this.hand();
    const k = Math.min(1, this.swingT / SWING);
    const ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const ang = -1.3 + ease * 2.9;
    const flip = this.p.dir === 'left' || this.p.dir === 'up';
    c.save();
    c.translate(Math.round(hx), Math.round(hy));
    c.scale(flip ? -1 : 1, 1);
    c.rotate(ang);
    if (this.tool === 'axe') { c.rotate(0.75); drawSprite(c, 'axe', ICON.axe, -11, -9); }
    else drawSprite(c, 'pick', ICON.pick, -6, -11);
    c.restore();
  }

  drawPlayerAll() {
    const fishing = ['fly', 'wait', 'bite', 'reel'].includes(this.state);
    const swinging = this.state === 'swing';
    const back = this.p.dir === 'up';
    if (this.bob && this.state !== 'fly' && this.bob.y < this.p.y) this.drawBobber();
    if (fishing && back) this.drawRod();
    if (swinging && back) this.drawToolSwing();
    this.drawPlayer();
    if (this.bob && this.state !== 'fly' && this.bob.y >= this.p.y) this.drawBobber();
    if (fishing && !back) this.drawRod();
    if (swinging && !back) this.drawToolSwing();
  }

  drawPlayer() {
    const { x, y, dir, moving, anim } = this.p;
    const frame = moving && this.state === 'walk' ? [0, 1, 0, 2][Math.floor(anim * 8) % 4] : 0;
    drawOutlined(this.pc, this.po, this.look, dir, frame, frame ? 1 : 0);
    const c = this.ctx, L = Math.round(x) - 7 - PAD_X, Tp = Math.round(y) - CH - 3;
    const fx = Math.round(x), fy = Math.round(y);
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(fx - 5, fy - 1, 10, 2); c.fillRect(fx - 4, fy - 2, 8, 4);
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.drawImage(this.po, L + ox, Tp + oy);
    c.drawImage(this.pc, L, Tp);
  }

  drawLight() {
    const c = this.ctx, h = this.minutes / 60;
    const layer = (col, a) => {
      if (a <= 0) return;
      c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = Math.min(1, a);
      c.fillStyle = col; c.fillRect(0, 0, W, H); c.restore();
    };
    if (h < 7) layer('#ffb89a', (7 - h) * 0.5);
    else if (h >= 17 && h < 19) layer('#ffb070', ((h - 17) / 2) * 0.45);
    else if (h >= 19 && h < 21) { layer('#ffb070', ((21 - h) / 2) * 0.45); layer('#2b3a7a', ((h - 19) / 2) * 0.75); }
    else if (h >= 21) layer('#2b3a7a', 0.75);
    if (this.weather === 'rain' && this.area !== 'Crystal Cave') layer('#7a8aa0', 0.35);
    const night = h >= 18.5 || h < 6.5;
    if (night && this.area !== 'Crystal Cave') {
      const a = Math.min(1, h >= 18.5 ? (h - 18.5) / 1.5 : 1);
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (const hs of HOUSES) {
      const hx = hs.x * T - this.cam.x, hy = hs.y * T - this.cam.y;
      if (hx < -80 || hx > W + 40 || hy < -80 || hy > H + 40) continue;
      for (const [wx0, wy, ww, wh] of this.houseWindows(hs)) {
        const wx = wx0 + 1;
        c.globalAlpha = 0.55 * a; c.fillStyle = '#ffb850'; c.fillRect(hx + wx, hy + wy + 1, ww - 2, wh - 2);
        const g = c.createRadialGradient(hx + wx + 4, hy + wy + 5, 1, hx + wx + 4, hy + wy + 8, 22);
        g.addColorStop(0, 'rgba(255,180,80,0.35)'); g.addColorStop(1, 'rgba(255,180,80,0)');
        c.globalAlpha = a; c.fillStyle = g; c.fillRect(hx + wx - 20, hy + wy - 16, 48, 48);
      }
      }
      for (const o of this.objects || []) {
        if (o.kind !== 'campfire' && o.kind !== 'lantern') continue;
        const ox = o.x * T - this.cam.x + 8, oy = o.y * T - this.cam.y + (o.kind === 'lantern' ? -5 : 8);
        if (ox < -60 || ox > W + 60 || oy < -60 || oy > H + 60) continue;
        const r = o.kind === 'campfire' ? 40 + Math.sin(this.t * 7 + o.x) * 2 : 34;
        const g = c.createRadialGradient(ox, oy, 1, ox, oy, r);
        g.addColorStop(0, 'rgba(255,190,90,0.55)'); g.addColorStop(1, 'rgba(255,170,70,0)');
        c.globalAlpha = a; c.fillStyle = g; c.fillRect(ox - r, oy - r, r * 2, r * 2);
      }
      if (h >= 19.5 || h < 5) {
        for (const f of this.flies) {
          const sx = f.x * W, sy = f.y * H;
          const wx = sx + this.cam.x, wy = sy + this.cam.y;
          const tc = tileAt(wx, wy);
          if (WATER.has(tc) || tc === 'C' || tc === '#') continue;
          const blink = Math.sin(this.t * 2 + f.ph * 3);
          if (blink < -0.2) continue;
          c.globalAlpha = 0.25 * a * (blink + 0.2); c.fillStyle = '#ffee70';
          c.fillRect(Math.round(sx) - 1, Math.round(sy) - 1, 3, 3);
          c.globalAlpha = a * (blink + 0.2); c.fillStyle = '#fffbb0';
          c.fillRect(Math.round(sx), Math.round(sy), 1, 1);
        }
      }
      c.restore();
    }
    if (this.area === 'Crystal Cave') {
      const d = this.dark.getContext('2d');
      d.globalCompositeOperation = 'source-over';
      d.clearRect(0, 0, W, H);
      d.fillStyle = 'rgba(8,6,20,0.82)';
      d.fillRect(0, 0, W, H);
      d.globalCompositeOperation = 'destination-out';
      const px = this.p.x - this.cam.x, py = this.p.y - 8 - this.cam.y;
      const flick = 1 + Math.sin(this.t * 9) * 0.03;
      const g = d.createRadialGradient(px, py, 8, px, py, 70 * flick);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.6, 'rgba(0,0,0,0.75)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = g;
      d.fillRect(0, 0, W, H);
      c.drawImage(this.dark, 0, 0);
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.08;
      c.fillStyle = '#ffb060'; c.beginPath(); c.arc(px, py, 40, 0, Math.PI * 2); c.fill(); c.restore();
    }
  }

  drawMinimap() {
    const c = this.ctx, s = 2, mw = WT * s, mh = HT * s;
    const x = Math.round((W - mw) / 2), y = Math.round((H - mh) / 2);
    c.fillStyle = '#4a2c14'; c.fillRect(x - 3, y - 3, mw + 6, mh + 6);
    c.fillStyle = '#d9a766'; c.fillRect(x - 2, y - 2, mw + 4, mh + 4);
    c.drawImage(this.minimap, x, y, mw, mh);
    c.strokeStyle = 'rgba(255,255,255,0.8)';
    c.strokeRect(x + (this.cam.x / T) * s + 0.5, y + (this.cam.y / T) * s + 0.5, (W / T) * s, (H / T) * s);
    if (Math.sin(this.t * 8) > -0.3) {
      c.fillStyle = '#ff3b3b';
      c.fillRect(x + Math.floor(this.p.x / T) * s - 1, y + Math.floor(this.p.y / T) * s - 1, 4, 4);
    }
  }

  drawMinigame() {
    const c = this.ctx, m = this.mg, x = Math.round(m.x), y = m.y;
    c.fillStyle = '#4a2c14'; c.fillRect(x - 1, y - 1, 33, m.barH + 12);
    c.fillStyle = '#a8703e'; c.fillRect(x, y, 31, m.barH + 10);
    c.fillStyle = '#7a4b24'; c.fillRect(x + 3, y + 4, 18, m.barH + 2);
    c.fillStyle = '#1d4a6e'; c.fillRect(x + 4, y + 5, 16, m.barH);
    c.fillStyle = '#255a82';
    for (let i = 0; i < m.barH; i += 8) c.fillRect(x + 4, y + 5 + i, 16, 3);
    const zy = Math.round(y + 5 + m.zoneY);
    c.fillStyle = m.inZone ? 'rgba(140,240,100,0.75)' : 'rgba(110,200,80,0.55)';
    c.fillRect(x + 4, zy, 16, m.zoneH);
    c.fillStyle = '#d4ffb8'; c.fillRect(x + 4, zy, 16, 1); c.fillRect(x + 4, zy + m.zoneH - 1, 16, 1);
    const shake = m.inZone ? Math.round(Math.sin(this.t * 60)) : 0;
    drawSprite(c, 'mini', m.f.colors, x + 8 + shake, Math.round(y + 5 + m.fy - 2));
    c.fillStyle = '#2b1a10'; c.fillRect(x + 23, y + 4, 6, m.barH + 2);
    const ph = Math.round(clamp(m.progress, 0, 1) * m.barH);
    c.fillStyle = `hsl(${clamp(m.progress, 0, 1) * 120},80%,50%)`;
    c.fillRect(x + 24, y + 5 + m.barH - ph, 4, ph);
  }
}

const ICON = {
  axe: { m: '#9aa3ad', w: '#eef4f8', b: '#b07840', d: '#5a3a1e' },
  pick: { m: '#8f98a3', w: '#eef4f8', b: '#b07840', d: '#5a3a1e' },
};
