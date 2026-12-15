// All art for 404: THE FORGOTTEN WORLD is drawn in code.
// Style: flat colours, crisp black outlines, soft-blue snow town turning darker as the world breaks.

export const T = 16;
const OUT = '#08070d';

export function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function hash(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

// adds a 1px outline around every opaque pixel (canvas must already have 1px padding)
export function outlined(src, col = OUT) {
  const w = src.width, h = src.height;
  const out = mk(w, h);
  const o = out.getContext('2d');
  const sd = src.getContext('2d').getImageData(0, 0, w, h).data;
  const img = o.createImageData(w, h);
  const d = img.data;
  const rgb = [parseInt(col.slice(1, 3), 16), parseInt(col.slice(3, 5), 16), parseInt(col.slice(5, 7), 16)];
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && sd[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (on(x, y)) { d[i] = sd[i]; d[i + 1] = sd[i + 1]; d[i + 2] = sd[i + 2]; d[i + 3] = 255; }
      else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) { d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255; }
    }
  o.putImageData(img, 0, 0);
  return out;
}

const cache = new Map();
export function uncache(test) { for (const k of [...cache.keys()]) if (test(k)) cache.delete(k); }
export function cached(key, make) {
  let v = cache.get(key);
  if (!v) { v = make(); cache.set(key, v); }
  return v;
}

// ---------------------------------------------------------------- tiny 3x5 pixel font (signs, screens)
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
  9: '111101111001110', ' ': '000000000000000', '.': '000000000000010', ':': '000010000010000', '-': '000000111000000',
  '?': '110001010000010', '!': '010010010000010', _: '000000000000111', "'": '010010000000000', '/': '001001010100100',
  '#': '101111101111101', '>': '100010001010100',
};
export function pixText(c, s, x, y, col) {
  c.fillStyle = col;
  [...String(s).toUpperCase()].forEach((ch, i) => {
    const g = FONT[ch] || FONT['?'];
    for (let p = 0; p < 15; p++) if (g[p] === '1') c.fillRect(x + i * 4 + (p % 3), y + Math.floor(p / 3), 1, 1);
  });
}
export const textWidth = (s) => String(s).length * 4 - 1;

// ---------------------------------------------------------------- characters
// 16x24 humanoid. look: { skin, hair, hairStyle, top, topStyle, bottom, shoes, accent, faceless, eyes, eyeCol, child, beard, glasses, cap }
export function drawHuman(c, ox, oy, L, dir = 'down', frame = 0, pose = 'stand') {
  if (L.custom) return drawCustomHuman(c, ox, oy, L, dir, frame, pose);
  if (pose === 'blink') { pose = 'stand'; if (L.eyes !== 'glow') L = { ...L, eyes: 'closed' }; }
  const flip = dir === 'left';
  const side = dir === 'left' || dir === 'right';
  const up = dir === 'up';
  const W = 16;
  const r = (x, y, w, h, col) => { if (!col || w <= 0 || h <= 0) return; c.fillStyle = col; c.fillRect(ox + (flip ? W - x - w : x), oy + y, w, h); };
  const kid = !!L.child;
  const G = kid
    ? { hy: 5, bx: 5, bw: 6, by: 15, bh: 4, legY: 19, legH: 3, lw: 2, lx: [6, 8] }
    : { hy: 1, bx: 4, bw: 8, by: 11, bh: 7, legY: 18, legH: 4, lw: 3, lx: [5, 8] };
  const { hy, bx, bw, by, bh, legY, legH, lw } = G;
  const skin = L.skin || '#f2d2b6', skinD = shade(skin, -0.14);
  const hair = L.hair || '#3a2a2a', hairD = shade(hair, -0.3), hairL = shade(hair, 0.25);
  const top = L.top || '#5a6aa8', topD = shade(top, -0.25), topL = shade(top, 0.2);
  const bot = L.bottom || shade(top, -0.4), botD = shade(bot, -0.25);
  const shoe = L.shoes || '#2a2230';
  const acc = L.accent || topL;
  const sitting = pose === 'sit';

  // legs
  if (!L.dress || !sitting) {
    if (!side) {
      G.lx.forEach((lx, i) => {
        const lift = (frame === 1 && i === 0) || (frame === 2 && i === 1) ? 1 : 0;
        const lh = sitting ? 1 : legH - lift;
        r(lx, legY, lw, lh, i ? botD : bot);
        r(lx, legY + lh, lw, 2, shoe);
      });
    } else {
      const f = frame === 1 ? 1 : frame === 2 ? -1 : 0;
      const lh = sitting ? 1 : legH;
      r(6 - f, legY, lw, lh, botD); r(6 - f, legY + lh, lw + 1, 2, shade(shoe, -0.2));
      r(8 + f, legY, lw, lh, bot); r(8 + f, legY + lh, lw + 1, 2, shoe);
    }
  }

  // body
  const ts = L.topStyle;
  r(bx, by, bw, bh, top);
  r(bx + bw - 1, by, 1, bh, topD);
  if (!up) r(bx + 2, by, bw - 4, 1, topL);
  if (ts === 'stripe') for (let y = by + 2; y < by + bh; y += 2) r(bx, y, bw, 1, acc);
  if (ts === 'hoodie' && !up) { r(bx + 2, by + bh - 3, bw - 4, 2, topD); if (!side) { r(bx + 3, by + 1, 1, 2, acc); r(bx + bw - 4, by + 1, 1, 2, acc); } }
  if (ts === 'apron' && !up) { r(bx + 1, by + 2, bw - 2, bh - 1, acc); r(bx + 1, by + 2, bw - 2, 1, shade(acc, -0.2)); }
  if (ts === 'coat') { r(bx - 1, by + bh, bw + 2, 3, top); r(bx + bw, by + bh, 1, 3, topD); if (!side && !up) for (let y = by + 1; y < by + bh + 2; y += 2) r(bx + bw / 2 - 1, y, 1, 1, acc); }
  if (L.dress) {
    r(bx - 1, by + bh - 1, bw + 2, sitting ? 3 : 4, top);
    r(bx + bw, by + bh - 1, 1, sitting ? 3 : 4, topD);
    r(bx - 1, by + bh + (sitting ? 1 : 2), bw + 2, 1, topD);
  }
  // arms
  if (!side) {
    const sw = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    r(bx - 1, by + 1 + Math.max(0, sw), 1, bh - 3, topD);
    r(bx - 1, by + bh - 2 + sw, 1, 1, skin);
    r(bx + bw, by + 1 + Math.max(0, -sw), 1, bh - 3, topD);
    r(bx + bw, by + bh - 2 - sw, 1, 1, skin);
  } else {
    const sw = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    r(bx + 3 + sw, by + 1, 2, bh - 3, topD);
    r(bx + 3 + sw, by + bh - 2, 2, 1, skin);
  }

  // head
  r(3, hy + 1, 10, 8, skin);
  r(4, hy, 8, 10, skin);
  r(4, hy + 9, 8, 1, skinD);
  const EYE = L.eyes === 'glow' ? (L.eyeCol || '#ff2a3a') : '#120c1a';
  if (!up && !L.faceless) {
    if (!side) {
      if (L.eyes === 'closed') { r(5, hy + 6, 2, 1, EYE); r(9, hy + 6, 2, 1, EYE); }
      else { r(5, hy + 5, 1, 2, EYE); r(10, hy + 5, 1, 2, EYE); }
      if (L.glasses) { r(4, hy + 4, 3, 1, '#2a2630'); r(9, hy + 4, 3, 1, '#2a2630'); r(7, hy + 5, 2, 1, '#2a2630'); }
      if (L.blush) { r(4, hy + 7, 1, 1, '#e89a9a'); r(11, hy + 7, 1, 1, '#e89a9a'); }
    } else {
      if (L.eyes === 'closed') r(10, hy + 6, 2, 1, EYE);
      else r(10, hy + 5, 1, 2, EYE);
      if (L.glasses) { r(9, hy + 4, 3, 1, '#2a2630'); }
      r(12, hy + 6, 1, 1, skinD);
    }
  }
  if (L.faceless && !up) { r(5, hy + 4, 6, 4, shade(skin, 0.12)); }

  // hair styles
  const hs = L.hairStyle || 'short';
  const H = (x, y, w, h, col = hair) => r(x, hy + y, w, h, col);
  if (hs === 'messy') {
    H(3, 0, 10, 3); H(2, 1, 12, 2); H(4, -1, 2, 1); H(8, -1, 2, 1); H(11, 0, 2, 1, hairD);
    H(5, 0, 3, 1, hairL);
    if (up) { H(2, 0, 12, 9); H(4, 3, 2, 3, hairD); H(9, 4, 2, 3, hairD); }
    else if (side) { H(2, 2, 5, 6); H(2, 7, 2, 2, hairD); H(8, 3, 4, 1); }
    else { H(2, 3, 2, 4); H(12, 3, 2, 3, hairD); H(4, 3, 3, 1); H(9, 3, 3, 1); H(7, 3, 1, 1, hairD); }
  } else if (hs === 'long') {
    H(3, 0, 10, 3); H(2, 1, 12, 2); H(5, 0, 3, 1, hairL);
    if (up) { H(2, 0, 12, 14); H(5, 3, 1, 9, hairD); H(10, 3, 1, 9, hairD); }
    else if (side) { H(2, 2, 6, 12); H(3, 11, 3, 2, hairD); H(8, 3, 4, 1); }
    else { H(2, 3, 2, 11); H(12, 3, 2, 11, hairD); H(4, 3, 8, 1); H(7, 3, 2, 1, hairD); }
  } else if (hs === 'short') {
    H(3, 0, 10, 3); H(2, 1, 1, 4); H(13, 1, 1, 4, hairD); H(5, 0, 3, 1, hairL);
    if (up) H(3, 0, 10, 7);
    else if (side) H(3, 2, 4, 4);
    else H(4, 3, 8, 1);
  } else if (hs === 'bun') {
    H(3, 0, 10, 3); H(2, 1, 1, 5); H(13, 1, 1, 5, hairD); H(6, -2, 4, 3); H(7, -2, 2, 1, hairL);
    if (up) H(3, 0, 10, 7); else if (side) H(3, 2, 4, 5); else H(4, 3, 8, 1);
  } else if (hs === 'bald') {
    if (up) H(3, 4, 10, 4); else if (side) H(3, 4, 3, 3); else { H(2, 3, 2, 3); H(12, 3, 2, 3); }
  } else if (hs === 'hood') {
    const hc = L.hoodCol || '#4a7ad0', hd = shade(hc, -0.25);
    H(3, -1, 10, 3, hc); H(2, 0, 12, 4, hc); H(2, 4, 2, 6, hc); H(12, 4, 2, 6, hd);
    if (up) H(2, 0, 12, 10, hc);
    else if (side) H(2, 2, 6, 8, hc);
    else H(4, 3, 8, 1, hd);
    H(6, -1, 3, 1, shade(hc, 0.25));
  } else if (hs === 'cap') {
    const cc = L.capCol || '#c84a4a';
    H(3, 0, 10, 3, cc); H(2, 1, 12, 2, cc); H(6, 0, 2, 1, shade(cc, 0.3));
    if (up) H(3, 3, 10, 3);
    else if (side) { H(10, 2, 4, 1, shade(cc, -0.2)); H(3, 3, 3, 3); }
    else { H(3, 3, 10, 1, shade(cc, -0.25)); H(2, 4, 1, 2); H(13, 4, 1, 2); }
  }
  if (L.beard && !up) {
    if (side) { r(8, hy + 7, 5, 4, L.beardCol || '#e8e8f0'); }
    else { r(4, hy + 7, 8, 4, L.beardCol || '#e8e8f0'); r(5, hy + 11, 6, 1, L.beardCol || '#e8e8f0'); }
  }
}

