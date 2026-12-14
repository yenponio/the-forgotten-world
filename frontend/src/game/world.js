// Procedurally laid-out world map (same every time).
//   g grass  f flowers  T tree  r rock  b bush  p path  H house  S stump
//   s sand   d dock     B bridge  P palm tree
//   q swamp grass  e cattails  W willow tree
//   C cliff  c cave floor  O copper ore
//   w pond water  l lily pad  v river  o ocean  k lake  m swamp water  u cave pool
export const T = 16, WT = 96, HT = 64;
export const WATER = new Set(['w', 'l', 'v', 'o', 'k', 'm', 'u']);
export const WALK = new Set(['g', 'f', 's', 'd', 'B', 'p', 'q', 'e', 'c']);
export const TREES = new Set(['T', 'P', 'W']);
export const HOUSES = [
  { id: 'home', x: 6, y: 3, w: 4, h: 4, roof: '#c0442f', wall: '#c99a62', trim: '#7a2a1e', chimney: true },
  { id: 'rosa', x: 19, y: 25, w: 4, h: 4, roof: '#8a4ab8', wall: '#e8d8c0', trim: '#4a2a6a' },
  { id: 'mae', x: 24, y: 25, w: 4, h: 4, roof: '#d85a3a', wall: '#f0e0c0', trim: '#7a2a1e', chimney: true },
  { id: 'lily', x: 34, y: 25, w: 4, h: 4, roof: '#e0708a', wall: '#f8ecd8', trim: '#8a3a4a' },
  { id: 'ben', x: 39, y: 25, w: 4, h: 4, roof: '#3a9a8a', wall: '#d8c8a8', trim: '#1a5a4a' },
  { id: 'pip', x: 44, y: 25, w: 4, h: 4, roof: '#e8a03a', wall: '#e8d8b0', trim: '#8a5a1a' },
  { id: 'ivy', x: 59, y: 25, w: 4, h: 4, roof: '#5a3a6a', wall: '#a8b890', trim: '#2a1a3a', chimney: true },
  { id: 'nora', x: 64, y: 25, w: 4, h: 4, roof: '#2a5a9a', wall: '#e8e0d0', trim: '#1a3a6a', chimney: true },
  { id: 'kai', x: 69, y: 25, w: 4, h: 4, roof: '#e8c83a', wall: '#d8b888', trim: '#8a6a1a' },
  { id: 'theo', x: 74, y: 25, w: 4, h: 4, roof: '#4a8a3a', wall: '#b88a5a', trim: '#2a4a1a', chimney: true },
  { id: 'grit', x: 78, y: 15, w: 4, h: 4, roof: '#6a6a7a', wall: '#a89a88', trim: '#3a3a44' },
];
export const HOUSE = HOUSES[0];
export const SHOP = { x: 14, y: 26, w: 4, h: 3 };
export const BIN = { x: 10, y: 5 };

export const hash = (x, y, n = 0) => {
  let h = Math.imul(x * 374761393 + y * 668265263 + n * 982451653, 1274126177);
  h ^= h >>> 13;
  return ((Math.imul(h, 1103515245) >>> 0) % 1000) / 1000;
};

export const riverX = (y) => 58 + Math.round(Math.sin(y * 0.18) * 3);
export const shoreY = (x) => 54 + Math.round(Math.sin(x * 0.2) * 1.3);
export const coastX = (y) => 88 + Math.round(Math.sin(y * 0.3) * 1.2);
const BRIDGES = [12, 30, 44];
const GROVES = [[5, 20, 3.5], [29, 15, 2.5], [38, 24, 3], [48, 22, 3], [24, 30, 2.5], [52, 36, 2.5]];

