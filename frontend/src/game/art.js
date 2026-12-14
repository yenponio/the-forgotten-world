// Pre-rendered pixel art for bigger objects (trees) and drawing helpers.

export function disc(c, cx, cy, r, col) {
  c.fillStyle = col;
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.floor(Math.sqrt(r * r - dy * dy));
    c.fillRect(cx - w, cy + dy, 2 * w + 1, 1);
  }
}

// Tree sprites are 32x40; the bottom-centre of the trunk sits at (16, 38).
export const TREE_W = 32, TREE_H = 40, TREE_BASE_X = 16, TREE_BASE_Y = 38;

function canvas(w, h) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  return [cv, cv.getContext('2d')];
}

const LEAVES = {
  spring: ['#1a4020', '#3a8a3a', '#52a848', '#7cc860', '#b0e890'],
  summer: ['#183a1d', '#2a6a30', '#3c8a3a', '#5fb050', '#8fd16a'],
  fall: ['#4a2410', '#b8562a', '#d87a34', '#f0a848', '#ffd080'],
  winter: ['#22302a', '#3e4e44', '#4e6056', '#62746a', '#7a8a80'],
};

function oak(extra, season = 'summer') {
  const [OUT, BASE, MID, LIGHT, SPARK] = LEAVES[season];
  const [cv, c] = canvas(TREE_W, TREE_H);
  // trunk
  c.fillStyle = '#3d2414'; c.fillRect(12, 22, 8, 17); c.fillRect(9, 36, 14, 3);
  c.fillStyle = '#7a4a28'; c.fillRect(13, 22, 6, 16); c.fillRect(10, 37, 12, 1);
  c.fillStyle = '#9a6234'; c.fillRect(14, 22, 2, 15);
  c.fillStyle = '#5a3418'; c.fillRect(17, 24, 1, 13); c.fillRect(15, 30, 1, 3);
  // canopy
  const blobs = [[16, 12, 10], [9, 17, 7], [23, 17, 7], [16, 21, 7], [10, 9, 6], [22, 9, 6]];
  for (const [x, y, r] of blobs) disc(c, x, y, r + 1, OUT);
  for (const [x, y, r] of blobs) disc(c, x, y, r, BASE);
  for (const [x, y, r] of blobs) disc(c, x - 1, y - 2, r - 2, MID);
  for (const [x, y, r] of blobs) disc(c, x - 2, y - 4, Math.max(1, r - 5), LIGHT);
  c.fillStyle = SPARK;
  for (const [x, y] of [[8, 6], [13, 4], [19, 5], [6, 13], [20, 14], [12, 16]]) c.fillRect(x, y, 1, 1);
  if (season === 'winter') {
    for (const [x, y, r] of blobs) disc(c, x, y - Math.ceil(r / 2), Math.max(1, r - 3), '#eef6fa');
    for (const [x, y, r] of blobs) disc(c, x - 1, y - Math.ceil(r / 2) - 1, Math.max(1, r - 5), '#ffffff');
  }
  if (season === 'fall') {
    c.fillStyle = '#e8c050';
    for (const [x, y] of [[4, 34], [24, 35], [11, 37], [20, 37]]) c.fillRect(x, y, 2, 1);
  }
  if (extra && season !== 'winter' && !(extra === 'blossom' && season === 'fall')) {
    const col = extra === 'fruit' ? '#e0473a' : '#f5a3c7';
    for (const [x, y] of [[9, 12], [18, 8], [23, 15], [14, 19], [5, 17], [26, 19], [12, 6]]) {
      c.fillStyle = col; c.fillRect(x, y, 2, 2);
      c.fillStyle = '#ffffff'; c.fillRect(x, y, 1, 1);
    }
  }
  return cv;
}

function pine(season = 'summer') {
  const [cv, c] = canvas(TREE_W, TREE_H);
  c.fillStyle = '#3d2414'; c.fillRect(13, 29, 6, 10);
  c.fillStyle = '#6b4226'; c.fillRect(14, 29, 4, 9);
  c.fillStyle = '#8a5a32'; c.fillRect(14, 29, 1, 9);
  const tiers = [[1, 11, 6], [7, 12, 9], [13, 13, 12], [19, 12, 14]];
  for (const [top, h, hw] of tiers) {
    for (let i = 0; i <= h; i++) {
      const w = Math.round((i / h) * hw);
      c.fillStyle = '#123323'; c.fillRect(16 - w - 1, top + i, 2 * w + 2, 1);
    }
    c.fillStyle = '#123323'; c.fillRect(16 - hw - 1, top + h + 1, 2 * hw + 2, 1);
    for (let i = 0; i <= h; i++) {
      const w = Math.round((i / h) * hw);
      c.fillStyle = '#245a3a'; c.fillRect(16 - w, top + i, 2 * w + 1, 1);
      c.fillStyle = '#3a8050'; c.fillRect(16 - w, top + i, Math.max(1, w), 1);
      if (i > 2 && i % 3 === 0) { c.fillStyle = '#5aa86a'; c.fillRect(16 - w + 1, top + i, Math.max(1, Math.floor(w / 2)), 1); }
      if (season === 'winter' && i < 4) { c.fillStyle = i < 2 ? '#ffffff' : '#e0eef4'; c.fillRect(16 - w, top + i, 2 * w + 1, 1); }
    }
    if (season === 'winter') { c.fillStyle = '#eef6fa'; c.fillRect(16 - hw, top + h, 2 * hw + 1, 1); }
  }
  return cv;
}