// ---------------------------------------------------------------- player character (layered, customizable)
// Layers, drawn back to front: hair behind the head, legs + pants, shoes, body + top, arms, head, eyes, hair.
// Every layer is drawn for all four directions and both body types.
export function drawCustomHuman(c, ox, oy, L, dir = 'down', frame = 0, pose = 'stand') {
  const flip = dir === 'left';
  const side = dir === 'left' || dir === 'right';
  const up = dir === 'up';
  const blink = pose === 'blink';
  const sitting = pose === 'sit';
  const W = 16;
  const r = (x, y, w, h, col) => { if (!col || w <= 0 || h <= 0) return; c.fillStyle = col; c.fillRect(ox + (flip ? W - x - w : x), oy + y, w, h); };
  const kid = !!L.child;
  const fem = L.body === 'female';
  const G = kid
    ? { hy: 5, bx: 5, bw: 6, by: 15, bh: 4, legY: 19, legH: 3, lw: 2, lx: [6, 8] }
    : { hy: 1, bx: 4, bw: 8, by: 11, bh: 7, legY: 18, legH: 4, lw: 3, lx: [5, 8] };
  const { hy, bx, bw, by, bh, legY, legH, lw } = G;
  const skin = L.skin, skinD = shade(skin, -0.14);
  const hair = L.hair, hairD = shade(hair, -0.3), hairL = shade(hair, 0.25);
  const top = L.top, topD = shade(top, -0.25), topL = shade(top, 0.2);
  const bot = L.bottom, botD = shade(bot, -0.25), botL = shade(bot, 0.18);
  const shoe = L.shoes, shoeD = shade(shoe, -0.3);
  const sole = /^#[c-f]/i.test(shoe) ? '#8a8a98' : '#ecebf4';
  const ts = L.topStyle, ps = L.bottomStyle, ss = L.shoeStyle, hs = L.hairStyle;
  const H = (x, y, w, h, col = hair) => r(x, hy + y, w, h, col);

  // ---- hair behind the head (long styles seen from the front / side)
  if (!up) {
    if (hs === 'long') { if (side) H(2, 2, 5, 12, hairD); else { H(2, 3, 12, 11, hairD); } }
    if (hs === 'medium' && !side) H(2, 3, 12, 7, hairD);
    if (hs === 'curly' && !side) H(1, 3, 14, 5, hairD);
    if (hs === 'ponytail' && side) { H(0, 3, 3, 7, hairD); H(1, 3, 2, 6); }
  }

  // ---- legs + pants + shoes
  const pantsLeg = (x, y, h, col, colD, outer) => {
    if (h <= 0) return;
    if (ps === 'shorts') {
      const sh = Math.min(h, kid ? 1 : 2);
      r(x, y, lw, sh, col); r(x, y + sh, lw, h - sh, outer ? skinD : skin);
    } else {
      r(x, y, lw, h, col);
      if (ps === 'jeans') r(outer ? x : x + lw - 1, y, 1, h, botL);
      if (ps === 'cargo' && h > 2) r(outer ? x : x + lw - 1, y + 1, 1, 2, colD);
      if (ps === 'trousers') r(x + Math.floor(lw / 2), y, 1, h, shade(col, 0.1));
      if (ps === 'joggers') r(x, y + h - 1, lw, 1, colD);
    }
  };
  const shoeAt = (x, y, w, dark) => {
    const sc = dark ? shoeD : shoe;
    if (ss === 'boots' || ss === 'hightops') r(x, y - 1, w, 1, sc);
    if (ss === 'sneakers') { r(x, y, w, 1, sc); r(x, y + 1, w, 1, sole); }
    else if (ss === 'hightops') { r(x, y, w, 1, sc); r(x, y + 1, w, 1, sole); r(x, y - 1, 1, 1, sole); }
    else if (ss === 'boots') { r(x, y, w, 1, sc); r(x, y + 1, w, 1, '#1a1418'); }
    else { r(x, y, w, 1, sc); r(x, y + 1, w, 1, shade(sc, -0.35)); }
  };
  if (!side) {
    G.lx.forEach((lx, i) => {
      const lift = (frame === 1 && i === 0) || (frame === 2 && i === 1) ? 1 : 0;
      const lh = sitting ? 1 : legH - lift;
      pantsLeg(lx, legY, lh, i ? botD : bot, botD, i === 0);
      shoeAt(lx, legY + lh, lw, !!i);
    });
  } else {
    const f = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    const lh = sitting ? 1 : legH;
    pantsLeg(6 - f, legY, lh, botD, shade(botD, -0.2), true);
    shoeAt(6 - f, legY + lh, lw + 1, true);
    pantsLeg(8 + f, legY, lh, bot, botD, false);
    shoeAt(8 + f, legY + lh, lw + 1, false);
  }

  // ---- body + top
  const waist = fem && !kid;
  for (let y = 0; y < bh; y++) {
    const narrow = waist && (y === 3 || y === 4);
    r(bx + (narrow ? 1 : 0), by + y, bw - (narrow ? 2 : 0), 1, top);
    r(bx + bw - 1 - (narrow ? 1 : 0), by + y, 1, 1, topD);
  }
  if (!up) r(bx + 2, by, bw - 4, 1, topL);
  const mid = bx + bw / 2;
  if (ts === 'tshirt' && !up && !side) r(mid - 1, by, 2, 1, skin);
  if (ts === 'hoodie') {
    if (up) r(bx + 1, by - 1, bw - 2, 3, topD);
    else { r(bx + 2, by + bh - 3, bw - 4, 2, topD); if (!side) { r(bx + 2, by, 1, 1, topD); r(bx + bw - 3, by, 1, 1, topD); r(bx + 3, by + 1, 1, 2, '#e6e4f5'); r(bx + bw - 4, by + 1, 1, 2, '#e6e4f5'); } }
  }
  if (ts === 'jacket') {
    if (!up && !side) { r(mid - 1, by, 2, bh, '#e6e4f5'); r(mid - 1, by, 1, bh, shade('#e6e4f5', -0.15)); r(bx + 1, by, 2, 2, topL); r(bx + bw - 3, by, 2, 2, topL); }
    if (side && !up) r(bx + bw - 2, by, 1, bh, '#e6e4f5');
    r(bx, by + bh - 1, bw, 1, topD);
  }
  if (ts === 'sweater') {
    for (let x = 0; x < bw; x += 2) r(bx + x, by + bh - 1, 1, 1, topD);
    if (!up) r(bx + 2, by, bw - 4, 1, topD);
  }
  if (ts === 'uniform') {
    if (!up && !side) { r(mid - 2, by, 1, 2, '#ecebf4'); r(mid + 1, by, 1, 2, '#ecebf4'); r(mid - 1, by, 2, 1, '#ecebf4'); r(mid - 1, by + 1, 2, kid ? 2 : 4, '#8a1a2a'); }
    if (side && !up) r(bx + bw - 3, by, 2, 1, '#ecebf4');
    r(bx, by + bh - 2, bw, 1, '#2a2230');
  }
  if (ts === 'casual') {
    if (!up && !side) { r(mid - 2, by, 1, 1, topL); r(mid + 1, by, 1, 1, topL); for (let y = by + 1; y < by + bh; y += 2) r(mid, y, 1, 1, topL); r(bx + 1, by + 2, 2, 1, topD); }
    if (side && !up) for (let y = by + 1; y < by + bh; y += 2) r(bx + bw - 2, y, 1, 1, topL);
  }

  // ---- arms (sleeves follow the top)
  const sleeve = (len) => (ts === 'tshirt' ? Math.min(2, len) : len);
  const cuff = ts === 'sweater' || ts === 'longsleeve' || ts === 'jacket' ? topD : null;
  if (!side) {
    const sw = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    const armL = bh - 3;
    [[bx - 1, Math.max(0, sw), sw], [bx + bw, Math.max(0, -sw), -sw]].forEach(([ax, oy2, hand]) => {
      const sl = sleeve(armL);
      r(ax, by + 1 + oy2, 1, sl, topD);
      r(ax, by + 1 + oy2 + sl, 1, armL - sl, skin);
      if (cuff && sl === armL) r(ax, by + oy2 + armL, 1, 1, shade(top, -0.4));
      r(ax, by + bh - 2 + hand, 1, 1, skin);
    });
  } else {
    const sw = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    const armL = bh - 3;
    const sl = sleeve(armL);
    r(bx + 3 + sw, by + 1, 2, sl, topD);
    r(bx + 3 + sw, by + 1 + sl, 2, armL - sl, skin);
    r(bx + 3 + sw, by + bh - 2, 2, 1, skin);
  }

  // ---- head
  r(3, hy + 1, 10, 8, skin);
  r(4, hy, 8, 10, skin);
  r(4, hy + 9, 8, 1, skinD);

  // ---- eyes
  const EC = L.eyeCol, es = L.eyeStyle;
  if (!up) {
    if (blink) { if (side) r(10, hy + 6, 2, 1, '#2a1e22'); else { r(4, hy + 6, 2, 1, '#2a1e22'); r(10, hy + 6, 2, 1, '#2a1e22'); } }
    else if (!side) {
      if (es === 'big') { r(4, hy + 5, 2, 2, EC); r(4, hy + 5, 1, 1, '#ffffff'); r(10, hy + 5, 2, 2, EC); r(10, hy + 5, 1, 1, '#ffffff'); }
      else if (es === 'narrow') { r(4, hy + 6, 2, 1, EC); r(10, hy + 6, 2, 1, EC); r(4, hy + 5, 2, 1, skinD); r(10, hy + 5, 2, 1, skinD); }
      else { r(5, hy + 5, 1, 2, EC); r(10, hy + 5, 1, 2, EC); if (es === 'lashes') { r(4, hy + 4, 1, 1, '#1a1418'); r(11, hy + 4, 1, 1, '#1a1418'); } }
      if (fem && !kid) { r(4, hy + 8, 1, 1, '#e8a0a0'); r(11, hy + 8, 1, 1, '#e8a0a0'); }
    } else {
      if (es === 'big') { r(10, hy + 5, 2, 2, EC); r(10, hy + 5, 1, 1, '#ffffff'); }
      else if (es === 'narrow') { r(10, hy + 6, 2, 1, EC); r(10, hy + 5, 2, 1, skinD); }
      else { r(10, hy + 5, 1, 2, EC); if (es === 'lashes') r(11, hy + 4, 1, 1, '#1a1418'); }
      r(12, hy + 6, 1, 1, skinD);
      if (fem && !kid) r(10, hy + 8, 1, 1, '#e8a0a0');
    }
  }

  // ---- hair
  const capTop = () => { H(3, 0, 10, 3); H(5, 0, 3, 1, hairL); };
  if (hs === 'short') {
    capTop(); H(2, 1, 1, 4); H(13, 1, 1, 4, hairD);
    if (up) H(3, 0, 10, 7); else if (side) H(3, 2, 4, 4); else H(4, 3, 8, 1);
  } else if (hs === 'buzz') {
    H(3, 0, 10, 2, hairD); H(4, 0, 8, 1);
    if (up) H(3, 0, 10, 6, hairD); else if (side) H(3, 1, 4, 3, hairD); else { H(2, 1, 1, 3, hairD); H(13, 1, 1, 3, hairD); }
  } else if (hs === 'messy') {
    H(3, 0, 10, 3); H(2, 1, 12, 2); H(4, -1, 2, 1); H(8, -1, 2, 1); H(11, 0, 2, 1, hairD); H(5, 0, 3, 1, hairL);
    if (up) { H(2, 0, 12, 9); H(4, 3, 2, 3, hairD); H(9, 4, 2, 3, hairD); }
    else if (side) { H(2, 2, 5, 6); H(2, 7, 2, 2, hairD); H(8, 3, 4, 1); }
    else { H(2, 3, 2, 4); H(12, 3, 2, 3, hairD); H(4, 3, 3, 1); H(9, 3, 3, 1); H(7, 3, 1, 1, hairD); }
  } else if (hs === 'spiky') {
    H(3, 0, 10, 3); H(2, 1, 12, 2);
    H(3, -1, 1, 1); H(5, -2, 2, 2); H(8, -2, 2, 2); H(11, -2, 1, 2); H(13, 0, 1, 1, hairD);
    H(8, -2, 1, 1, hairL); H(5, -2, 1, 1, hairL);
    if (up) { H(2, 0, 12, 8); H(4, 2, 1, 3, hairD); H(10, 2, 1, 3, hairD); }
    else if (side) { H(2, 2, 5, 5); H(8, 3, 1, 1); H(10, 3, 2, 1); }
    else { H(2, 3, 1, 3); H(13, 3, 1, 2, hairD); H(4, 3, 1, 1); H(6, 3, 2, 1); H(10, 3, 2, 1); }
  } else if (hs === 'curly') {
    H(2, -1, 12, 4); H(1, 0, 14, 3);
    if (up) { H(1, 0, 14, 10); H(1, 9, 14, 1, hairD); }
    else if (side) { H(1, 2, 7, 7); H(8, 3, 4, 1); H(1, 8, 6, 1, hairD); }
    else { H(1, 3, 2, 5); H(13, 3, 2, 5, hairD); H(3, 3, 10, 1); H(5, 3, 1, 1, hairD); H(9, 3, 1, 1, hairD); }
    [[3, -1], [7, -1], [11, -1], [1, 2], [14, 2], [5, 1], [10, 1]].forEach(([x, y]) => H(x, y, 1, 1, hairL));
    if (up) [[3, 4], [8, 5], [12, 3], [5, 8], [10, 8]].forEach(([x, y]) => H(x, y, 1, 1, hairL));
  } else if (hs === 'ponytail') {
    capTop(); H(2, 1, 1, 4); H(13, 1, 1, 4, hairD);
    if (up) { H(3, 0, 10, 7); H(7, 6, 2, 1, '#d84a6a'); H(7, 7, 2, 6); H(8, 8, 1, 5, hairD); }
    else if (side) { H(3, 2, 4, 4); H(2, 3, 1, 1, '#d84a6a'); }
    else { H(4, 3, 8, 1); H(13, 5, 1, 4, hairD); }
  } else if (hs === 'bob') {
    capTop(); H(2, 1, 12, 2);
    if (up) { H(2, 0, 12, 9); H(2, 8, 12, 1, hairD); }
    else if (side) { H(2, 2, 6, 7); H(8, 3, 4, 2); H(2, 8, 5, 1, hairD); }
    else { H(2, 3, 2, 6); H(12, 3, 2, 6, hairD); H(4, 3, 8, 2); H(4, 4, 1, 1, hairD); H(11, 4, 1, 1, hairD); }
  } else if (hs === 'sidepart') {
    capTop(); H(2, 1, 1, 4); H(13, 1, 1, 4, hairD); H(9, 0, 1, 2, hairD);
    if (up) { H(3, 0, 10, 7); H(9, 0, 1, 4, hairD); }
    else if (side) { H(3, 2, 4, 4); H(7, 2, 5, 2); H(11, 3, 1, 1, hairD); }
    else { H(3, 3, 6, 1); H(3, 4, 3, 1); H(10, 3, 3, 1, hairD); }
  } else if (hs === 'medium') {
    capTop(); H(2, 1, 12, 2);
    if (up) { H(2, 0, 12, 11); H(5, 4, 1, 6, hairD); H(10, 4, 1, 6, hairD); }
    else if (side) { H(2, 2, 6, 9); H(8, 3, 4, 1); H(2, 9, 4, 2, hairD); }
    else { H(2, 3, 2, 7); H(12, 3, 2, 7, hairD); H(4, 3, 3, 1); H(8, 3, 4, 1); }
  } else if (hs === 'bun') {
    capTop(); H(2, 1, 1, 5); H(13, 1, 1, 5, hairD); H(6, -2, 4, 3); H(7, -2, 2, 1, hairL);
    if (up) H(3, 0, 10, 7); else if (side) H(3, 2, 4, 5); else H(4, 3, 8, 1);
  } else { // long
    capTop(); H(2, 1, 12, 2);
    if (up) { H(2, 0, 12, 14); H(5, 3, 1, 9, hairD); H(10, 3, 1, 9, hairD); }
    else if (side) { H(2, 2, 6, 12); H(3, 11, 3, 2, hairD); H(8, 3, 4, 1); }
    else { H(2, 3, 2, 11); H(12, 3, 2, 11, hairD); H(4, 3, 8, 1); H(7, 3, 2, 1, hairD); }
  }
}