export const PONDS = [
  { name: 'Meadow Pond', x: 17, y: 15.5, rx: 8.5, ry: 5.5 },
  { name: 'Hilltop Pond', x: 30, y: 22, rx: 4, ry: 3 },
  { name: 'Forest Pond', x: 72, y: 19, rx: 4.5, ry: 3.5 },
];
export const LAKE = { name: 'Misty Lake', x: 44, y: 10, rx: 7.5, ry: 5 };
export const SWAMP = { x0: 2, y0: 34, x1: 22, y1: 48 };
const SWAMP_POOLS = [[6, 38, 3, 2.2], [16, 37, 2.5, 2], [6, 44, 3, 2.3], [18, 44, 2.5, 2], [4, 48, 2, 1.4]];
export const FIELDS = { x0: 26, y0: 33, x1: 52, y1: 47 };
export const MOUNT = { x0: 66, y0: 0, x1: 86, y1: 9 };
const CAVE_ROOMS = [[76, 5.5, 4, 2.2], [70, 4, 3, 1.8], [82, 4.5, 3, 2], [77, 1.8, 2.5, 1.1]];
export const BOULDERS = { x0: 64, y0: 10, x1: 86, y1: 11 };

const inRect = (x, y, r) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
const ell = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;

function build() {
  const g = Array.from({ length: HT }, () => Array(WT).fill('g'));
  const inside = (x, y) => x >= 0 && y >= 0 && x < WT && y < HT;
  const each = (fn) => { for (let y = 0; y < HT; y++) for (let x = 0; x < WT; x++) fn(x, y); };

  // south + east ocean with wide beaches
  each((x, y) => {
    const sy = shoreY(x), cx = coastX(y);
    if (y > sy || x > cx) g[y][x] = 'o';
    else if (y > sy - 6 || x > cx - 5) g[y][x] = 's';
  });

  // ponds
  for (const p of PONDS)
    each((x, y) => {
      if (g[y][x] !== 'g' && g[y][x] !== 's') return;
      const d = ell(x, y, p.x, p.y, p.rx, p.ry) + (hash(x, y, 1) - 0.5) * 0.08;
      if (d < 1) g[y][x] = hash(x, y, 2) < 0.05 ? 'l' : 'w';
      else if (d < 1.4 && g[y][x] === 'g') g[y][x] = 's';
    });

  // misty lake with a small island
  each((x, y) => {
    const d = ell(x, y, LAKE.x, LAKE.y, LAKE.rx, LAKE.ry) + (hash(x, y, 3) - 0.5) * 0.06;
    const island = ell(x, y, LAKE.x + 1, LAKE.y, 1.8, 1.3);
    if (island < 1) g[y][x] = island < 0.4 ? 'g' : 's';
    else if (d < 1) g[y][x] = 'k';
    else if (d < 1.3 && g[y][x] === 'g') g[y][x] = 's';
  });

  // swamp
  each((x, y) => { if (inRect(x, y, SWAMP) && g[y][x] === 'g') g[y][x] = 'q'; });
  for (const [cx, cy, rx, ry] of SWAMP_POOLS)
    each((x, y) => {
      if (g[y][x] !== 'q') return;
      if (ell(x, y, cx, cy, rx, ry) + (hash(x, y, 4) - 0.5) * 0.15 < 1) g[y][x] = hash(x, y, 5) < 0.08 ? 'l' : 'm';
    });
  each((x, y) => {
    if (g[y][x] !== 'q') return;
    const nearWater = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx] === 'm');
    if (nearWater && hash(x, y, 6) < 0.55) g[y][x] = 'e';
  });

  // river (flows into the ocean)
  for (let y = 0; y < HT; y++) {
    const cx = riverX(y);
    for (let x = cx - 3; x <= cx + 2; x++) if (g[y][x] !== 'o') g[y][x] = 'v';
    for (const x of [cx - 4, cx + 3]) if (g[y][x] === 'g') g[y][x] = 's';
  }

  // rocky peaks with a cave carved inside
  each((x, y) => { if (inRect(x, y, MOUNT) && g[y][x] === 'g') g[y][x] = 'C'; });
  const carve = (x, y) => { if (inRect(x, y, MOUNT) && x > MOUNT.x0 && x < MOUNT.x1 && y > 0) g[y][x] = 'c'; };
  for (const [cx, cy, rx, ry] of CAVE_ROOMS)
    each((x, y) => { if (ell(x, y, cx, cy, rx, ry) < 1) carve(x, y); });
  for (const [a, b] of [[0, 1], [0, 2], [0, 3]]) {
    const [x0, y0] = CAVE_ROOMS[a], [x1, y1] = CAVE_ROOMS[b];
    for (let t = 0; t <= 1; t += 0.02) {
      const x = Math.round(x0 + (x1 - x0) * t), y = Math.round(y0 + (y1 - y0) * t);
      carve(x, y); carve(x + 1, y); carve(x, y + 1);
    }
  }
  for (let y = 6; y <= MOUNT.y1; y++) { carve(75, y); carve(76, y); }
  each((x, y) => { if (g[y][x] === 'c' && ell(x, y, 82.5, 4.5, 1.8, 1.1) < 1) g[y][x] = 'u'; });

  const base = g.map((r) => [...r]); // what lies under docks, bridges, trees

  // bridges
  for (const by of BRIDGES) {
    const cx = riverX(by);
    for (let y = by; y <= by + 1; y++) for (let x = cx - 5; x <= cx + 4; x++) g[y][x] = 'B';
  }
  // docks & piers
  for (let y = 9; y <= 13; y++) for (const x of [17, 18]) if (g[y][x] !== 'g') g[y][x] = 'd';
  for (let x = 35; x <= 40; x++) for (const y of [10, 11]) if (g[y][x] !== 'g') g[y][x] = 'd';
  { const sy = shoreY(30); for (let y = sy - 2; y <= sy + 6; y++) for (const x of [30, 31]) g[y][x] = 'd'; }
  { const cx = coastX(40); for (let x = cx - 2; x <= cx + 6; x++) for (const y of [40, 41]) g[y][x] = 'd'; }

  // paths
  const path = (x, y) => { if (inside(x, y) && 'gfq'.includes(g[y][x])) g[y][x] = 'p'; };
  for (let y = 6; y <= 50; y++) { path(11, y); path(12, y); }
  for (let x = 11; x < coastX(30) - 4; x++) { path(x, 30); path(x, 31); }
  for (let x = 13; x < riverX(44) - 5; x++) { path(x, 44); path(x, 45); }
  for (let x = 13; x <= 18; x++) path(x, 8);
  for (let x = 19; x <= 36; x++) path(x, 8);
  for (let y = 8; y <= 11; y++) { path(34, y); path(35, y); }
  for (let x = 8; x <= 12; x++) path(x, 6);
  for (let x = riverX(12) + 5; x <= 72; x++) { path(x, 12); path(x, 13); }
  for (let y = 31; y <= 40; y++) { path(80, y); path(81, y); }
  for (let x = 80; x < coastX(40) - 4; x++) { path(x, 40); path(x, 41); }
  for (let x = 72; x <= 76; x++) { path(x, 12); path(x, 13); }
  for (let y = 10; y <= 11; y++) { path(75, y); path(76, y); }

  // houses, shipping bin and shop
  for (const hs of HOUSES) {
    for (let y = hs.y; y < hs.y + hs.h; y++)
      for (let x = hs.x; x < hs.x + hs.w; x++) g[y][x] = 'H';
    if (hs.id === 'home') continue;
    if (hs.id === 'grit') {
      for (let y = 13; y <= hs.y + hs.h; y++) path(hs.x - 1, y);
      for (let x = hs.x - 1; x <= hs.x + Math.floor(hs.w / 2); x++) path(x, hs.y + hs.h);
      for (let x = 77; x <= hs.x; x++) { path(x, 12); path(x, 13); }
    } else {
      for (let y = hs.y + hs.h; y <= 30; y++) path(hs.x + Math.floor(hs.w / 2), y);
    }
  }
  g[BIN.y][BIN.x] = 'X';
  for (let y = SHOP.y; y < SHOP.y + SHOP.h; y++)
    for (let x = SHOP.x; x < SHOP.x + SHOP.w; x++) g[y][x] = 'Z';
  for (let x = SHOP.x - 1; x <= SHOP.x + SHOP.w; x++) path(x, SHOP.y + SHOP.h);
  for (let y = SHOP.y + SHOP.h; y <= 30; y++) path(SHOP.x + 1, y);

  // trees, flowers and decorations
  each((x, y) => {
    const c = g[y][x];
    const h = hash(x, y, 7);
    if (c === 'g' && inRect(x, y, BOULDERS)) {
      if (h < 0.35) g[y][x] = hash(x, y, 9) < 0.25 ? 'O' : 'r';
      return;
    }
    if (c === 'c') {
      const inRoom = CAVE_ROOMS.some(([cx, cy, rx, ry]) => ell(x, y, cx, cy, rx, ry) < 0.75);
      if (inRoom && y < MOUNT.y1 - 2 && h < 0.18) g[y][x] = h < 0.09 ? 'O' : 'r';
      return;
    }
    if (c === 'g') {
      if (x < 2 || y < 2) { g[y][x] = 'T'; return; }
      if (Math.abs(x - 17) < 5 && y < 10) return; // keep the start area open
      if (ell(x, y, LAKE.x + 1, LAKE.y, 1.8, 1.3) < 0.4) { g[y][x] = 'T'; return; } // island tree
      const east = x > riverX(y) + 4;
      const fields = inRect(x, y, FIELDS);
      const grove = GROVES.some(([gx, gy, r]) => Math.hypot(x - gx, y - gy) < r);
      if (fields) {
        if (h < 0.45) g[y][x] = 'f';
        else if (h < 0.47) g[y][x] = 'b';
      } else if (grove && hash(x, y, 8) < 0.5) g[y][x] = 'T';
      else if (h < (east ? 0.26 : 0.06)) g[y][x] = 'T';
      else if (h < (east ? 0.3 : 0.1)) g[y][x] = 'f';
      else if (h < (east ? 0.33 : 0.125)) g[y][x] = 'r';
      else if (h < (east ? 0.36 : 0.14)) g[y][x] = 'b';
    } else if (c === 'q') {
      if (h < 0.12) g[y][x] = 'W';
      else if (h < 0.15) g[y][x] = 'r';
    } else if (c === 's') {
      const beach = y > shoreY(x) - 6 || x > coastX(y) - 5;
      const nextToWater = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => WATER.has(g[y + dy]?.[x + dx]) || g[y + dy]?.[x + dx] === 'd');
      if (beach && !nextToWater && h < 0.06) g[y][x] = 'P';
    }
  });

  // wooden fence around the home yard (gap at the bottom-right where the path leaves)
  const fence = (x, y) => { if ('gfrbT'.includes(g[y][x])) g[y][x] = 'F'; };
  for (let x = 4; x <= 13; x++) fence(x, 2);
  for (let y = 2; y <= 8; y++) fence(4, y);
  for (let y = 2; y <= 7; y++) fence(13, y);
  for (let x = 4; x <= 10; x++) fence(x, 8);

  // keep the space right around each house clear of trees, rocks and bushes
  for (const hs of HOUSES)
    for (let y = hs.y - 2; y <= hs.y + hs.h; y++)
      for (let x = hs.x - 1; x <= hs.x + hs.w; x++)
        if (g[y]?.[x] && 'TPWrb'.includes(g[y][x])) g[y][x] = 'g';

  return { g, base };
}

