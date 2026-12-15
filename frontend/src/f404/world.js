// Map layouts for 404: THE FORGOTTEN WORLD.
// Grids are built in code so the layouts stay consistent; entities (houses, NPCs, props) live in scenes.js.
//
// tile legend
//   ' ' void (solid)          '#' wall top (solid)     'W' wall face (solid)
//   '.' floor / path          ',' snow / forest ground 'p' plaza stone        '=' trodden road
//   'T' tree (solid)          'f' fence (solid)        'w' water (solid)       'v' deleted ground (walk)
//   'h' tall grass (hide)     'x' corrupted ground     'X' corrupted block     'k' rock (solid)
//   'o' clearing              'S' server rack (solid)  'd' desk (solid)        'L' locker (solid)
//   'P' loose wall panel      'r' final-room floor     'c' cable floor         'D' locked door (solid)
import { hash } from './art.js';

// locker columns in the facility locker room (numbered 1..7 from left); the gap is the doorway
export const LOCKERS = [14, 15, 16, 17, 20, 21, 22];

export const SOLID = new Set([' ', '#', 'W', 'T', 'f', 'w', 'X', 'k', 'S', 'd', 'L', 'P', 'D']);

function grid(w, h, fill) {
  return Array.from({ length: h }, () => Array(w).fill(fill));
}
function rect(g, x0, y0, x1, y1, ch) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g[y] && g[y][x] !== undefined) g[y][x] = ch;
}
function ellipse(g, cx, cy, rx, ry, ch) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && g[y] && g[y][x] !== undefined) g[y][x] = ch;
}
// turns void next to floor into walls: a face ('W') directly above floor, a dark top ('#') elsewhere
function autoWalls(g) {
  const h = g.length, w = g[0].length;
  const floor = (x, y) => y >= 0 && y < h && x >= 0 && x < w && g[y][x] !== ' ' && g[y][x] !== '#' && g[y][x] !== 'W';
  const out = g.map((r) => [...r]);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (g[y][x] !== ' ') continue;
      let near = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (floor(x + dx, y + dy)) near = true;
      if (!near && floor(x, y + 2)) near = true; // two-tall walls above rooms
      if (near) out[y][x] = floor(x, y + 1) ? 'W' : '#';
    }
  return out;
}

// ---------------------------------------------------------------- chapter 1: the starting room
function buildRoom() {
  let g = grid(14, 12, ' ');
  rect(g, 2, 3, 11, 9, '.');
  g = autoWalls(g);
  g[10][6] = 'D'; // the door in the bottom wall
  return g;
}

// ---------------------------------------------------------------- chapter 2: the town
function buildTown() {
  const W = 46, H = 34;
  const g = grid(W, H, ',');
  // border forest
  rect(g, 0, 0, W - 1, 1, 'T'); rect(g, 0, H - 2, W - 1, H - 1, 'T');
  rect(g, 0, 0, 1, H - 1, 'T'); rect(g, W - 2, 0, W - 1, H - 1, 'T');
  // north gate opening
  rect(g, 22, 0, 23, 1, '=');
  // roads
  rect(g, 22, 2, 23, H - 3, '=');
  rect(g, 2, 17, W - 3, 18, '=');
  // plaza
  rect(g, 18, 13, 27, 22, 'p');
  // house paths (doors face down)
  for (const x of [6, 13, 30, 37]) rect(g, x, 8, x, 16, '=');
  // miller house path (south side)
  rect(g, 30, 19, 30, 25, '='); rect(g, 30, 25, 34, 25, '=');
  // memorial garden fence
  for (let x = 4; x <= 13; x++) { g[23][x] = 'f'; g[30][x] = 'f'; }
  for (let y = 23; y <= 30; y++) { g[y][4] = 'f'; g[y][13] = 'f'; }
  g[23][8] = '='; g[23][9] = '='; rect(g, 8, 19, 9, 22, '=');
  // frozen pond (south-east)
  ellipse(g, 39.5, 27.5, 3.6, 2.6, 'w');
  // scattered pines, kept away from roads, plaza and buildings
  const keepClear = (x, y) =>
    (x >= 3 && x <= 16 && y >= 2 && y <= 10) || (x >= 27 && x <= 41 && y >= 2 && y <= 10) ||
    (x >= 29 && x <= 38 && y >= 19 && y <= 27) || (x >= 3 && x <= 14 && y >= 22 && y <= 31) ||
    (x >= 16 && x <= 29 && y >= 11 && y <= 24) || (x >= 35 && y >= 23);
  for (let y = 2; y < H - 2; y++)
    for (let x = 2; x < W - 2; x++) {
      if (g[y][x] !== ',' || keepClear(x, y)) continue;
      const near = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => g[y + dy][x + dx] === '=' || g[y + dy][x + dx] === 'p');
      if (!near && hash(x, y, 7) < 0.16) g[y][x] = 'T';
    }
  // hidden alcove behind your house: a narrow gap in the trees leads to a forgotten terminal
  rect(g, 2, 2, 3, 10, 'T');
  g[2][2] = ','; g[2][3] = ','; g[3][3] = ',';
  return g;
}