// cached, outlined sprite (18x26) for a look/direction/frame/pose
export function humanSprite(key, look, dir, frame = 0, pose = 'stand') {
  return cached(`h|${key}|${dir}|${frame}|${pose}`, () => {
    const c = mk(18, 26);
    drawHuman(c.getContext('2d'), 1, 1, look, dir, frame, pose);
    return outlined(c);
  });
}

// 32x32 portrait: head and shoulders at 2x
export function portrait(key, look) {
  return cached(`p|${key}`, () => {
    const s = humanSprite(key, look, 'down', 0);
    const c = mk(32, 32);
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    const yOff = look.child ? 4 : 0;
    x.drawImage(s, 1, yOff, 16, 16, 0, 2, 32, 32);
    return c;
  });
}

// The Null: a tall shadow made of unstable horizontal slices, with red eyes
export function drawNull(c, x, y, t, alpha = 1, big = 1) {
  const H = Math.round(30 * big);
  const seed = Math.floor(t * 14);
  c.save();
  c.globalAlpha = alpha;
  for (let row = 0; row < H; row++) {
    const rr = row / big;
    let w;
    if (rr < 9) w = [4, 7, 8, 9, 9, 9, 8, 7, 5][Math.floor(rr)];
    else if (rr < 12) w = 9 + (rr - 9) * 1.5;
    else w = Math.max(3, 13 - (rr - 12) * 0.45);
    w *= big;
    let jx = 0;
    if (hash(row, seed, 3) < 0.18) jx = Math.round((hash(row, seed, 4) - 0.5) * 6);
    const yy = Math.round(y - H + row);
    const xx = Math.round(x - w / 2 + jx);
    c.fillStyle = '#2a1238';
    c.fillRect(xx - 1, yy, Math.round(w) + 2, 1);
    c.fillStyle = '#050307';
    c.fillRect(xx, yy, Math.round(w), 1);
    // wispy bottom
    if (rr > 24 && hash(row, seed, 9) < 0.5) { c.fillStyle = '#050307'; c.fillRect(xx + Math.round(hash(row, seed, 5) * w), yy + 1, 1, 2); }
  }
  // eyes
  const ey = Math.round(y - H + 4 * big);
  const blink = hash(seed, 7, 1) < 0.04;
  if (!blink) {
    c.fillStyle = 'rgba(255,40,60,0.35)';
    c.fillRect(Math.round(x - 4 * big), ey - 1, Math.round(9 * big), 3);
    c.fillStyle = '#ff2a3a';
    c.fillRect(Math.round(x - 3 * big), ey, Math.round(2 * big), 1);
    c.fillRect(Math.round(x + 1 * big), ey, Math.round(2 * big), 1);
  }
  // static pixels around it
  for (let i = 0; i < 6; i++) {
    if (hash(i, seed, 11) < 0.5) continue;
    c.fillStyle = hash(i, seed, 12) < 0.5 ? '#ff2a3a' : '#e6e4f5';
    c.fillRect(Math.round(x + (hash(i, seed, 13) - 0.5) * 22 * big), Math.round(y - hash(i, seed, 14) * H), 1, 1);
  }
  c.restore();
}

