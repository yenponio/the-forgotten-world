// Character appearance: options + pixel drawing shared by the game and the creator screen.

const opt = (id, name, extra = {}) => ({ id, name, ...extra });

export const OPTIONS = {
  body: [opt('female', 'Female'), opt('male', 'Male')],
  hairStyle: [
    'Short', 'Long', 'Ponytail', 'Spiky', 'Bob', 'Buzz Cut', 'Pigtails', 'Top Bun', 'Mohawk', 'Curly',
    'Braid', 'Side Part', 'Afro', 'Wavy', 'Twin Buns', 'Bowl Cut', 'Messy', 'Slicked Back', 'Hime Cut', 'Mullet',
  ].map((name) => opt(name.toLowerCase().replace(/[^a-z]/g, ''), name)),
  hairColor: [
    ['Brown', '#6a3a1c'], ['Black', '#2a2230'], ['Blonde', '#e8c050'], ['Red', '#c0442f'], ['Pink', '#e889b5'],
    ['Auburn', '#8a3a1a'], ['Platinum', '#f0e8c8'], ['Silver', '#b8bcc8'], ['White', '#f4f4f4'], ['Ginger', '#e0702a'],
    ['Chestnut', '#7a4a2a'], ['Dark Brown', '#4a2a14'], ['Honey', '#d8a04a'], ['Blue', '#3a6ad8'], ['Teal', '#2aa8a0'],
    ['Green', '#4aa84a'], ['Purple', '#8a4ab8'], ['Lavender', '#b89ae0'], ['Mint', '#9ae0c0'], ['Crimson', '#a8203a'],
  ].map(([name, c]) => opt(name.toLowerCase(), name, { c })),
  skin: [
    '#f8d4b4', '#f3c49b', '#d9a06e', '#a86e44', '#6e4428', '#fde2cc', '#f8d8c8', '#f0bc90', '#e8b080', '#e8c8a0',
    '#e0a474', '#cf9462', '#c48858', '#b87c4e', '#9a643e', '#8c5a38', '#7e5032', '#623c24', '#56341f', '#4a2c1a',
  ].map((c, i) => opt('skin' + i, `Tone ${i + 1}`, { c })),
  shirt: [
    opt('green', 'Green Tee', { c: '#4f9a54' }),
    opt('red', 'Red Flannel', { c: '#c8463c', pattern: 'flannel' }),
    opt('blue', 'Blue Hoodie', { c: '#3f7cc4', pattern: 'hoodie' }),
    opt('yellow', 'Sunny Top', { c: '#e8b830' }),
    opt('purple', 'Purple Sweater', { c: '#8a5ab8', pattern: 'sweater', a: '#c8a0f0' }),
    opt('white', 'White Tee', { c: '#eeeeee' }),
    opt('black', 'Black Tee', { c: '#2e2a34' }),
    opt('navystripe', 'Sailor Stripes', { c: '#2a3a6a', pattern: 'stripe', a: '#f0f0f0' }),
    opt('pinkblouse', 'Pink Blouse', { c: '#f0a0c0', pattern: 'polo', a: '#ffffff' }),
    opt('tank', 'Orange Tank', { c: '#f08a3a', pattern: 'tank' }),
    opt('polo', 'Teal Polo', { c: '#2aa8a0', pattern: 'polo', a: '#e8fffa' }),
    opt('grayhood', 'Gray Hoodie', { c: '#8a8a94', pattern: 'hoodie' }),
    opt('vest', 'Brown Vest', { c: '#f0ece0', pattern: 'vest', a: '#7a5230' }),
    opt('mint', 'Mint Sweater', { c: '#8ad8b8', pattern: 'sweater', a: '#d8fff0' }),
    opt('reddress', 'Red Dress', { c: '#d8404a', pattern: 'dress' }),
    opt('bluedress', 'Blue Dress', { c: '#4a7ad8', pattern: 'dress' }),
    opt('sundress', 'Yellow Sundress', { c: '#f8d860', pattern: 'dress' }),
    opt('lavstripe', 'Lavender Stripes', { c: '#b89ae0', pattern: 'stripe', a: '#ffffff' }),
    opt('greenflannel', 'Green Flannel', { c: '#3a7a3a', pattern: 'flannel' }),
    opt('polka', 'Polka Dots', { c: '#e04a6a', pattern: 'polka', a: '#ffffff' }),
  ],
  pants: [
    opt('denim', 'Denim', { c: '#3c4f86' }),
    opt('brown', 'Brown Slacks', { c: '#7a5230' }),
    opt('black', 'Black Jeans', { c: '#2e2a34' }),
    opt('khaki', 'Khaki Shorts', { c: '#c8a870', kind: 'shorts' }),
    opt('overalls', 'Overalls', { c: '#4a6ab0', kind: 'overalls' }),
    opt('gray', 'Gray Slacks', { c: '#6a6a74' }),
    opt('white', 'White Pants', { c: '#e8e8e0' }),
    opt('navy', 'Navy Jeans', { c: '#22305a' }),
    opt('cargo', 'Olive Cargo', { c: '#6a7a3a' }),
    opt('redshorts', 'Red Shorts', { c: '#c8463c', kind: 'shorts' }),
    opt('blueshorts', 'Blue Shorts', { c: '#4a8ad8', kind: 'shorts' }),
    opt('jorts', 'Denim Shorts', { c: '#5a7ab8', kind: 'shorts' }),
    opt('pinkskirt', 'Pink Skirt', { c: '#f090b0', kind: 'skirt' }),
    opt('blackskirt', 'Black Skirt', { c: '#2e2a34', kind: 'skirt' }),
    opt('plaidskirt', 'Plaid Skirt', { c: '#b83a3a', kind: 'skirt' }),
    opt('purple', 'Purple Pants', { c: '#6a4a9a' }),
    opt('tanoveralls', 'Tan Overalls', { c: '#b8945a', kind: 'overalls' }),
    opt('greenoveralls', 'Green Overalls', { c: '#4a8a4a', kind: 'overalls' }),
    opt('leggings', 'Yellow Leggings', { c: '#e8c040' }),
    opt('denimskirt', 'Denim Skirt', { c: '#4a6ab0', kind: 'skirt' }),
  ],
  shoes: [
    opt('boots', 'Brown Boots', { c: '#4b2e1e', kind: 'boot' }),
    opt('black', 'Black Shoes', { c: '#1d1a22' }),
    opt('red', 'Red Sneakers', { c: '#d23c3c', kind: 'sneaker' }),
    opt('white', 'White Sneakers', { c: '#f0f0f0', kind: 'sneaker' }),
    opt('blue', 'Blue Rain Boots', { c: '#3a8ad8', kind: 'boot' }),
    opt('pink', 'Pink Sneakers', { c: '#f090b0', kind: 'sneaker' }),
    opt('yellowboots', 'Yellow Rain Boots', { c: '#f0c030', kind: 'boot' }),
    opt('green', 'Green Sneakers', { c: '#4aa84a', kind: 'sneaker' }),
    opt('purple', 'Purple Shoes', { c: '#7a4ab0' }),
    opt('gray', 'Gray Sneakers', { c: '#8a8a94', kind: 'sneaker' }),
    opt('orange', 'Orange Sneakers', { c: '#f08a3a', kind: 'sneaker' }),
    opt('sandals', 'Sandals', { c: '#8a5a32', kind: 'sandal' }),
    opt('blackboots', 'Black Boots', { c: '#24202a', kind: 'boot' }),
    opt('whiteboots', 'White Boots', { c: '#f0ece4', kind: 'boot' }),
    opt('teal', 'Teal Sneakers', { c: '#2aa8a0', kind: 'sneaker' }),
    opt('navy', 'Navy Shoes', { c: '#22305a' }),
    opt('gold', 'Gold Shoes', { c: '#e0b030' }),
    opt('cowboy', 'Cowboy Boots', { c: '#a8703e', kind: 'boot' }),
    opt('slippers', 'Bunny Slippers', { c: '#ffd0e0', kind: 'sneaker' }),
    opt('clogs', 'Wooden Clogs', { c: '#c8945a' }),
  ],
};