function palm() {
  const [cv, c] = canvas(TREE_W, TREE_H);
  // curved trunk
  for (let i = 0; i < 24; i++) {
    const y = 38 - i, x = Math.round(14 + Math.sin(i / 24 * 1.6) * 5);
    c.fillStyle = '#4a2c18'; c.fillRect(x - 1, y, 6, 1);
    c.fillStyle = i % 4 < 2 ? '#b07a4a' : '#8a5a32'; c.fillRect(x, y, 4, 1);
    c.fillStyle = '#c99a62'; c.fillRect(x, y, 1, 1);
  }
  const top = [19, 13];
  const fronds = [[-1, 9, 13], [1, 9, 13], [-0.6, 11, 10], [0.6, 11, 10], [-1, 3, 12], [1, 3, 12], [-0.3, -7, 7], [0.4, -7, 7]];
  const pts = fronds.map(([dx, droop, len]) => {
    const out = [];
    for (let i = 0; i <= len; i++) {
      const k = i / len;
      out.push([Math.round(top[0] + dx * i), Math.round(top[1] + k * k * droop - Math.sin(k * Math.PI) * 3)]);
    }
    return out;
  });
  c.fillStyle = '#1a3d1f';
  for (const f of pts) for (const [x, y] of f) c.fillRect(x - 1, y - 1, 4, 4);
  for (const f of pts) for (const [i, [x, y]] of f.entries()) {
    c.fillStyle = i % 3 === 0 ? '#2f7a34' : '#4f9a3c'; c.fillRect(x, y, 2, 2);
    c.fillStyle = '#7cc15a'; c.fillRect(x, y, 1, 1);
  }
  for (const [x, y] of [[17, 15], [21, 15], [19, 17]]) { disc(c, x, y, 2, '#3d2414'); disc(c, x, y, 1, '#7a4a28'); }
  return cv;
}

function willow() {
  const [cv, c] = canvas(TREE_W, TREE_H);
  c.fillStyle = '#2e1c10'; c.fillRect(12, 22, 8, 17); c.fillRect(9, 36, 14, 3);
  c.fillStyle = '#5a4030'; c.fillRect(13, 22, 6, 16);
  c.fillStyle = '#6e5038'; c.fillRect(14, 22, 2, 15);
  const blobs = [[16, 11, 10], [8, 15, 7], [24, 15, 7]];
  for (const [x, y, r] of blobs) disc(c, x, y, r + 1, '#1d2e18');
  for (const [x, y, r] of blobs) disc(c, x, y, r, '#3f5f34');
  for (const [x, y, r] of blobs) disc(c, x - 1, y - 2, r - 3, '#557a42');
  // hanging strands
  for (let x = 2; x <= 30; x += 2) {
    const len = 8 + ((x * 7) % 9);
    const y0 = 14 + Math.round(Math.abs(16 - x) / 3);
    c.fillStyle = '#1d2e18'; c.fillRect(x - 1, y0, 3, len + 1);
    c.fillStyle = x % 4 ? '#557a42' : '#6e9a4e'; c.fillRect(x, y0, 1, len);
  }
  c.fillStyle = '#8ab860';
  for (const [x, y] of [[10, 6], [15, 4], [20, 7], [7, 12]]) c.fillRect(x, y, 1, 1);
  return cv;
}

const TREES = {};
// adds a 1px dark outline around the opaque pixels of a sprite (chunky cozy-game look)
function outlined(src, col = [28, 34, 18]) {
  const w = src.width, h = src.height;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const sd = src.getContext('2d').getImageData(0, 0, w, h).data;
  const o = out.getContext('2d'); o.drawImage(src, 0, 0);
  const img = o.getImageData(0, 0, w, h), d = img.data;
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && sd[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (on(x, y)) continue;
      if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) {
        const i = (y * w + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      }
    }
  o.putImageData(img, 0, 0);
  return out;
}

export function treeSprites(season = 'summer') {
  if (!TREES[season]) {
    TREES[season] = {
      oak: oak(null, season), fruit: oak('fruit', season), blossom: oak(season === 'spring' ? 'blossom' : 'fruit', season),
      pine: pine(season), palm: palm(), willow: willow(),
    };
    if (season === 'spring') TREES[season].fruit = oak('blossom', season);
    for (const k of Object.keys(TREES[season])) TREES[season][k] = outlined(TREES[season][k]);
  }
  return TREES[season];
}