export function nullPortrait(t) {
  const c = mk(32, 32);
  const x = c.getContext('2d');
  x.fillStyle = '#0b0610'; x.fillRect(0, 0, 32, 32);
  drawNull(x, 16, 44, t, 1, 1.4);
  return c;
}

// ---------------------------------------------------------------- trees & nature
export function pine(kind = 'snow', v = 0) {
  return cached(`pine|${kind}|${v}`, () => {
    const c = mk(26, 36);
    const x = c.getContext('2d');
    const P = {
      snow: { leaf: '#2f5a6e', leafD: '#22465a', leafL: '#3f7088', trunk: '#5a3a2e', snow: '#e6eefa', snowD: '#b8c8e8' },
      dead: { leaf: '#2a2846', leafD: '#1e1c36', leafL: '#3a3760', trunk: '#3a2a32', snow: null, snowD: null },
      grey: { leaf: '#3a3e4c', leafD: '#2c2f3a', leafL: '#4a4f60', trunk: '#3a3036', snow: '#9aa0b4', snowD: '#7a8098' },
    }[kind];
    x.fillStyle = P.trunk; x.fillRect(11, 28, 4, 6);
    x.fillStyle = shade(P.trunk, -0.3); x.fillRect(13, 28, 2, 6);
    const tiers = [[13, 2, 4, 6], [13, 7, 8, 7], [13, 13, 11, 8], [13, 20, 12, 9]];
    for (const [cx, ty, hw, h] of tiers) {
      for (let row = 0; row < h; row++) {
        const w = Math.round(hw * (0.35 + (row / h) * 0.65));
        x.fillStyle = P.leaf; x.fillRect(cx - w, ty + row, w * 2, 1);
        x.fillStyle = P.leafD; x.fillRect(cx + Math.floor(w * 0.4), ty + row, Math.ceil(w * 0.6), 1);
        if (row === h - 1) { x.fillStyle = P.leafD; x.fillRect(cx - w, ty + row, w * 2, 1); }
      }
      if (P.snow) {
        const w = Math.round(hw * 0.55);
        x.fillStyle = P.snow; x.fillRect(cx - w, ty, w * 2 - 1, 2); x.fillRect(cx - w - 1 + 1, ty + 2, 3, 1);
        x.fillStyle = P.snowD; x.fillRect(cx + 1, ty + 1, w - 1, 1);
      } else {
        x.fillStyle = P.leafL; x.fillRect(cx - 2, ty + 1, 2, 1);
      }
    }
    if (kind === 'dead' && v) { x.fillStyle = '#ff2a3a'; x.fillRect(8 + v % 6, 16, 1, 1); }
    return outlined(c);
  });
}