// ---------------------------------------------------------------- hidden: the debug room under the missing house
function buildDebug() {
  let g = grid(12, 10, ' ');
  rect(g, 2, 3, 9, 7, '.');
  return autoWalls(g);
}

// ---------------------------------------------------------------- chapter 3: the corrupted forest
function buildForest() {
  const W = 48, H = 40;
  const g = grid(W, H, ',');
  // dense trees everywhere first
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hash(x, y, 21) < 0.62 || x < 2 || y < 2 || x > W - 3 || y > H - 3) g[y][x] = 'T';
  const path = (x0, y0, x1, y1) => rect(g, x0, y0, x1, y1, '.');
  // entrance from town (bottom) and main trail north
  path(23, 30, 24, H - 1);
  path(23, 10, 24, 30);
  // the hollow: open centre where the Null patrols
  ellipse(g, 24, 24, 11, 6.5, 'o');
  // terminal grove at the top
  ellipse(g, 24, 7, 10, 4.6, 'o');
  // west trail -> Unit 07's clearing
  path(7, 24, 14, 25);
  ellipse(g, 7, 22, 4.2, 4, 'o');
  // east trail -> music box clearing
  path(34, 20, 40, 21);
  path(39, 12, 40, 21);
  ellipse(g, 40, 11, 4, 3.4, 'o');
  // north-west trail -> old shrine (memory fragment)
  path(8, 7, 15, 8);
  ellipse(g, 7, 7, 3.4, 3.2, 'o');
  // narrow hidden path east of the hollow -> message rock
  path(35, 28, 42, 28);
  ellipse(g, 43, 28, 2.2, 2, 'o');
  // tall grass hiding spots
  const grass = [[16, 22, 3, 2], [29, 26, 3, 2], [20, 28, 2, 1], [27, 19, 2, 1], [35, 20, 2, 2], [37, 13, 2, 2], [10, 24, 2, 1], [24, 13, 1, 2], [14, 26, 2, 1], [32, 23, 2, 1], [42, 9, 1, 2], [18, 9, 2, 1], [30, 9, 2, 1]];
  for (const [x, y, w, h] of grass) for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (g[yy][xx] !== 'T') g[yy][xx] = 'h';
  // corruption
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (g[y][x] === 'o' && hash(x, y, 31) < 0.12) g[y][x] = 'x';
      if (g[y][x] === '.' && hash(x, y, 32) < 0.06) g[y][x] = 'x';
    }
  for (const [x, y] of [[15, 24], [33, 25], [27, 6], [29, 5], [36, 21]]) g[y][x] = 'X';
  // rocks in the hollow give cover and shape the chase
  for (const [x, y] of [[19, 25], [28, 22], [24, 20], [21, 21]]) g[y][x] = 'k';
  // keep the terminal and hatch spots clear
  for (const [x, y] of [[17, 8], [24, 4], [31, 8], [24, 8], [24, 9], [23, 8], [23, 9], [24, 10]]) g[y][x] = 'o';
  return g;
}

