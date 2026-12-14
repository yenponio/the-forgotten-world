// Pixel sprites defined as character grids.
//   b = body, l = belly/light, f = fins, d = stripe/dark, e = eye, w = white
//   '.' = transparent
export const SHAPES = {
  fish: [
    '.....ffff.....',
    '...bbbbbbbb...',
    '.bbbbbbdbbbb.f',
    'bebbbbbdbbbbff',
    'bbbbbbbdbbbfff',
    '.lllllldllllbf',
    '..lllllllll..f',
    '.....ff.ff....',
  ],
  round: [
    '....ffff....',
    '...bbbbbb...',
    '..bbbdbbbb.f',
    '.bebbdbbbbbf',
    'bbbbbdbbbbff',
    'bbbbbdbbbbff',
    '.lllldllllbf',
    '..llllllll.f',
    '...llllll...',
    '....f..f....',
  ],
  long: [
    '......ffff........',
    '..bbbbbbbbbbbbbb.f',
    '.ebbbdbbbbdbbbbbff',
    'bbbbbdbbbbdbbbbfff',
    '.llllllllllllllbff',
    '....f.....f......f',
  ],
  eel: [
    '...ffffffffffff...',
    '.bbbbbbbbbbbbbbbb.',
    'bebbbbbbbbbbbbbbbf',
    '.lllllllllllllllff',
    '..ffffffffffff....',
  ],
  mini: [
    '..bbbb..f',
    '.ebbbbbff',
    'bbbbbbbbf',
    '.llllllff',
    '..llll..f',
  ],
  boot: [
    '..bbbbb...',
    '..bdddb...',
    '..bbbbb...',
    '..bbbbb...',
    '..bbbbb...',
    '..bbbbbb..',
    '..bbbbbbbb',
    '.bbbbbbbbb',
    '.lllllllll',
  ],
  weed: [
    '...b....',
    '..bb..b.',
    '..b..bb.',
    '..bb.b..',
    '...bbb..',
    '..b.d...',
    '.bb.bb..',
    '.b...d..',
    '.bd.bb..',
    '..bbb...',
    '...d....',
    '...b....',
  ],
  can: [
    '.llllll.',
    'bbbbbbbb',
    'bddddddb',
    'bdffffdb',
    'bdffffdb',
    'bddddddb',
    'bbbbbbbb',
    '.llllll.',
  ],
  shell: [
    '..bbbb..',
    '.blllbb.',
    'bllddlb.',
    'blldlllb',
    'bllllllb',
    '.bbbbbb.',
  ],
  coral: [
    'b..b..b.',
    'bb.b.bb.',
    '.bbbbb..',
    '..bbb.b.',
    '...bbbb.',
    '...bb...',
    '..dddd..',
    '.dddddd.',
  ],
  berry: [
    '....f...',
    '...ff...',
    '.bb.bb..',
    'blbbblb.',
    'bbb.bbb.',
    '.b.bb...',
    '...bb...',
  ],
  mushroom: [
    '..bbbb..',
    '.bblbbb.',
    'bbbbblbb',
    'bbbbbbbb',
    '..dddd..',
    '...ll...',
    '...ll...',
    '..llll..',
  ],
  flower: [
    '..b.b..',
    '.bbdbb.',
    '..bdb..',
    '...f...',
    '.f.f...',
    '..ff.f.',
    '...ff..',
    '...f...',
    '...f...',
  ],
  crystal: [
    '...l...',
    '..lbl..',
    '..bbb.l',
    'l.bdb.b',
    'blbdbbb',
    'bbbdbbd',
    '.ddddd.',
  ],
  // UI icons (own palettes)
  coin: [
    '..ccc..',
    '.cyyyc.',
    'cywyyyc',
    'cyyyyyc',
    'cyyyyyc',
    '.cyyyc.',
    '..ccc..',
  ],
  sun: [
    '....y....',
    '.y.....y.',
    '...ooo...',
    '..ooyoo..',
    'y.oyyyo.y',
    '..ooooo..',
    '...ooo...',
    '.y.....y.',
    '....y....',
  ],
  rain: [
    '..ggg....',
    '.gggggg..',
    'gggggggg.',
    'dddddddd.',
    '.........',
    '.b..b..b.',
    'b..b..b..',
    '.........',
    '..b..b...',
  ],
  star: [
    '..y..',
    '.yyy.',
    'yyyyy',
    '.yyy.',
    'y...y',
  ],
  rod: [
    '...........b',
    '..........bl',
    '.........b.l',
    '........b..l',
    '.......b...l',
    '......b....l',
    '.....b.....l',
    '...ggb.....l',
    '...gg.....ll',
    '..d.........',
    '.d..........',
    'd...........',
  ],
  axe: [
    '.mmm........',
    'mmmmm.......',
    'wmmmmb......',
    'wmmmmbb.....',
    'mmmmm.bb....',
    '.mmm...bb...',
    '........bb..',
    '.........bb.',
    '..........bd',
    '...........d',
  ],
  pick: [
    '..wmmmmmmm..',
    '.mm..bb..mm.',
    'm....bb....m',
    '.....bb.....',
    '.....bb.....',
    '.....bb.....',
    '.....bb.....',
    '.....bb.....',
    '.....bb.....',
    '.....dd.....',
    '.....dd.....',
  ],
  wood: [
    '..........',
    '.bbbbbbbo.',
    'bbdbbbbooo',
    'bbbbbdbooo',
    'bdbbbbbooo',
    '.bbbbbbbo.',
  ],
  bag: [
    '...dddd...',
    '..d....d..',
    '.dbbbbbbd.',
    'dbbllllbbd',
    'dbbbyybbbd',
    'dbbbyybbbd',
    'dbbbbbbbbd',
    'dbbbbbbbbd',
    '.dddddddd.',
  ],
  hammer: [
    '.mmmmmm...',
    'mwwwwmmm..',
    'mmmmmmmm..',
    '...bd.....',
    '...bd.....',
    '...bd.....',
    '...bd.....',
    '...bd.....',
    '...dd.....',
  ],
  scroll: [
    '.pppppppp.',
    'pyyyyyyyyp',
    '.pyddddyp.',
    '.pyyyyyyp.',
    '.pyddddyp.',
    '.pyyyyyyp.',
    '.pydddyyp.',
    'pyyyyyyyyp',
    '.pppppppp.',
  ],
  chest: [
    '.dddddddddd.',
    'dbbbbbbbbbbd',
    'dbllllllllbd',
    'dddddyyddddd',
    'dbbbbyybbbbd',
    'dbllllllllbd',
    'dbbbbbbbbbbd',
    'dddddddddddd',
  ],
  campfire: [
    '....y.....',
    '...yo..y..',
    '..yoory...',
    '..orrro...',
    '.borrrob..',
    'bbdbbdbbdb',
    '.gg.gg.gg.',
  ],
  lantern: [
    '..ddd..',
    '.dyyyd.',
    '.dywyd.',
    '.dyyyd.',
    '..ddd..',
    '...b...',
    '...b...',
    '...b...',
    '..bbb..',
  ],
  bench: [
    'gggggggggg',
    'wwwwwwwwww',
    'dddddddddd',
    '.gg....gg.',
    '.gd....gd.',
    '.dd....dd.',
  ],
  ore: [
    '..ggggg..',
    '.googggg.',
    'gwoggoogd',
    'ggggoowgd',
    'googgggdd',
    '.gowgddd.',
    '..ddddd..',
  ],
  stone: [
    '..ggggg..',
    '.gwwgggg.',
    'gwggggggd',
    'ggggggggd',
    'gggggggdd',
    '.gggggdd.',
    '..ddddd..',
  ],
};