export function tallGrass(c, x, y, t, tint = 0) {
  const cols = tint ? ['#4a3e5e', '#5d4c74'] : ['#3d5048', '#506a5e'];
  for (let i = 0; i < 6; i++) {
    const bx = x + 1 + i * 2.5;
    const sway = Math.round(Math.sin(t * 2 + x * 0.1 + i) * 0.8);
    c.fillStyle = cols[i % 2];
    c.fillRect(Math.round(bx), y + 6, 2, 10);
    c.fillRect(Math.round(bx) + sway, y + 3, 1, 4);
    c.fillStyle = OUT;
    c.fillRect(Math.round(bx) + sway, y + 2, 1, 1);
  }
}

// ---------------------------------------------------------------- houses
// cabin: w x h tiles (5x4 by default). style: { wall, roof, door, sign, state: 'ok'|'boarded'|'dark'|'broken' }
export function cabin(style) {
  const key = 'cabin|' + JSON.stringify(style);
  return cached(key, () => {
    const W = (style.w || 5) * T, Hh = (style.h || 4) * T;
    const c = mk(W + 2, Hh + 12);
    const x = c.getContext('2d');
    const r = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a + 1, b + 11, w, h); };
    const wall = style.wall || '#d8913f', wallD = shade(wall, -0.22), wallL = shade(wall, 0.18);
    const roof = style.roof || '#7a4a36';
    const RB = Hh - 34; // roof bottom
    // walls: horizontal logs
    r(1, RB, W - 2, Hh - RB, wall);
    for (let yy = RB + 3; yy < Hh; yy += 5) { r(1, yy, W - 2, 1, wallD); r(1, yy + 1, W - 2, 1, wallL); }
    r(1, RB, 3, Hh - RB, shade(wall, -0.35)); r(W - 4, RB, 3, Hh - RB, shade(wall, -0.35));
    // roof (snowy gable seen from the front)
    const snow = style.snow !== false;
    for (let i = 0; i < 18; i++) {
      const w = W + 6 - i * 2;
      r(-3 + i, RB - i - 1, w, 1, i < 3 ? roof : snow ? (i % 5 === 0 ? '#c8d6f0' : '#e6eefa') : shade(roof, i % 2 ? 0.08 : 0));
    }
    r(-3, RB - 1, W + 6, 2, shade(roof, -0.2));
    r(-3, RB + 1, W + 6, 1, OUT);
    // ridge beam
    r(W / 2 - 3, RB - 20, 6, 3, roof);
    // door
    const dx = Math.floor(W / 2) - 6;
    const dh = 20;
    const doorCol = style.door || '#b0584a';
    r(dx - 1, Hh - dh - 1, 14, dh + 1, OUT);
    r(dx, Hh - dh, 12, dh, doorCol);
    r(dx + 1, Hh - dh + 1, 4, dh - 1, shade(doorCol, 0.12));
    if (style.state !== 'boarded') {
      r(dx + 4, Hh - dh + 4, 4, 6, '#f0d070'); r(dx + 5, Hh - dh + 5, 2, 4, '#fff0b0');
    }
    r(dx + 9, Hh - 10, 2, 2, '#f0d070');
    // windows
    const lit = style.state === 'ok' || !style.state;
    for (const wx of [8, W - 22]) {
      r(wx - 1, RB + 6, 16, 12, OUT);
      r(wx, RB + 7, 14, 10, lit ? '#f4c860' : '#1c1a2e');
      if (lit) { r(wx + 1, RB + 8, 5, 3, '#fff0b0'); r(wx + 4, RB + 11, 6, 6, '#e8a840'); }
      r(wx + 6, RB + 7, 2, 10, OUT); r(wx, RB + 11, 14, 1, OUT);
      r(wx - 2, RB + 17, 18, 2, shade(wall, -0.4));
      if (style.state === 'boarded') {
        r(wx - 2, RB + 9, 18, 2, '#8a6a4a'); r(wx - 2, RB + 13, 18, 2, '#7a5a3a');
        r(wx - 2, RB + 9, 18, 1, '#a88a6a');
      }
    }
    // sign board
    if (style.sign) {
      const tw = textWidth(style.sign) + 6;
      const sx = Math.floor(W / 2 - tw / 2);
      r(sx - 1, RB - 12, tw + 2, 10, OUT);
      r(sx, RB - 11, tw, 8, '#c88a48');
      r(sx, RB - 11, tw, 1, '#e0a868');
      const tx = c.getContext('2d');
      pixText(tx, style.sign, sx + 4, RB + 11 - 9, '#5a2e1e');
    }
    if (style.state === 'broken') {
      // columns of the house are simply missing
      x.clearRect(1 + W * 0.62, 0, 10, Hh + 12);
      x.clearRect(1 + W * 0.2, 0, 4, RB + 11);
    }
    return outlined(c);
  });
}