// ---------------------------------------------------------------- chapter 4: the server facility
function buildFacility() {
  const W = 46, H = 31;
  let g = grid(W, H, ' ');
  const fl = (x0, y0, x1, y1, ch = '.') => rect(g, x0, y0, x1, y1, ch);
  fl(2, 3, 9, 8); // entry
  fl(13, 3, 32, 9); // server hall
  fl(2, 12, 43, 13); // corridor
  fl(5, 9, 6, 11); fl(22, 10, 23, 11); // connectors north
  fl(2, 17, 11, 27); fl(6, 14, 7, 16); // office
  fl(14, 17, 22, 27); fl(18, 14, 19, 16); // lockers
  fl(25, 17, 34, 27); fl(29, 14, 30, 16); // admin
  fl(37, 19, 42, 24); // secret room (behind a loose panel)
  fl(35, 21, 36, 21); // connector, sealed below
  g = autoWalls(g);
  g[21][35] = 'P'; g[21][36] = 'P';
  // cable runs
  for (let x = 3; x < 43; x += 1) if (hash(x, 1, 41) < 0.3) g[13][x] = 'c';
  // server racks
  for (const y of [5, 8]) for (let x = 15; x <= 30; x++) if (![18, 19, 23, 24, 28].includes(x)) g[y][x] = 'S';
  // desks
  for (const [x, y] of [[3, 19], [4, 19], [8, 19], [9, 19], [3, 24], [4, 24]]) g[y][x] = 'd';
  for (let x = 27; x <= 32; x++) g[18][x] = 'd';
  g[24][26] = 'd'; g[24][27] = 'd';
  // lockers along the top wall of the locker room
  for (const x of LOCKERS) g[17][x] = 'L';
  // the core door at the end of the corridor
  g[12][44] = 'D'; g[13][44] = 'D';
  return g;
}

// ---------------------------------------------------------------- chapter 5: the final terminal
function buildFinal() {
  const g = grid(20, 16, ' ');
  ellipse(g, 9.5, 8, 7.5, 5.4, 'r');
  rect(g, 8, 13, 11, 14, 'r');
  return g;
}

// ---------------------------------------------------------------- chapter 6: block 0 (the cabin memory)
function buildCabin() {
  let g = grid(14, 11, ' ');
  rect(g, 2, 3, 11, 8, '.');
  return autoWalls(g);
}

// ---------------------------------------------------------------- town house interiors
// floor from (x0,y0) to (x1,y1); the door sits in the bottom wall at column doorX
function buildInterior(w, h, x1, y1, doorX) {
  let g = grid(w, h, ' ');
  rect(g, 2, 3, x1, y1, '.');
  g = autoWalls(g);
  g[y1 + 1][doorX] = 'D';
  return g;
}
// door column and the row of the wall it sits in, used by scenes.js for the exit
export const INTERIORS = {
  shop: { door: [6, 9] }, anna: { door: [5, 8] }, hall: { door: [8, 10] }, miller: { door: [6, 9] },
};

export const MAPS = {
  room: { name: 'A Small Room', chapter: 1, theme: 'room', music: 'room', amb: ['room'], grid: buildRoom(), dark: 0.32 },
  town: { name: 'The Town', chapter: 2, theme: 'town', music: 'town', amb: ['wind'], grid: buildTown(), dark: 0.12 },
  debug: { name: '???', chapter: 2, theme: 'debug', music: null, amb: ['static', 'hum'], grid: buildDebug(), dark: 0.2 },
  forest: { name: 'Corrupted Forest', chapter: 3, theme: 'forest', music: 'forest', amb: ['wind', 'rain'], grid: buildForest(), dark: 0.5 },
  facility: { name: 'Server Facility', chapter: 4, theme: 'facility', music: 'facility', amb: ['hum'], grid: buildFacility(), dark: 0.42 },
  cabin: { name: 'Block 0', chapter: 6, theme: 'cabin', music: 'room', amb: ['room'], grid: buildCabin(), dark: 0.25 },
  in_shop: { name: "Eli's Shop", chapter: 2, theme: 'room', music: 'room', amb: ['room'], grid: buildInterior(14, 11, 11, 8, 6), dark: 0.3 },
  in_anna: { name: "Anna's House", chapter: 2, theme: 'room', music: 'room', amb: ['room'], grid: buildInterior(12, 10, 9, 7, 5), dark: 0.38 },
  in_hall: { name: 'Town Hall', chapter: 2, theme: 'room', music: 'room', amb: ['room'], grid: buildInterior(18, 12, 15, 9, 8), dark: 0.3 },
  in_miller: { name: 'The Miller House', chapter: 2, theme: 'room', music: 'room', amb: ['room'], grid: buildInterior(14, 11, 11, 8, 6), dark: 0.3 },
  final: { name: 'The Final Terminal', chapter: 7, theme: 'final', music: 'final', amb: ['void'], grid: buildFinal(), dark: 0.18 },
};

export function tileAt(map, tx, ty) {
  const g = map.grid;
  if (ty < 0 || ty >= g.length || tx < 0 || tx >= g[0].length) return ' ';
  return g[ty][tx];
}