export const { g: MAP, base: BASE } = build();
const ORIGINAL = MAP.map((r) => [...r]);

// Apply saved changes (chopped trees, broken rocks) on top of the original map.
export function applyWorld(changes = {}) {
  for (let y = 0; y < HT; y++) for (let x = 0; x < WT; x++) MAP[y][x] = ORIGINAL[y][x];
  for (const [k, v] of Object.entries(changes)) {
    const [x, y] = k.split(',').map(Number);
    if (MAP[y]?.[x] !== undefined) MAP[y][x] = v;
  }
}
export const setTile = (tx, ty, c) => { if (MAP[ty]?.[tx] !== undefined) MAP[ty][tx] = c; };

// distance (in tiles) from each water tile to the nearest bank
const DIST = MAP.map((r) => r.map(() => Infinity));
{
  const q = [];
  for (let y = 0; y < HT; y++)
    for (let x = 0; x < WT; x++)
      if (!WATER.has(BASE[y][x])) { DIST[y][x] = 0; q.push([x, y]); }
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= WT || ny >= HT) continue;
        if (DIST[ny][nx] > DIST[y][x] + 1) { DIST[ny][nx] = DIST[y][x] + 1; q.push([nx, ny]); }
      }
  }
}

export const tile = (tx, ty) => MAP[ty]?.[tx] ?? '#';
export const tileAt = (x, y) => tile(Math.floor(x / T), Math.floor(y / T));
export const baseAt = (tx, ty) => BASE[ty]?.[tx] ?? '#';