// ---------------------------------------------------------------- props (each returns an outlined canvas)
function prop(key, w, h, draw) {
  return cached('prop|' + key, () => {
    const c = mk(w + 2, h + 2);
    const x = c.getContext('2d');
    const r = (a, b, ww, hh, col) => { x.fillStyle = col; x.fillRect(a + 1, b + 1, ww, hh); };
    draw(r, x);
    return outlined(c);
  });
}

export const PROPS = {
  lamp: (on) => prop('lamp' + on, 8, 30, (r) => {
    r(3, 6, 2, 24, '#2a2838'); r(1, 28, 6, 2, '#2a2838');
    r(0, 0, 8, 7, '#3a3850'); r(1, 1, 6, 5, on ? '#ffe08a' : '#4a4860'); if (on) r(2, 2, 2, 2, '#fff6d0');
  }),
  bench: () => prop('bench', 26, 12, (r) => {
    r(0, 0, 26, 3, '#7a4a36'); r(0, 4, 26, 3, '#8a5a40'); r(0, 4, 26, 1, '#a8704e');
    r(2, 7, 2, 5, '#3a2a2a'); r(22, 7, 2, 5, '#3a2a2a');
  }),
  well: () => prop('well', 30, 26, (r) => {
    r(2, 0, 2, 14, '#5a3a2e'); r(26, 0, 2, 14, '#5a3a2e'); r(0, 0, 30, 3, '#7a4a36'); r(0, -0, 30, 1, '#e6eefa');
    r(0, 12, 30, 14, '#7c86a8'); r(0, 12, 30, 2, '#9aa4c4');
    for (let i = 0; i < 30; i += 6) r(i, 16, 1, 10, '#5c6688');
    r(2, 14, 26, 3, '#1a2040');
  }),
  board: () => prop('board', 24, 22, (r) => {
    r(2, 10, 2, 12, '#5a3a2e'); r(20, 10, 2, 12, '#5a3a2e');
    r(0, 0, 24, 14, '#8a5a40'); r(1, 1, 22, 12, '#a8704e');
    r(3, 3, 7, 8, '#e8e4d8'); r(12, 2, 9, 6, '#f0e8c0'); r(13, 9, 6, 3, '#d8d0f0');
  }),
  mailbox: () => prop('mailbox', 10, 18, (r) => {
    r(4, 7, 2, 11, '#5a3a2e'); r(0, 0, 10, 8, '#c84a4a'); r(0, 0, 10, 2, '#e86a6a'); r(8, 1, 2, 4, '#f0d070');
  }),
  stone: () => prop('stone', 16, 18, (r) => {
    r(1, 2, 14, 16, '#7a7e94'); r(3, 0, 10, 3, '#7a7e94'); r(1, 2, 3, 16, '#9a9eb4'); r(4, 5, 8, 1, '#5a5e74'); r(4, 8, 8, 1, '#5a5e74'); r(4, 11, 6, 1, '#5a5e74');
    r(0, 0, 16, 2, '#e6eefa');
  }),
  statue: () => prop('statue', 14, 28, (r) => {
    r(1, 22, 12, 6, '#6a6e84'); r(1, 22, 12, 1, '#8a8ea4');
    r(4, 10, 6, 12, '#9a9eb4'); r(3, 2, 8, 8, '#9a9eb4'); r(4, 1, 6, 1, '#9a9eb4'); r(9, 3, 2, 18, '#7a7e94');
    r(3, 12, 1, 6, '#9a9eb4'); r(10, 12, 1, 6, '#7a7e94'); r(3, 0, 8, 2, '#e6eefa');
  }),
  snowman: (dir) => prop('snowman' + dir, 14, 22, (r) => {
    r(1, 10, 12, 12, '#e6eefa'); r(0, 13, 14, 7, '#e6eefa'); r(9, 10, 4, 12, '#c8d6f0');
    r(3, 1, 8, 9, '#f2f6ff'); r(2, 3, 10, 5, '#f2f6ff'); r(8, 1, 3, 8, '#d8e2f6');
    const fx = dir === 'left' ? -2 : dir === 'right' ? 2 : 0;
    if (dir !== 'up') { r(4 + fx, 4, 1, 1, '#1a1622'); r(8 + fx, 4, 1, 1, '#1a1622'); r(6 + fx, 6, 2, 1, '#e88a3a'); }
    r(3, 9, 8, 2, '#c84a4a'); r(9, 9, 2, 5, '#c84a4a');
  }),
  gate: (open) => prop('gate' + open, 34, 26, (r) => {
    r(0, 0, 3, 26, '#3a3850'); r(31, 0, 3, 26, '#3a3850'); r(0, 0, 3, 2, '#e6eefa'); r(31, 0, 3, 2, '#e6eefa');
    if (!open) {
      r(3, 4, 28, 2, '#4a4860'); r(3, 18, 28, 2, '#4a4860');
      for (let i = 5; i < 31; i += 4) r(i, 2, 2, 22, '#4a4860');
      r(15, 9, 4, 6, '#c8a040');
    } else {
      for (let i = 0; i < 3; i++) { r(3 + i * 2, 4, 2, 20, '#4a4860'); r(29 - i * 2, 4, 2, 20, '#4a4860'); }
    }
  }),
  panel: (ok) => prop('panel' + ok, 10, 16, (r) => {
    r(4, 8, 2, 8, '#3a3850'); r(0, 0, 10, 9, '#2a2838'); r(1, 1, 8, 6, ok ? '#3fbf7f' : '#e2324a'); r(2, 2, 3, 1, '#fff');
  }),
  terminal: (sym, on) => prop(`term${sym}${on}`, 16, 24, (r) => {
    r(5, 14, 6, 10, '#2a2838'); r(2, 22, 12, 2, '#2a2838');
    r(0, 0, 16, 15, '#3a3850'); r(1, 1, 14, 11, on ? '#103a2a' : '#0b0a14'); r(0, 12, 16, 3, '#2a2838');
    const g = on ? '#7dffb5' : '#4a5a6a';
    if (sym === 'sun') { r(6, 4, 4, 4, g); r(7, 2, 2, 1, g); r(7, 9, 2, 1, g); r(4, 5, 1, 2, g); r(11, 5, 1, 2, g); }
    else if (sym === 'moon') { r(6, 3, 4, 6, g); r(8, 3, 3, 5, on ? '#103a2a' : '#0b0a14'); r(5, 4, 1, 4, g); }
    else if (sym === 'star') { r(7, 2, 2, 8, g); r(4, 5, 8, 2, g); r(5, 4, 1, 1, g); r(10, 4, 1, 1, g); r(5, 8, 1, 1, g); r(10, 8, 1, 1, g); }
    else { r(3, 3, 7, 1, g); r(3, 5, 9, 1, g); r(3, 7, 5, 1, g); r(3, 9, 2, 1, g); }
  }),
  hatch: (open) => prop('hatch' + open, 24, 16, (r) => {
    r(0, 0, 24, 16, '#3a3850'); r(1, 1, 22, 14, open ? '#050307' : '#5a5870');
    if (!open) { r(2, 3, 20, 1, '#4a4860'); r(2, 7, 20, 1, '#4a4860'); r(2, 11, 20, 1, '#4a4860'); r(10, 6, 4, 4, '#c8a040'); }
    else { r(3, 2, 2, 12, '#6a6880'); r(19, 2, 2, 12, '#6a6880'); for (let y = 3; y < 14; y += 3) r(3, y, 18, 1, '#6a6880'); }
  }),
  box: () => prop('box', 20, 14, (r) => {
    r(0, 2, 20, 12, '#8a6a4a'); r(0, 2, 20, 2, '#a8886a'); r(1, 5, 18, 8, '#6a4a32'); r(3, 6, 14, 6, '#4a6ab0'); r(3, 6, 14, 1, '#6a8ad0');
  }),
  musicbox: () => prop('musicbox', 10, 8, (r) => {
    r(0, 2, 10, 6, '#a86a8a'); r(0, 2, 10, 1, '#d08aaa'); r(1, 0, 8, 2, '#c87a9a'); r(4, 4, 2, 2, '#f0d070');
  }),
  rock: () => prop('rock', 18, 14, (r) => {
    r(1, 3, 16, 11, '#4a4860'); r(3, 1, 12, 3, '#4a4860'); r(2, 3, 5, 6, '#5e5c78'); r(10, 9, 6, 4, '#3a3850');
  }),
  shrine: () => prop('shrine', 20, 26, (r) => {
    r(2, 8, 16, 18, '#3a3850'); r(0, 4, 20, 5, '#5a3a5a'); r(4, 0, 12, 5, '#5a3a5a'); r(6, 12, 8, 10, '#0b0610'); r(8, 15, 4, 4, '#8a4ae0');
  }),
  bigtree: () => prop('bigtree', 40, 52, (r) => {
    r(15, 30, 10, 22, '#3a2a32'); r(13, 46, 14, 6, '#3a2a32'); r(20, 30, 5, 22, '#2a1e26');
    r(17, 36, 6, 8, '#5a4a52'); r(18, 37, 1, 6, '#1a1218'); r(20, 37, 1, 6, '#1a1218'); r(18, 40, 3, 1, '#1a1218');
    for (let i = 0; i < 6; i++) r(4 + i * 3, 6 + (i % 3) * 5, 14, 12, i % 2 ? '#2a2846' : '#1e1c36');
    r(6, 0, 28, 10, '#2a2846'); r(2, 10, 36, 16, '#2a2846'); r(8, 24, 24, 6, '#1e1c36'); r(10, 4, 8, 4, '#3a3760');
  }),
  printout: () => prop('printout', 8, 6, (r) => { r(0, 0, 8, 6, '#d8d4c8'); r(1, 1, 5, 1, '#7a7a8a'); r(1, 3, 6, 1, '#7a7a8a'); r(5, 4, 3, 2, '#a8a4a0'); }),
  fragment: () => prop('fragment', 8, 10, (r) => {
    r(3, 0, 2, 10, '#c8b8ff'); r(1, 3, 6, 4, '#8f74e0'); r(2, 2, 4, 6, '#a890f0'); r(3, 1, 1, 3, '#ffffff');
  }),
  // ---- room furniture
  bed: (messy) => prop('bed' + messy, 16, 30, (r) => {
    r(0, 0, 16, 6, '#5a3a2e'); r(1, 1, 14, 4, '#7a4a36');
    r(0, 6, 16, 22, '#5a3a2e'); r(1, 6, 14, 5, '#e8e4f0'); r(2, 7, 8, 3, '#ffffff');
    r(1, 11, 14, 16, '#4a5ab0'); r(1, 11, 14, 2, '#6a7ad0'); if (messy) { r(9, 13, 6, 3, '#3a4a90'); r(2, 20, 5, 2, '#3a4a90'); }
    r(0, 27, 2, 3, '#3a2a2a'); r(14, 27, 2, 3, '#3a2a2a');
  }),
  desk: (on, msg) => prop('desk' + on + msg, 30, 26, (r) => {
    r(0, 12, 30, 4, '#7a4a36'); r(0, 12, 30, 1, '#a8704e'); r(2, 16, 3, 10, '#5a3a2e'); r(25, 16, 3, 10, '#5a3a2e');
    r(7, 0, 16, 12, '#3a3850'); r(8, 1, 14, 9, on ? (msg ? '#103a2a' : '#1a2a5a') : '#0b0a14'); r(13, 10, 4, 2, '#2a2838');
    if (on) { r(9, 2, 8, 1, msg ? '#7dffb5' : '#8ab0ff'); r(9, 4, 10, 1, msg ? '#7dffb5' : '#6a90e0'); r(9, 6, 5, 1, msg ? '#7dffb5' : '#6a90e0'); }
    r(18, 11, 9, 1, '#2a2838');
  }),
  shelf: () => prop('shelf', 24, 30, (r) => {
    r(0, 0, 24, 30, '#5a3a2e'); r(1, 1, 22, 28, '#3a2420');
    const cols = ['#c84a4a', '#4a7ac8', '#4ab87a', '#e8b84a', '#8a6ad0'];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 6; i++) r(2 + i * 3 + (row % 2), 2 + row * 9, 2, 7, cols[(i + row) % 5]);
      r(1, 9 + row * 9, 22, 1, '#7a4a36');
    }
  }),
  table: () => prop('table', 28, 16, (r) => {
    r(0, 0, 28, 8, '#8a5a40'); r(0, 0, 28, 2, '#a8704e'); r(2, 8, 3, 8, '#5a3a2e'); r(23, 8, 3, 8, '#5a3a2e');
    r(18, 2, 6, 4, '#e8e4d8'); r(19, 3, 4, 1, '#7a7a8a');
  }),
  plant: () => prop('plant', 12, 18, (r) => {
    r(2, 10, 8, 8, '#a8583a'); r(2, 10, 8, 2, '#c8784a'); r(1, 2, 10, 9, '#3a7a5a'); r(3, 0, 4, 5, '#4a9a6a'); r(7, 4, 4, 4, '#4a9a6a');
  }),
  mirror: (bad) => prop('mirror' + bad, 12, 16, (r) => {
    r(0, 0, 12, 16, '#c8a040'); r(1, 1, 10, 14, bad ? '#2a1030' : '#9ab4d8'); r(2, 2, 3, 5, bad ? '#ff2a3a' : '#d8e8ff');
  }),
  window: (t) => prop('window' + t, 18, 14, (r) => {
    r(0, 0, 18, 14, '#5a3a2e'); r(1, 1, 16, 12, t === 'static' ? '#5a5a6a' : '#1a2a5a');
    if (t !== 'static') { r(3, 3, 1, 1, '#fff'); r(12, 6, 1, 1, '#fff'); r(7, 9, 1, 1, '#fff'); }
    r(8, 1, 2, 12, '#5a3a2e'); r(1, 6, 16, 2, '#5a3a2e');
  }),
  door: (open) => prop('door' + open, 16, 22, (r) => {
    r(0, 0, 16, 22, '#3a2420'); r(1, 1, 14, 21, open ? '#0b0a14' : '#8a5a40'); if (!open) { r(2, 2, 5, 19, '#a8704e'); r(11, 11, 2, 2, '#f0d070'); r(5, 6, 6, 4, '#e2324a'); }
  }),
  rug: () => prop('rug', 44, 26, (r) => {
    r(0, 0, 44, 26, '#6a3a5a'); r(2, 2, 40, 22, '#8a4a6a'); r(6, 6, 32, 14, '#6a3a5a'); r(10, 10, 24, 6, '#a86a8a');
  }),
  // ---- facility
  server: (v, flick) => prop('server' + v + flick, 16, 30, (r) => {
    r(0, 0, 16, 30, '#1a1e2c'); r(1, 1, 14, 28, '#252a3c');
    for (let y = 3; y < 28; y += 4) { r(2, y, 12, 2, '#1a1e2c'); r(3, y, 1, 1, '#3fbf7f'); r(5, y, 1, 1, (v + y) % 3 ? '#3fbf7f' : '#e8b84a'); }
    if (flick) r(1, 12, 14, 6, '#3a1a2a');
  }),
  officeDesk: (on) => prop('odesk' + on, 32, 22, (r) => {
    r(0, 10, 32, 4, '#3a3e52'); r(0, 10, 32, 1, '#5a5e72'); r(2, 14, 2, 8, '#2a2e3c'); r(28, 14, 2, 8, '#2a2e3c');
    r(9, 0, 14, 10, '#2a2e3c'); r(10, 1, 12, 7, on ? '#103a2a' : '#0b0a14'); if (on) { r(11, 2, 7, 1, '#7dffb5'); r(11, 4, 9, 1, '#7dffb5'); }
  }),
  locker: (n, open) => prop('locker' + n + open, 14, 30, (r) => {
    r(0, 0, 14, 30, '#3a4a6a'); r(1, 1, 12, 28, open ? '#0b0a14' : '#4a5a7a'); if (!open) { for (let y = 3; y < 10; y += 2) r(3, y, 8, 1, '#3a4a6a'); r(10, 14, 2, 4, '#9aa4c4'); }
    pixTextR(r, String(n), 5, 21, '#c8d0f0');
  }),
  trash: () => prop('trash', 10, 12, (r) => { r(0, 2, 10, 10, '#4a4e62'); r(0, 0, 10, 3, '#5a5e72'); r(2, 4, 1, 7, '#3a3e52'); r(6, 4, 1, 7, '#3a3e52'); r(2, -0, 6, 2, '#e8e4d8'); }),
  ladder: () => prop('ladder', 14, 32, (r) => { r(1, 0, 2, 32, '#6a6880'); r(11, 0, 2, 32, '#6a6880'); for (let y = 2; y < 32; y += 5) r(1, y, 12, 2, '#8a88a0'); }),
  coreDoor: (open) => prop('core' + open, 16, 34, (r) => {
    r(0, 0, 16, 34, '#2a2e3c'); r(2, 2, 12, 30, open ? '#050307' : '#3a1a24');
    if (!open) { r(7, 2, 2, 30, '#e2324a'); r(2, 15, 12, 2, '#e2324a'); r(5, 12, 6, 8, '#1a0a10'); r(7, 14, 2, 4, '#ff6a7a'); }
  }),
  bigTerminal: (t) => prop('bigterm' + t, 40, 40, (r) => {
    r(4, 24, 32, 16, '#1a0a10'); r(0, 34, 40, 6, '#2a0e16');
    r(0, 0, 40, 26, '#2a0e16'); r(2, 2, 36, 20, t === 'white' ? '#e6e4f5' : '#0a0206');
    r(16, 26, 8, 8, '#1a0a10');
    if (t !== 'white') { pixTextR(r, '404', 14, 9, '#e2324a'); }
  }),
  cardboard: () => prop('cardboard', 18, 12, (r) => {
    r(0, 2, 18, 10, '#8a6a4a'); r(0, 2, 18, 2, '#a8886a'); r(2, 4, 14, 6, '#5a7aa8'); r(3, 5, 6, 3, '#e8e4f0');
  }),
};