export const LABELS = {
  body: 'Body', hairStyle: 'Hair Style', hairColor: 'Hair Color', skin: 'Skin', shirt: 'Top', pants: 'Bottoms', shoes: 'Shoes',
};

export const DEFAULT_LOOK = { body: 0, hairStyle: 0, hairColor: 0, skin: 1, shirt: 0, pants: 0, shoes: 0 };

export const randomLook = (body = 0) => ({
  ...Object.fromEntries(Object.keys(OPTIONS).map((k) => [k, Math.floor(Math.random() * OPTIONS[k].length)])),
  body,
});

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * (amt > 0 ? 255 - v : v))));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

const pick = (k, look) => OPTIONS[k][(look?.[k] ?? DEFAULT_LOOK[k]) % OPTIONS[k].length];

export const CW = 14, CH = 26; // character size in pixels
export const PAD_X = 2, PAD_Y = 3; // padding inside the outline canvas
export const CANVAS_W = CW + PAD_X * 2, CANVAS_H = CH + PAD_Y + 1;

// Draws a 14x22 character with its top-left at (ox, oy).
//   frame: 0 standing, 1/2 walking steps   bob: 0/1 body bounce
export function drawCharacter(ctx, ox, oy, look, dir = 'down', frame = 0, bob = 0) {
  const flip = dir === 'left';
  const side = dir === 'left' || dir === 'right';
  // side views are drawn facing right and mirrored for left
  const r = (a, b, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(ox + (flip ? CW - a - w : a), oy + b, w, h);
  };
  const female = pick('body', look).id === 'female';
  const SK = pick('skin', look).c, SKD = shade(SK, -0.18), SKL = shade(SK, 0.15);
  const st = pick('hairStyle', look).id;
  const HC = pick('hairColor', look).c, HD = shade(HC, -0.3), HL = shade(HC, 0.35);
  const shirt = pick('shirt', look);
  const SH = shirt.c, SHD = shade(SH, -0.25), SHL = shade(SH, 0.3), ACC = shirt.a || SHL;
  const pants = pick('pants', look);
  const PA = pants.c, PAD = shade(PA, -0.25), PAL = shade(PA, 0.2);
  const shoes = pick('shoes', look);
  const SHOE = shoes.c, SHOED = shade(SHOE, -0.35);
  const EYE = '#231a2a', MOUTH = female ? '#d8606a' : '#b8584a';
  const b = bob;
  const dress = shirt.pattern === 'dress';
  const skirt = dress || pants.kind === 'skirt';
  const bareLegs = pants.kind === 'shorts' || skirt;

  const drawShoe = (x, l, i) => {
    const y = 24 - l;
    if (shoes.kind === 'boot') { r(x, y - 1, 4, 2, i ? SHOED : SHOE); r(x, y + 1, 4, 1, SHOED); }
    else if (shoes.kind === 'sneaker') { r(x, y, 4, 1, i ? SHOED : SHOE); r(x, y + 1, 4, 1, '#f4f4f4'); }
    else if (shoes.kind === 'sandal') { r(x, y, 4, 1, SK); r(x + 1, y, 2, 1, SHOE); r(x, y + 1, 4, 1, SHOED); }
    else { r(x, y, 4, 1, i ? SHOED : SHOE); r(x, y + 1, 4, 1, SHOED); }
  };

  // ---------------- legs & shoes
  if (!side) {
    const lift = [frame === 1 ? 1 : 0, frame === 2 ? 1 : 0];
    [[4, PA], [7, PAD]].forEach(([x, col], i) => {
      const l = lift[i];
      if (pants.kind === 'shorts' && !dress) { r(x, 19, 3, 2, col); r(x, 21, 3, 3 - l, i ? SKD : SK); }
      else if (bareLegs) r(x, 19, 3, 5 - l, i ? SKD : SK);
      else { r(x, 19, 3, 5 - l, col); r(x, 22 - l, 3, 1, shade(col, -0.15)); }
      drawShoe(x - (i ? 0 : 1), l, i);
    });
  } else {
    const fwd = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    [[5 - fwd, PAD, 1], [7 + fwd, PA, 0]].forEach(([x, col, i]) => {
      if (pants.kind === 'shorts' && !dress) { r(x, 19, 3, 2, col); r(x, 21, 3, 3, SKD); }
      else if (bareLegs) r(x, 19, 3, 5, i ? SKD : SK);
      else r(x, 19, 3, 5, col);
      drawShoe(x, 0, i);
    });
  }

  // ---------------- torso
  const ty = 11 - b;
  r(3, ty, 8, 8, SH);
  r(3, ty, 1, 7, SHL); r(10, ty, 1, 8, SHD); r(3, ty + 7, 8, 1, SHD);
  if (!side) { r(5, ty, 4, 1, SHL); r(6, ty, 2, 1, SKD); }
  const pat = shirt.pattern;
  if (pat === 'stripe') { for (let i = 1; i < 7; i += 2) r(3, ty + i, 8, 1, ACC); }
  else if (pat === 'flannel') { r(3, ty + 2, 8, 1, SHD); r(5, ty, 1, 5, SHD); r(8, ty, 1, 5, SHD); r(6, ty + 4, 2, 1, SHL); }
  else if (pat === 'hoodie') {
    if (!side) { r(4, ty, 6, 1, SHD); r(6, ty + 1, 1, 2, '#f4f4f4'); r(7, ty + 1, 1, 2, '#f4f4f4'); }
    else r(3, ty, 3, 2, SHD);
    r(5, ty + 3, 4, 2, SHD);
  } else if (pat === 'sweater') { r(3, ty + 4, 8, 1, SHD); if (!side) r(5, ty, 4, 1, ACC); }
  else if (pat === 'vest') { r(3, ty, 2, 5, ACC); r(9, ty, 2, 5, ACC); if (side) r(3, ty, 4, 5, ACC); }
  else if (pat === 'polo') { if (!side) { r(5, ty, 4, 1, ACC); r(6, ty + 1, 2, 1, ACC); } }
  else if (pat === 'polka') { for (const [x, y] of [[4, 1], [8, 1], [6, 3], [4, 4], [9, 3]]) r(x, ty + y, 1, 1, ACC); }
  else if (pat === 'tank') { r(3, ty, 1, 2, SK); r(10, ty, 1, 2, SK); }

  if (skirt) {
    const col = dress ? SH : PA, cd = shade(col, -0.22);
    r(3, ty + 7, 8, 1, col); r(2, 19, 10, 2, col); r(2, 21, 10, 1, cd);
    r(5, 19, 1, 3, cd); r(8, 19, 1, 3, cd);
    if (pants.id === 'plaidskirt' && !dress) { r(2, 19, 10, 1, '#e8d8a0'); r(4, 19, 1, 3, '#3a2a2a'); r(9, 19, 1, 3, '#3a2a2a'); }
    if (dress) r(3, ty + 6, 8, 1, cd);
  } else if (pants.kind === 'overalls') {
    r(4, ty + 2, 6, 6, PA); r(4, ty + 2, 6, 1, PAL);
    if (!side) { r(4, ty, 1, 2, PA); r(9, ty, 1, 2, PA); r(5, ty + 3, 1, 1, '#e8c050'); r(8, ty + 3, 1, 1, '#e8c050'); }
    else r(5, ty, 1, 2, PA);
  } else if (!dress) {
    r(3, ty + 7, 8, 1, PAD); if (!side) r(6, ty + 7, 2, 1, '#e8c050');
  }

  // ---------------- arms
  const sleeve = pat === 'tank' ? SK : SH, sleeveD = pat === 'tank' ? SKD : SHD;
  if (!side) {
    const swing = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    for (const [x, d] of [[2, swing], [11, -swing]]) {
      r(x, ty + 1 + Math.max(0, d), 1, 6, x === 2 ? sleeve : sleeveD);
      r(x, ty + 7 + d, 1, 1, SK);
    }
  } else {
    const sw = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    r(6 + sw, ty + 1, 2, 6, sleeveD); r(6 + sw, ty + 1, 1, 5, sleeve);
    r(6 + sw, ty + 7, 2, 1, SK);
  }

  // dark separation lines between parts (neck, waist, legs)
  const LINE = shade(SH, -0.55);
  r(4, ty, 6, 1, shade(SK, -0.35));
  if (!side && !skirt) r(6, 19, 1, 5, shade(PA, -0.5));
  if (!side) { r(3, ty + 1, 1, 6, SHD); r(10, ty + 1, 1, 6, LINE); }
  else { r(5, ty + 1, 1, 6, LINE); }

  // ---------------- head & face
  const hy = -b;
  r(3, 3 + hy, 8, 7, SK); r(2, 4 + hy, 10, 5, SK); r(4, 10 + hy, 6, 1, SKD);
  r(3, 9 + hy, 8, 1, SKD); r(4, 9 + hy, 6, 1, SK);
  // Terraria-like face: white eyes with a coloured pupil, shading under the hair
  const IRIS = shade(HC, -0.5);
  if (dir === 'down') {
    r(3, 5 + hy, 8, 1, SKD);
    r(4, 6 + hy, 2, 2, '#ffffff'); r(8, 6 + hy, 2, 2, '#ffffff');
    r(5, 6 + hy, 1, 2, IRIS); r(8, 6 + hy, 1, 2, IRIS);
    if (female) { r(4, 6 + hy, 1, 1, EYE); r(9, 6 + hy, 1, 1, EYE); }
    r(6, 8 + hy, 2, 1, SKD);
    r(6, 9 + hy, 2, 1, female ? MOUTH : shade(SK, -0.3));
    r(2, 7 + hy, 1, 2, SKD); r(11, 6 + hy, 1, 3, SKD);
  } else if (side) {
    r(5, 5 + hy, 7, 1, SKD);
    r(8, 6 + hy, 2, 2, '#ffffff'); r(9, 6 + hy, 1, 2, IRIS);
    if (female) r(8, 6 + hy, 1, 1, EYE);
    r(12, 7 + hy, 1, 1, SK); r(12, 8 + hy, 1, 1, SKD);
    r(10, 9 + hy, 2, 1, female ? MOUTH : shade(SK, -0.3));
    r(5, 7 + hy, 2, 2, SKD); r(6, 7 + hy, 1, 1, SK);
  }

  // ---------------- hair
  const H = (a, y, w, h, col = HC) => r(a, y + hy, w, h, col);
  const up = dir === 'up', down = dir === 'down';
  const capOnly = st === 'buzzcut' || st === 'slickedback' || st === 'mohawk';
  if (st === 'mohawk') { r(3, 2 + hy, 8, 2, SK); r(4, 1 + hy, 6, 1, SK); }
  else {
    H(4, 0, 6, 1); H(3, 1, 8, 1); H(2, 2, 10, 3);
    H(5, 1, 3, 1, HL); H(4, 2, 2, 1, HL);
    H(2, 4, 10, 1); H(2, 4, 1, 1, HD); H(11, 4, 1, 1, HD);
  }
  if (st !== 'mohawk') {
    // ragged top edge and a darker under-layer, like Terraria hair
    H(2, 1, 1, 1, HD); H(11, 1, 1, 1, HD); H(3, 0, 1, 1, HD); H(10, 0, 1, 1, HD);
    H(7, 0, 2, 1, HL); H(8, 1, 2, 1, HL); H(3, 3, 1, 1, HD); H(10, 3, 1, 2, HD);
  }
  if (!capOnly) {
    if (down) {
      H(2, 5, 2, 3); H(10, 5, 2, 3, HD);
      for (let x = 3; x <= 10; x++) H(x, 5, 1, (x * 7) % 3 === 0 ? 2 : 1, x > 7 ? HD : HC);
      H(2, 8, 1, 1, HD); H(11, 8, 1, 1, HD);
    }
    else if (up) { H(2, 5, 10, 5); H(3, 9, 8, 1, HD); H(4, 6, 2, 1, HL); }
    else { H(2, 5, 4, 4); H(2, 8, 3, 1, HD); H(6, 5, 4, 1); H(10, 5, 1, 1, HD); H(7, 6, 1, 1, HD); H(4, 9, 1, 1, HD); }
  } else if (st !== 'mohawk') {
    if (up) H(2, 5, 10, 3); else if (side) H(2, 5, 3, 2);
    if (st === 'buzzcut') { H(4, 1, 1, 1, HD); H(8, 2, 1, 1, HD); H(5, 3, 1, 1, HD); }
    if (st === 'slickedback') { H(3, 1, 8, 1, HL); H(4, 3, 6, 1, HL); }
  }
  // Terraria-style shaggy volume: spiky tufts poking out all around
  const shaggy = !capOnly && !['afro', 'curly', 'topbun', 'twinbuns', 'bowlcut', 'slickedback'].includes(st);
  if (shaggy) {
    H(1, 1, 1, 3); H(12, 1, 1, 3, HD); H(0, 3, 1, 2); H(13, 3, 1, 2, HD);
    H(2, -1, 2, 1); H(5, -1, 2, 1, HL); H(9, -1, 2, 1); H(11, 0, 1, 1, HD);
    H(4, -2, 1, 1); H(8, -2, 1, 1, HL);
    // dark strands for depth
    H(4, 1, 1, 2, HD); H(7, 2, 1, 2, HD); H(10, 1, 1, 2, HD); H(5, 3, 1, 1, HD);
    if (side) { H(0, 5, 2, 3); H(1, 8, 1, 2, HD); H(6, 5, 1, 2); H(4, 6, 1, 2, HD); }
    else if (up) { H(1, 5, 1, 4); H(12, 5, 1, 4, HD); H(4, 7, 1, 2, HD); H(8, 6, 1, 3, HD); }
  }
  const longSides = () => {
    if (down) { H(1, 5, 2, 9); H(11, 5, 2, 9, HD); }
    else if (up) { H(2, 10, 10, 2); H(3, 12, 8, 1, HD); }
    else { H(1, 5, 4, 9); H(1, 13, 3, 1, HD); }
  };
  switch (st) {
    case 'long': longSides(); break;
    case 'wavy':
      longSides();
      if (down) for (let i = 6; i < 14; i += 2) { H(1, i, 1, 1, HL); H(12, i + 1, 1, 1, HL); }
      else if (side) for (let i = 6; i < 14; i += 2) H(2, i, 1, 1, HL);
      break;
    case 'ponytail':
      if (up) { H(6, 9, 2, 1, '#e8762a'); H(6, 10, 2, 5); H(7, 11, 1, 3, HD); }
      else if (side) { H(1, 3, 2, 1, '#e8762a'); H(0, 4, 2, 5); H(0, 7, 1, 2, HD); }
      else { H(12, 5, 1, 4, HD); H(12, 4, 1, 1, '#e8762a'); }
      break;
    case 'spiky':
      H(3, -1, 1, 2); H(6, -2, 2, 2); H(10, -1, 1, 2); H(1, 1, 2, 1); H(11, 1, 2, 1); H(7, -2, 1, 1, HL);
      if (down) { H(4, 6, 1, 1); H(9, 6, 1, 1, HD); }
      break;
    case 'bob':
      if (down) { H(1, 4, 2, 7); H(11, 4, 2, 7, HD); H(2, 10, 2, 1, HD); H(10, 10, 2, 1, HD); }
      else if (up) { H(1, 5, 12, 6); H(2, 10, 10, 1, HD); }
      else { H(1, 4, 5, 7); H(1, 10, 5, 1, HD); }
      break;
    case 'pigtails':
      if (!side) { H(0, 5, 2, 6); H(12, 5, 2, 6, HD); H(0, 5, 2, 1, '#e8475a'); H(12, 5, 2, 1, '#e8475a'); }
      else { H(1, 5, 2, 6, HD); H(1, 5, 2, 1, '#e8475a'); }
      break;
    case 'topbun': H(5, -2, 4, 3); H(6, -2, 2, 1, HL); H(5, 0, 4, 1, HD); break;
    case 'twinbuns': H(1, -1, 3, 3); H(10, -1, 3, 3, HD); H(2, -1, 1, 1, HL); H(11, -1, 1, 1, HL); break;
    case 'mohawk': H(6, -2, 2, 7); H(6, -2, 1, 7, HL); if (up) H(6, 5, 2, 4); break;
    case 'curly':
      for (const [x, y] of [[1, 1], [11, 1], [1, 3], [11, 3], [3, -1], [6, -1], [9, -1]]) H(x, y, 2, 2);
      for (const [x, y] of [[4, 1], [8, 2], [6, 3], [2, 2]]) H(x, y, 1, 1, HL);
      if (down) { H(1, 5, 2, 3); H(11, 5, 2, 3, HD); }
      break;
    case 'braid':
      for (let i = 0; i < 6; i++) {
        const col = i % 2 ? HD : HC;
        if (up) H(6, 10 + i, 2, 1, col);
        else if (down) H(11, 5 + i, 2, 1, col);
        else H(1, 7 + i, 2, 1, col);
      }
      break;
    case 'sidepart':
      if (down) { H(2, 5, 6, 2); H(8, 5, 1, 1, HD); } else if (side) H(6, 5, 4, 2);
      break;
    case 'afro':
      H(3, -2, 8, 1); H(1, -1, 12, 1); H(0, 0, 14, 5);
      for (const [x, y] of [[3, 0], [8, -1], [11, 2], [5, 2]]) H(x, y, 1, 1, HL);
      if (down) { H(0, 5, 2, 4); H(12, 5, 2, 4, HD); } else if (up) H(0, 5, 14, 5); else H(0, 5, 6, 5);
      break;
    case 'bowlcut':
      if (down) { H(2, 5, 10, 1); H(2, 6, 2, 2); H(10, 6, 2, 2, HD); }
      else if (up) H(2, 5, 10, 4); else { H(2, 5, 8, 1); H(2, 6, 4, 3); }
      break;
    case 'messy':
      H(1, 0, 1, 1); H(12, 2, 1, 1); H(4, -1, 1, 1); H(9, -1, 2, 1); H(11, 0, 1, 1, HD);
      if (down) H(5, 6, 1, 1);
      break;
    case 'himecut':
      if (down) { H(2, 5, 10, 1); H(1, 5, 2, 9); H(11, 5, 2, 9, HD); }
      else if (up) H(2, 5, 10, 8); else H(1, 5, 5, 9);
      break;
    case 'mullet':
      if (up) H(2, 10, 10, 3); else if (side) H(1, 5, 4, 7); else { H(1, 8, 1, 4); H(12, 8, 1, 4, HD); }
      break;
    default: break;
  }
}

// Renders the character with a dark outline into the given canvases (CANVAS_W x CANVAS_H).
export function drawOutlined(target, outline, look, dir, frame, bob) {
  const pc = target.getContext('2d');
  pc.clearRect(0, 0, target.width, target.height);
  drawCharacter(pc, PAD_X, PAD_Y, look, dir, frame, bob);
  const po = outline.getContext('2d');
  po.clearRect(0, 0, outline.width, outline.height);
  po.globalCompositeOperation = 'source-over';
  po.drawImage(target, 0, 0);
  po.globalCompositeOperation = 'source-in';
  po.fillStyle = '#1a0f08';
  po.fillRect(0, 0, outline.width, outline.height);
  po.globalCompositeOperation = 'source-over';
}