export const ICON_COLORS = {
  coin: { c: '#a8551b', y: '#f5c542', w: '#fff3b0' },
  sun: { y: '#ffd23f', o: '#f29e1f' },
  rain: { g: '#dfe6ef', d: '#98a6bb', b: '#5aa0e6' },
  star: { y: '#ffd23f' },
  rod: { b: '#b07840', d: '#5a3a1e', g: '#9aa3ad', l: '#e8f0f5' },
  axe: { m: '#9aa3ad', w: '#eef4f8', b: '#b07840', d: '#5a3a1e' },
  pick: { m: '#8f98a3', w: '#eef4f8', b: '#b07840', d: '#5a3a1e' },
  wood: { b: '#8a5a2e', d: '#6b3f1d', o: '#e0b878' },
  stone: { g: '#9a9aa3', w: '#c8c8d0', d: '#6a6a73' },
  bag: { d: '#5a3a1e', b: '#b0703a', l: '#d89a58', y: '#f5c542' },
  hammer: { m: '#9aa3ad', w: '#eef4f8', b: '#b07840', d: '#5a3a1e' },
  scroll: { p: '#b08050', y: '#f6e7c1', d: '#8a6a4a' },
  chest: { d: '#4a2a12', b: '#a8682e', l: '#cf8f48', y: '#f5c542' },
  campfire: { y: '#ffe066', o: '#ff9a2a', r: '#e84a2a', b: '#8a5a2e', d: '#5a3a1e', g: '#8a8a93' },
  lantern: { d: '#c8733a', y: '#ffd860', w: '#fffbe0', b: '#4a3a3a' },
  bench: { g: '#9a9aa3', w: '#c8c8d0', d: '#6a6a73' },
  ore: { g: '#7a7a84', o: '#d8843a', w: '#fff0c0', d: '#5a5a63' },
};

const FIXED = { e: '#16131c', w: '#ffffff' };

export function spriteSize(shape) {
  const rows = SHAPES[shape] || SHAPES.fish;
  return { w: rows[0].length, h: rows.length };
}

export function drawSprite(ctx, shape, colors, x, y, opts = {}) {
  const rows = SHAPES[shape] || SHAPES.fish;
  const s = opts.scale || 1;
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j];
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '.' || ch === ' ') continue;
      ctx.fillStyle = opts.silhouette ? '#3a3046' : (FIXED[ch] || colors[ch] || colors.b);
      const xi = opts.flip ? row.length - 1 - i : i;
      ctx.fillRect(Math.round(x) + xi * s, Math.round(y) + j * s, s, s);
    }
  }
}

const cache = new Map();
export function spriteURL(shape, colors, scale = 4, silhouette = false) {
  const key = `${shape}|${JSON.stringify(colors)}|${scale}|${silhouette}`;
  if (cache.has(key)) return cache.get(key);
  const { w, h } = spriteSize(shape);
  const c = document.createElement('canvas');
  c.width = w * scale;
  c.height = h * scale;
  drawSprite(c.getContext('2d'), shape, colors, 0, 0, { scale, silhouette });
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
}