function pixTextR(r, s, x, y, col) {
  [...s].forEach((ch, i) => {
    const g = FONT[ch] || FONT['?'];
    for (let p = 0; p < 15; p++) if (g[p] === '1') r(x + i * 4 + (p % 3), y + Math.floor(p / 3), 1, 1, col);
  });
}

// ---------------------------------------------------------------- item icons (16x16, for the inventory)
export function icon(kind) {
  return cached('icon|' + kind, () => {
    const c = mk(18, 18);
    const x = c.getContext('2d');
    const r = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a + 1, b + 1, w, h); };
    switch (kind) {
      case 'fragment': r(7, 0, 2, 16, '#c8b8ff'); r(4, 4, 8, 8, '#8f74e0'); r(5, 2, 6, 12, '#a890f0'); r(6, 3, 2, 4, '#fff'); break;
      case 'fragment2': r(7, 0, 2, 16, '#ffb8c8'); r(4, 4, 8, 8, '#c84a6a'); r(5, 2, 6, 12, '#e06a8a'); r(6, 3, 2, 4, '#fff'); break;
      case 'note': r(2, 1, 12, 14, '#e8e4d8'); for (let y = 4; y < 13; y += 3) r(4, y, 8, 1, '#7a7a8a'); r(10, 1, 4, 4, '#c8c4b8'); break;
      case 'drawing': r(1, 2, 14, 12, '#f0ecd8'); r(3, 8, 5, 5, '#c84a4a'); r(3, 6, 5, 2, '#4a6ab0'); r(10, 6, 2, 2, '#e8b84a'); r(10, 8, 2, 5, '#4a9a6a'); break;
      case 'photo': r(1, 2, 14, 12, '#e8e4f0'); r(2, 3, 12, 8, '#3a3a6a'); r(4, 5, 3, 5, '#c8b8a8'); r(9, 5, 3, 5, '#f0f0ff'); r(9, 3, 3, 2, '#2a2a2a'); r(2, 7, 12, 1, '#ff2a3a'); break;
      case 'musicbox': r(2, 6, 12, 9, '#a86a8a'); r(2, 6, 12, 2, '#d08aaa'); r(3, 3, 10, 3, '#c87a9a'); r(7, 9, 2, 3, '#f0d070'); r(13, 9, 3, 1, '#c8a040'); break;
      case 'key': r(2, 5, 6, 6, '#e8b84a'); r(4, 7, 2, 2, '#0b0a14'); r(8, 7, 7, 2, '#e8b84a'); r(12, 9, 2, 3, '#e8b84a'); r(2, 5, 6, 1, '#fff0a0'); break;
      case 'file': r(2, 1, 12, 14, '#3fbf7f'); r(3, 2, 10, 12, '#103a2a'); r(4, 4, 8, 1, '#7dffb5'); r(4, 7, 6, 1, '#7dffb5'); r(4, 10, 7, 1, '#7dffb5'); break;
      case 'chip': r(3, 4, 10, 8, '#2a2e3c'); r(4, 5, 8, 6, '#3fbf7f'); for (let i = 4; i < 12; i += 2) { r(i, 2, 1, 2, '#c8c8d8'); r(i, 12, 1, 2, '#c8c8d8'); } break;
      case 'printout': r(1, 2, 14, 12, '#d8d4c8'); r(3, 4, 9, 1, '#7a7a8a'); r(3, 7, 10, 1, '#7a7a8a'); r(3, 10, 6, 1, '#e2324a'); r(11, 10, 4, 4, '#a8a4a0'); break;
      case 'lore': r(2, 1, 12, 14, '#2a2e52'); r(3, 2, 10, 12, '#141833'); r(5, 4, 6, 1, '#8f74e0'); r(5, 7, 6, 1, '#8f74e0'); r(5, 10, 4, 1, '#8f74e0'); break;
      default: r(4, 4, 8, 8, '#8a8fb8');
    }
    return outlined(c);
  });
}