export const waterArea = (c) => ({ v: 'river', o: 'ocean', k: 'lake', m: 'swamp', u: 'cave' }[c] || 'pond');

export function depthAtTile(tx, ty) {
  const c = baseAt(tx, ty);
  if (!WATER.has(c)) return 0;
  const norm = c === 'v' ? 2 : c === 'm' ? 2.5 : c === 'u' ? 1 : c === 'k' ? 4 : 4.5;
  return Math.max(0, Math.min(1, (DIST[ty][tx] - 1) / norm));
}

export const isBeach = (tx, ty) => ty > shoreY(tx) - 6 || tx > coastX(ty) - 5;

export function regionName(x, y) {
  const tx = Math.floor(x / T), ty = Math.floor(y / T);
  if (baseAt(tx, ty) === 'c') return 'Crystal Cave';
  if (inRect(tx, ty, MOUNT) || inRect(tx, ty, BOULDERS)) return 'Rocky Peaks';
  if (ty > shoreY(tx) - 7) return 'Sunny Beach';
  if (tx > coastX(ty) - 6) return 'Coral Cove';
  if (ell(tx, ty, LAKE.x, LAKE.y, LAKE.rx + 4, LAKE.ry + 4) < 1) return LAKE.name;
  for (const p of PONDS.slice(1))
    if (ell(tx, ty, p.x, p.y, p.rx + 3, p.ry + 3) < 1) return p.name;
  if (inRect(tx, ty, SWAMP)) return 'Mossy Swamp';
  if (inRect(tx, ty, FIELDS)) return 'Flower Fields';
  const rx = riverX(ty);
  if (tx > rx + 4) return 'Eastwood';
  if (tx >= rx - 5) return 'Willow River';
  return 'Meadow Pond';
}

export const MAP_COLORS = {
  g: '#6cb543', f: '#8cc95a', F: '#a8703e', T: '#2f6b30', S: '#8a5a2e', r: '#8d8d96', b: '#3f8a3a', p: '#c9a26a', H: '#b5462e',
  X: '#8a5a2e', Z: '#3f7cc4',
  s: '#e7cf8d', d: '#a8703e', B: '#a8703e', P: '#4f9a3c', q: '#557a42', e: '#6a8a3a', W: '#2f5a2a',
  C: '#7a6a5a', c: '#4a4238', O: '#d8843a',
  w: '#4a90d0', l: '#4a90d0', v: '#50b4c8', o: '#2a64a8', k: '#3f7fb8', m: '#5a7a4a', u: '#2a4a70',
};
