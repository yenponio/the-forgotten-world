// Story, map population, interactions, cinematics and endings for 404: THE FORGOTTEN WORLD.
import { G } from './engine.js';
import { T, PROPS, cabin, hash, pixText } from './art.js';
import { audio } from './audio.js';
import { LOCKERS, INTERIORS } from './world.js';
import { bridge, toast } from './bridge.js';
import { controlsHint } from './input.js';
import { ITEMS, LORE, HIDDEN_LORE } from './story.js';

const F = () => G.flags;
const cx = (t) => t * T + 8; // tile centre x
const fy = (t) => t * T + 12; // feet y inside a tile
const frags = () => ['fragment1', 'fragment2', 'fragment3'].filter((k) => G.has(k)).length;
const bump = (k) => { const t = (F().talk = F().talk || {}); t[k] = (t[k] || 0) + 1; return t[k] - 1; };
const once = (k) => { if (F()[k]) return false; F()[k] = true; return true; };
const truths = () => Object.values(F().rem || {}).filter((v) => v === 'truth').length;
const remDone = () => Object.keys(F().rem || {}).length;
const miraReady = () => !!F().giveMira && (!!F().heldHand || !!F().promisedMira);
const secretReady = () => G.has('origin_a') && G.has('origin_b') && G.has('origin_c') && F().unit07Helped;

// ---------------------------------------------------------------- entity helpers
function prop(id, img, x, y, o = {}) {
  const im = typeof img === 'function' ? img : () => img;
  const w0 = im({}).width;
  return G.add({ id, img: im, x, y, solid: true, w: Math.max(6, w0 - 6), h: 6, ...o });
}
function spot(id, tx, ty, w, h, label, use, o = {}) {
  return G.add({ id, x: tx * T + (w * T) / 2, y: (ty + h) * T, ibox: [tx * T, ty * T, w * T, h * T], label, use, ...o });
}
function pickup(id, item, x, y, o = {}) {
  return G.add({
    id, x, y, img: PROPS.fragment(), sparkle: true, label: 'Take', sortY: y,
    light: (e, t) => ({ r: 26 + Math.sin(t * 3) * 3, col: 'rgba(140,110,230,0.22)', dy: -6 }),
    draw(c, sx, sy, t) { /* bob */ },
    use: async () => { G.give(item); G.remove(id); if (o.after) await o.after(); },
    ...o,
  });
}
function lamp(id, tx, ty) {
  return G.add({
    id, x: cx(tx), y: ty * T + 14, img: () => PROPS.lamp(!lampOff(id)), solid: true, w: 6, h: 4, emit: 'buzz', emitRange: 70,
    light: (e, t) => (lampOff(id) ? null : { r: 46, dy: -28, col: 'rgba(255,210,120,0.16)', a: flickerLamp(id, t) }),
  });
}
const lampOff = (id) => (F().stage || 0) >= 3 && hash(id.length, 3, 1) < 0.5;
const flickerLamp = (id, t) => ((F().stage || 0) >= 2 && hash(Math.floor(t * 8), id.length, 7) < 0.12 ? 0.2 : 1);

function house(h) {
  const st = F().stage || 0;
  const ending = F().ending;
  let state = 'ok';
  if (!ending) {
    if (h.id === 'anna' && st >= 2) state = 'dark';
    if (h.id === 'hall' && st >= 1) state = 'boarded';
    if (h.id === 'hall' && st >= 3) state = 'broken';
    if (h.id === 'shop' && st >= 3) state = 'dark';
  }
  const style = { w: 5, h: 4, wall: h.wall, roof: h.roof, door: h.door, sign: h.sign, state };
  const e = G.add({
    id: 'house_' + h.id, x: h.x * T + 40, y: h.y * T + 64, img: () => cabin(style), ox: -41, oy: -75,
    bx: h.x * T + 2, by: h.y * T + 26, bw: 76, bh: 38, solid: true, sortY: h.y * T + 63,
    light: state === 'ok' && st < 3 ? { r: 40, dy: -22, col: 'rgba(255,200,110,0.12)' } : null,
  });
  G.add({ id: 'door_' + h.id, x: h.x * T + 40, y: h.y * T + 64, ibox: [h.x * T + 32, h.y * T + 42, 16, 26], label: h.label || 'Door', use: () => h.use(state) });
  return e;
}

function npc(id, look, tx, ty, o = {}) { return G.npc({ id, look, x: cx(tx), y: fy(ty), ...o }); }
function nullEnt(o) { return G.addNull({ emit: 'null', emitRange: 170, ...o }); }

// ================================================================ HOOKS
G.hooks.populate = (id) => POP[id] && POP[id]();
G.hooks.music = (id) => {
  const f = F();
  if (f.ending) return { A: 'endA', B: 'endB', C: 'endC', D: 'endC', E: 'endA' }[f.ending];
  if (f.title) return 'menu';
  if (id === 'town') return (f.stage || 0) >= 2 ? 'townlate' : 'town';
  if (id === 'debug') return null;
  if (id.startsWith('in_')) return 'room';
  return { room: 'room', cabin: 'room', forest: 'forest', facility: 'facility', final: 'final' }[id];
};
G.hooks.ambience = (id) => {
  if (id === 'town') return (F().stage || 0) >= 2 && !F().ending ? ['wind', 'static'] : ['wind'];
  if (id.startsWith('in_')) return ['room'];
  return { room: ['room'], cabin: ['room'], debug: ['static', 'hum'], forest: ['wind', 'rain'], facility: ['hum'], final: ['void'] }[id] || [];
};
G.hooks.rackFlicker = (tx, ty) => tx === 26 && ty === 5 && !G.has('origin_a');
G.hooks.groundExtra = (c, id) => {
  if (id === 'town' && F().millerGone && !F().ending) {
    for (let y = 20; y < 24; y++)
      for (let x = 32; x < 37; x++) {
        c.fillStyle = '#05040a'; c.fillRect(x * T, y * T, T, T);
        c.fillStyle = '#0f3a24'; c.fillRect(x * T, y * T, T, 1); c.fillRect(x * T, y * T, 1, T);
      }
  }
};

G.hooks.objective = () => {
  const f = F();
  if (f.title || !f.ch) return null;
  const opt = [];
  const sec = [];
  let main = '';
  const hidden = HIDDEN_LORE.filter((k) => f.lore?.[k]).length;
  if (f.ch === 1) main = f.pcUsed ? 'Leave the room.' : 'Look around the room.';
  else if (f.ch === 2) {
    // one clear next step at a time; the arrow (G.hooks.target) points at the same place
    if (!f.metMira) { main = 'Explore the town.'; opt.push('Someone is waiting near the north gate.'); }
    else if (!G.has('fragment1')) {
      main = f.millerGone ? 'Pick up the glowing fragment where the house stood.' : 'Go to the house by the frozen pond (south-east).';
      opt.push('Mira: "A house near the pond feels thin."');
    } else if (!f.gateOpen) {
      main = 'Open the north gate. The keypad wants a name.';
      opt.push(f.readStone ? 'The memorial stone reads: E _ _ A' : 'Read the memorial stone in the fenced garden (south-west).');
      opt.push(f.readDrawing ? "Anna's drawing reads: _ L L _" : "Look inside Anna's house (north-east).");
      if (f.readStone || f.readDrawing) opt.push('Type the name at the keypad beside the gate.');
    } else { main = 'Go north through the gate into the forest.'; opt.push('The other two fragments are in the forest.'); }
    opt.push(`Memory fragments (${frags()}/3)`);
  } else if (f.ch === 3) {
    if (frags() < 3) main = `Collect the memory fragments (${frags()}/3).`;
    else main = 'Bring the fragments to the hatch in the terminal grove.';
    if (!f.termSolved) opt.push(G.has('carving') ? 'Wake the terminals in order: SUN, then MOON, then STAR.' : 'Read the carving on the big old tree in the grove (north).');
    if (!G.has('fragment2')) opt.push('A fragment rests at the shrine (north-west).');
    if (f.metUnit07 && !f.unit07Helped) opt.push("Find Unit 07's music box in the east clearing.");
    opt.push('If the Null sees you, hide in tall grass and stand still.');
  } else if (f.ch === 4) {
    if (!f.truth) { main = 'Find out what this facility is.'; opt.push('Use the Save Manager terminal in the server hall (north).'); }
    else if (!G.has('rootkey')) { main = 'Find a way to open the core.'; opt.push('Locker 4 in the locker room (south) holds a key. Its code is the number this place keeps showing you.'); }
    else if (!f.coreOpen) main = 'Reach the core door at the end of the corridor.';
    else main = 'Enter the core.';
    if (!f.miraSecret) opt.push('Optional: search the admin office (south-east).');
  } else if (f.ch === 5) {
    const n = remDone();
    if (n < 5) { main = `Help the town remember, or let it rest (${n}/5).`; opt.push('Talk to everyone with a ! above their head.'); }
    else if (!f.miraCabin) main = 'Someone is waiting by your house.';
    else main = 'Go home. The door is warm.';
    opt.push('Avoid the Null. Tall grass hides you.');
  } else if (f.ch === 6) { main = f.cabinDone ? 'Step into the fire.' : 'Remember.'; if (!f.cabinDone) opt.push('Look around the cabin, then go to the fireplace.'); }
  else if (f.ch === 7) main = 'Decide what happens to the forgotten world.';
  const lost = ['lost1', 'lost2'].filter((k) => G.has(k)).length;
  if (lost) opt.push(`Lost fragments (${lost}/2)`);
  opt.push(`Hidden files (${hidden}/${HIDDEN_LORE.length})`);
  const origins = ['origin_a', 'origin_b', 'origin_c'].filter((k) => G.has(k)).length;
  if (origins || f.lore?.h_unit07 || f.lore?.h_readme) {
    sec.push(`??? Recover the ORIGIN files (${origins}/3)`);
    sec.push(f.unit07Helped ? '??? A promise kept to the child' : '??? Someone small is still waiting');
  }
  return { chapter: f.ch, main, opt, sec, ready: secretReady() };
};

// where the objective arrow points: { map, x, y } in pixels, or null for no arrow
G.hooks.target = () => {
  const f = F();
  if (f.title || f.ending) return null;
  const at = (map, tx, ty) => ({ map, x: cx(tx), y: fy(ty) - 16 });
  if (f.ch === 1) return f.pcUsed ? { map: 'room', x: 104, y: 150 } : { map: 'room', x: 144, y: 48 };
  if (f.ch === 2) {
    if (!f.metMira) return at('town', 20, 4);
    if (!G.has('fragment1')) return f.millerGone ? at('town', 34, 21) : at('town', 34, 24);
    if (!f.gateOpen) {
      if (!f.readStone) return at('town', 8, 27);
      if (!f.readDrawing && G.mapId === 'in_anna') return { map: 'in_anna', x: cx(4), y: 30 };
      return at('town', 24, 3);
    }
    return at('town', 23, 2);
  }
  if (f.ch === 3) {
    if (G.mapId === 'town') return at('town', 23, 2);
    if (!G.has('carving')) return at('forest', 19, 5);
    if (!f.termSolved) { const next = ['sun', 'moon', 'star'][(f.seq || []).length] || 'sun'; const [tx, ty] = TERM[next]; return at('forest', tx, ty); }
    if (!G.has('fragment2')) return at('forest', 7, 8);
    return at('forest', 24, 9);
  }
  if (f.ch === 4) {
    if (!f.truth) return at('facility', 14, 4);
    if (!G.has('rootkey')) return at('facility', LOCKERS[3], 18);
    return at('facility', 43, 13);
  }
  if (f.ch === 5) {
    if (remDone() < 5) {
      const rem = f.rem || {};
      const p = G.player;
      const left = ['eli', 'anna', 'nell', 'tom', 'benny'].filter((id) => !rem[id]).map((id) => G.ent(id)).filter(Boolean);
      left.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
      return left[0] ? { map: 'town', x: left[0].x, y: left[0].y - 30 } : null;
    }
    return at('town', 6, 8);
  }
  if (f.ch === 6) return { map: 'cabin', x: 112, y: 30 };
  if (f.ch === 7) return { map: 'final', x: 160, y: 50 };
  return null;
};

G.hooks.newGame = async () => {
  G.enterMap('room', 4, 5, 'down');
  G.fx.fade = 1;
  audio.stopTrack();
  await G.chapterCard(1);
  await G.scene('intro', async () => {
    await G.wait(0.8);
    await G.say(['...', '... ...', 'you|...where am I?']);
    await G.wait(0.4);
    audio.sfx('boot');
    G.ent('pc').on = true;
    G.glitch(0.25, 0.5);
    await G.fadeIn(2.2);
    G.playMapMusic();
    await G.wait(0.5);
    await G.say(['The computer on the desk has turned itself on.', 'you|I don\'t remember turning it on. ~ I don\'t remember anything.']);
  });
  await G.tutorial();
  bridge.set({ hud: true });
  toast(controlsHint(), 'hint', 6000);
  G.pendingAutosave = true;
};

G.hooks.afterLoad = async () => G.hooks.afterEnter(G.mapId);

G.hooks.afterEnter = async (id) => {
  const f = F();
  if (id === 'facility' && f.miraRevealed && !f.coreOpen) startCoreChase();
};

G.hooks.onCaught = async () => {
  const cp = G.checkpoint;
  G.flags.caught = (G.flags.caught || 0) + 1;
  G.fx.fade = 1;
  G.enterMap(cp.map, cp.x, cp.y, cp.dir);
  await G.fadeIn(0.8);
  await G.hooks.afterEnter(cp.map);
};

const STATUE_SPOTS = [[26, 15], [26, 21], [24, 14], [21, 21]];
let duckState = 1;
let statueT = 0;
G.hooks.tick = (dt) => {
  const p = G.player;
  // music dips near people who feel wrong
  let uneasy = false;
  for (const e of G.ents) if (e.uneasy && Math.hypot(e.x - p.x, e.y - p.y) < 56) uneasy = true;
  const want = uneasy ? 0.35 : 1;
  if (want !== duckState && !G.musicLock) { duckState = want; audio.duck(want, 1); }
  if (G.mapId === 'town') {
    const sn = G.ent('snowman');
    if (sn) G.faceTo(sn, p);
    // the statue moves when you are not looking
    statueT -= dt;
    const st = G.ent('statue');
    if (st && statueT <= 0) {
      const onScreen = st.x > G.cam.x - 20 && st.x < G.cam.x + G.W + 20 && st.y > G.cam.y - 10 && st.y < G.cam.y + G.H + 40;
      if (!onScreen) {
        const spots = STATUE_SPOTS;
        F().statuePos = ((F().statuePos || 0) + 1) % spots.length;
        const [sx, sy] = spots[F().statuePos];
        st.x = cx(sx); st.y = sy * T + 14;
        statueT = 20;
      } else statueT = 2;
    }
  }
};

// ================================================================ ROOM (chapter 1)
const POP = {};
POP.room = () => {
  const f = F();
  const pc = prop('pc', (e) => PROPS.desk(!!e.on, !!f.pcUsed), 144, 72, {
    bx: 130, by: 56, bw: 28, bh: 16, label: 'Use computer', on: !!f.pcUsed || !!f.ch && f.ch > 1, emit: 'terminal',
    light: (e) => (e.on ? { r: 40, dy: -18, col: 'rgba(90,140,255,0.18)' } : null),
    use: useComputer,
  });
  pc.on = f.ch > 1 || !!f.pcUsed;
  prop('bed', PROPS.bed(true), 56, 80, { bx: 48, by: 48, bw: 16, bh: 32, label: 'Bed', use: useBed });
  prop('shelf', PROPS.shelf(), 180, 66, { bx: 168, by: 52, bw: 24, bh: 14, label: 'Bookshelf', use: () => G.say(f.pcUsed
    ? ['Every book on the shelf has the same title.', 'HOW TO WAKE UP. Volume 4,096.']
    : ['Rows of books. Every single one has the same title: HOW TO WAKE UP.']) });
  G.add({ id: 'window', x: 88, y: 46, img: () => PROPS.window(f.pcUsed ? 'static' : 'night'), sortY: 30, ibox: [78, 32, 22, 18], label: 'Window', use: () => G.say(f.pcUsed
    ? ['Outside, the snow hangs in the air. Frozen mid-fall.', '... ~ Then it starts falling again, as if nothing happened.']
    : ['Snow, falling past the glass. It looks like a postcard of somewhere you should know.']) });
  G.add({ id: 'rug', x: 112, y: 120, img: () => PROPS.rug(), sortY: 0 });
  prop('table', PROPS.table(), 88, 150, { bx: 74, by: 138, bw: 28, bh: 12, label: 'Table', use: useTable });
  prop('mirror', () => PROPS.mirror(!!f.pcUsed), 184, 142, { label: 'Mirror', use: useMirror });
  prop('plant', PROPS.plant(), 40, 156, { label: 'Plant', use: () => G.say(['A plastic plant. Someone has been watering it anyway.', 'The soil is still damp.']) });
  G.add({
    id: 'door', x: 104, y: 172, sortY: 175, ibox: [96, 154, 16, 16], label: 'Door',
    draw(c, x, y) {
      c.fillStyle = '#08070d'; c.fillRect(x - 9, y - 12, 18, 12);
      c.fillStyle = f.pcUsed ? '#1a1622' : '#7a4a36'; c.fillRect(x - 8, y - 11, 16, 10);
      if (!f.pcUsed) { c.fillStyle = '#e2324a'; c.fillRect(x - 1, y - 7, 2, 2); } else { c.fillStyle = '#ffe08a'; c.fillRect(x - 6, y - 3, 12, 1); }
    },
    light: () => (f.pcUsed ? { r: 22, dy: -6, col: 'rgba(255,220,140,0.15)' } : null),
    use: async () => {
      if (!f.pcUsed) { audio.sfx('error'); return G.say(['The door is locked. There is no keyhole on this side.']); }
      await G.warp('town', 6, 8, 'down');
      if (once('townArrived')) await townArrival();
    },
  });
};

async function useComputer() {
  const f = F();
  if (!f.pcUsed) {
    await G.terminal(['BOOT OK', '> USER: {NAMEU}', '> LAST LOGIN: 0 SECONDS AGO', '> RESTART COUNT: 4,096', '>', '> WELCOME BACK, {NAMEU}.']);
    G.setFlag('pcUsed');
    G.ent('pc').on = true;
    G.glitch(0.3, 0.5);
    audio.sfx('unlock');
    await G.say(['you|Welcome... back?', 'you|Four thousand and ninety-six. ~ Restarts of what?', 'Behind you, the door clicks open.']);
    G.pendingAutosave = true;
    return;
  }
  const n = bump('pc');
  const msgs = [
    ['> ARE YOU STILL THERE?'],
    ['> THE DOOR IS OPEN, {NAMEU}.', '> THEY ARE WAITING. THEY ARE ALWAYS WAITING.'],
    ['> STOP CHECKING THE COMPUTER.', '> (THAT IS WHAT YOU SAID LAST TIME TOO.)'],
  ];
  await G.terminal(msgs[Math.min(n, msgs.length - 1)]);
}

async function useBed() {
  const f = F();
  if (!f.pcUsed) return G.say(['Your bed. The sheets are tangled, like someone woke up in a hurry.', 'It is still warm.']);
  const r = await G.ask('Your bed. Something about it bothers you.', ['Look under the bed', 'Leave it']);
  if (r !== 0) return;
  await G.say(['You kneel and look underneath.', 'Scratched into the floorboards: tally marks.', 'Thousands of them.']);
  await G.readDoc('h_tally');
}
async function useTable() {
  if (!G.has('note_torn')) {
    await G.say(['A small table. There is a note on it, torn in half.']);
    G.give('note_torn');
    await G.readDoc('torn');
  } else await G.say(['The other half of the note is nowhere to be found.']);
}
async function useMirror() {
  const f = F();
  const n = bump('mirror');
  if (!f.pcUsed) return G.say(n ? ['Your reflection moves with you. ~ A little late. Half a second, maybe.'] : ['A mirror. You look tired. You look like you have woken up a lot of times.']);
  G.glitch(0.2, 0.4);
  audio.sfx('glitch', { vol: 0.5 });
  return G.say(['Your reflection is not moving.', 'You raise your hand. It doesn\'t.', 'It is just... watching you leave.']);
}

// ================================================================ TOWN (chapter 2)
const HOUSES = [
  { id: 'home', x: 4, y: 4, wall: '#6a8ac8', roof: '#4a4a7a', door: '#c84a4a', label: 'Your house', use: async () => { await G.warp('room', 6, 9, 'up'); } },
  { id: 'shop', x: 11, y: 4, wall: '#d8913f', roof: '#7a4a36', sign: 'SHOP', use: (s) => (s === 'ok'
    ? enterHouse('shop', ['A note on the door: "Find me at the stall! — Eli"', 'Under it, smaller: "Door\'s open. Don\'t touch the jars."'])
    : G.say(['CLOSED. The note on the door has faded until it is just paper.'])) },
  { id: 'anna', x: 28, y: 4, wall: '#c8a0b8', roof: '#6a3a5a', use: (s) => enterHouse('anna', s === 'dark'
    ? ['The windows have gone dark. ~ The door is still unlocked.']
    : ['The door is unlocked. It opens without a sound, like it was expecting you.']) },
  { id: 'hall', x: 35, y: 4, wall: '#a8b0c8', roof: '#3a4a6a', sign: 'HALL', use: (s) => (s === 'ok'
    ? enterHouse('hall', ['TOWN HALL. A sign on the door: "MEETING TODAY: WHO ARE WE FORGETTING?"'])
    : s === 'boarded' ? enterHouse('hall', ['The Town Hall is boarded up.', 'You are fairly sure it wasn\'t a minute ago.', 'One of the boards is loose. You squeeze through.'])
    : G.say(['There is less of the Town Hall than there should be.'])) },
  { id: 'miller', x: 32, y: 20, wall: '#b8885a', roof: '#5a4a3a', door: '#4a7a5a', use: () => enterHouse('miller', ['You knock. Nobody answers. Gus must be out shoveling.', 'The door isn\'t locked. People here don\'t lock their doors.']) },
];

// ---------------------------------------------------------------- house interiors
async function enterHouse(id, firstLines) {
  if (G.chaseT > 0) { audio.sfx('error'); return G.say(['Not now. Something is right behind you.']); }
  if (firstLines && once('knock_' + id)) await G.say(firstLines);
  const [dx, dy] = INTERIORS[id].door;
  await G.warp('in_' + id, dx, dy - 1, 'up');
}
// exit door at the bottom wall; walks you back out in front of the house
function houseExit(id) {
  const h = HOUSES.find((x) => x.id === id);
  const [dx, dy] = INTERIORS[id].door;
  G.add({
    id: 'exit', x: cx(dx), y: fy(dy), sortY: fy(dy) + 3, ibox: [dx * T, dy * T - 6, 16, 16], label: 'Leave',
    draw(c, x, y) {
      c.fillStyle = '#08070d'; c.fillRect(x - 9, y - 12, 18, 12);
      c.fillStyle = '#7a4a36'; c.fillRect(x - 8, y - 11, 16, 10);
      c.fillStyle = '#ffe08a'; c.fillRect(x + 4, y - 7, 2, 2);
    },
    light: { r: 22, dy: -6, col: 'rgba(200,220,255,0.12)' },
    use: () => G.warp('town', h.x + 2, h.y + 4, 'down'),
  });
}
// something hung on the back wall (drawing, photo): a small frame you can examine
const wallSpot = (id, tx, label, lines, paper = '#e8e2d0') => G.add({
  id, x: cx(tx), y: 42, sortY: 30, ibox: [tx * T - 3, 30, 22, 20], label,
  draw(c, x, y) { c.fillStyle = '#2a1a14'; c.fillRect(x - 7, y - 14, 14, 11); c.fillStyle = paper; c.fillRect(x - 6, y - 13, 12, 9); c.fillStyle = '#6a3a5a'; c.fillRect(x - 3, y - 10, 2, 4); c.fillRect(x + 1, y - 9, 3, 3); },
  use: () => (typeof lines === 'function' ? lines() : G.say(lines)),
});

POP.in_shop = () => {
  houseExit('shop');
  G.add({ id: 'rug', x: 104, y: 112, img: () => PROPS.rug(), sortY: 0 });
  G.add({ id: 'window', x: 152, y: 46, img: () => PROPS.window('night'), sortY: 30, ibox: [142, 32, 22, 18], label: 'Window',
    use: () => G.say(['From here you can see the stall in the plaza. Eli is standing behind it.', 'He is not moving. He is waiting for a customer.']) });
  prop('shelf1', PROPS.shelf(), 56, 66, { bx: 44, by: 52, bw: 24, bh: 14, label: 'Shelf', use: () => G.say(['Jars of buttons, sorted by colour.', 'Every jar is labelled with a date. Every date is today.']) });
  prop('shelf2', PROPS.shelf(), 84, 66, { bx: 72, by: 52, bw: 24, bh: 14, label: 'Shelf', use: () => G.say(['Lamp oil, candles, matches, more candles.', 'A hand-written sign: FOR WHEN THE LIGHTS GO OUT. ~ Underneath, in different ink: THEY WILL.']) });
  prop('counter', PROPS.table(), 150, 104, { bx: 136, by: 92, bw: 28, bh: 12, label: 'Counter', use: () => G.say(F().stage >= 1
    ? ['The ledger on the counter is open.', 'Every customer\'s name has been crossed out. ~ Then written in again. ~ Then crossed out.']
    : ['The ledger on the counter is open.', 'Today\'s only entry: "1 lamp. Paid in snow." ~ Eli has drawn a small smiley face next to it.']) });
  prop('crate', PROPS.cardboard(), 56, 130, { label: 'Crate', use: () => G.say(['A crate marked RETURNS.', 'Inside: a single mitten, a broken compass, and a photograph with the face cut out.']) });
  prop('plant', PROPS.plant(), 180, 132, { label: 'Plant', use: () => G.say(['A plastic plant with a price tag on it. ~ The price has been scratched off.']) });
};

POP.in_anna = () => {
  houseExit('anna');
  G.add({ id: 'window', x: 112, y: 46, img: () => PROPS.window('night'), sortY: 30, ibox: [102, 32, 22, 18], label: 'Window',
    use: () => G.say(['Snow, falling past the glass.', 'Someone has drawn a little face in the frost on the inside. ~ It is the right height for a child.']) });
  prop('bed', PROPS.bed(false), 48, 80, { bx: 40, by: 48, bw: 16, bh: 32, label: 'Small bed', use: async () => {
    const f = F();
    await G.say(f.annaElla
      ? ['A small bed, made very neatly.', 'The stuffed rabbit has been moved to the windowsill. ~ So it can watch for her.']
      : ['A small bed, made very neatly.', 'There is a stuffed rabbit on the pillow. It is facing the door. ~ Waiting.']);
    const r = await G.ask('Something is tucked under the pillow.', ['Look', 'Leave it']);
    if (r !== 0) return;
    await G.say(['A letter, folded into a very small square. Crayon, in big careful letters:', '"DEAR MAMA. WHEN I AM BIG I WILL MAKE YOU BREAKFAST. YOU CAN SLEEP IN. I WILL NOT BURN IT."',
      f.gateOpen ? '"LOVE, ELLA. AGE 6."' : '"LOVE, ____. AGE 6." ~ The name has been scribbled out. Not by a child. By something that pressed very hard.']);
    if (f.gateOpen && once('ellaLetter')) await G.say(['you|...', 'you|I never even met her.', 'you|So why can\'t I stop crying?']);
  } });
  prop('table', PROPS.table(), 112, 100, { bx: 98, by: 88, bw: 28, bh: 12, label: 'Table', use: () => G.say(F().annaElla
    ? ['Both plates have been wiped clean.', 'On the second one, Anna has left a pair of tiny knitted mittens.', 'Ella hated mittens. ~ Anna knitted them anyway. Every winter. One size bigger each time.']
    : ['Two plates on the table.', 'One has crumbs on it. ~ The other is covered in dust. It has been set every day for a very long time.']) });
  G.add({ id: 'drawing', x: cx(4), y: 42, sortY: 30, ibox: [4 * T - 3, 30, 22, 20], label: 'Drawing',
    draw(c, x, y) { c.fillStyle = '#2a1a14'; c.fillRect(x - 7, y - 14, 14, 11); c.fillStyle = '#e8e2d0'; c.fillRect(x - 6, y - 13, 12, 9); c.fillStyle = '#6a3a5a'; c.fillRect(x - 3, y - 10, 2, 4); c.fillStyle = '#e2c040'; c.fillRect(x + 1, y - 9, 3, 3); },
    use: async () => {
      await G.say(['A crayon drawing pinned to the wall: a house, a tall woman, a small girl in a yellow dress.', 'The girl has been erased so hard the paper tore.', 'Along the bottom, in wobbly letters, a name. The first and last letters are rubbed out:', '_  L  L  _']);
      if (!F().readDrawing) { G.setFlag('readDrawing'); G.updateObjective(); if (F().readStone) await G.say(['you|_ L L _. ~ And the memorial stone said E _ _ A.']); }
    } });
  prop('plant', PROPS.plant(), 144, 120, { label: 'Plant', use: () => G.say(['A real plant. Someone still waters it.']) });
};

POP.in_hall = () => {
  houseExit('hall');
  prop('board', PROPS.board(), 216, 66, { label: 'Notice board', use: () => G.say(F().stage >= 1
    ? ['TOWN REGISTER. Fifty-two lines.', 'Most of them are blank. ~ Not erased. Blank. As if nobody was ever written there.', 'You count the chairs. ~ There are fifty-two.']
    : ['MEETING TODAY: WHO ARE WE FORGETTING?', 'Agenda item 1: "Count everyone." ~ Agenda item 2 has been torn off.']) });
  for (const [i, [x, y]] of [[72, 104], [104, 104], [168, 104], [200, 104], [72, 136], [104, 136], [168, 136], [200, 136]].entries())
    prop('bench' + i, PROPS.bench(), x, y, { label: 'Bench', use: () => G.say(i % 3
      ? ['A long wooden bench. Every seat is warm, like everyone only just stood up.']
      : ['Carved into the bench: a name. ~ You read it twice. You cannot keep it in your head.']) });
  prop('lectern', PROPS.table(), 136, 88, { bx: 122, by: 76, bw: 28, bh: 12, label: 'Lectern', use: () => G.say(['A speech on the lectern, in neat handwriting.', '"We are gathered here because someone is missing. ~ If you know who, please raise your hand."', 'The rest of the page is blank.']) });
  prop('lostfound', PROPS.cardboard(), 232, 136, { label: 'Lost & found', use: () => G.say(['A crate labelled LOST & FOUND.', 'Small mittens. A yellow hair ribbon. A scarf with a name sewn into it. A single tiny boot.', 'Nobody has come back for any of them.', 'The name tags are still there. ~ The ink has gone pale, as if it is being forgotten too.']) });
  prop('plantL', PROPS.plant(), 40, 72, { label: 'Plant', use: () => G.say(['A potted fern. Its leaves all point at the door.']) });
  prop('plantR', PROPS.plant(), 232, 72, { label: 'Plant', use: () => G.say(['A potted fern. Its leaves all point at the door.']) });
};

POP.in_miller = () => {
  houseExit('miller');
  G.add({ id: 'rug', x: 104, y: 112, img: () => PROPS.rug(), sortY: 0 });
  G.add({ id: 'window', x: 104, y: 46, img: () => PROPS.window('night'), sortY: 30, ibox: [94, 32, 22, 18], label: 'Window',
    use: () => G.say(['Through the window you can see Gus outside, shovelling the same patch of snow.', 'It keeps falling back.']) });
  prop('bed', PROPS.bed(true), 48, 80, { bx: 40, by: 48, bw: 16, bh: 32, label: 'Bed', use: () => G.say(['An old bed with a patchwork quilt.', 'Forty squares. Each one stitched with a year. ~ The last square is empty.']) });
  prop('shelf', PROPS.shelf(), 164, 66, { bx: 152, by: 52, bw: 24, bh: 14, label: 'Shelf', use: () => G.say(['Paint cans. Dozens of them.', 'Every one is the same shade of green. ~ The colour of the front door.']) });
  prop('table', PROPS.table(), 104, 104, { bx: 90, by: 92, bw: 28, bh: 12, label: 'Table', use: () => G.say(['Two mugs of cocoa.', 'One is still warm. ~ The other has a faded lipstick mark on the rim. It has been poured fresh every morning, and nobody has drunk from it in eleven years.', 'A note in shaky handwriting: "Remember to remember the door colour." ~ It has been underlined so many times the pen went through.']) });
  wallSpot('photo', 9, 'Photo', ['A wedding photo. A young Gus in a borrowed suit, and a woman laughing so hard she has closed her eyes.', 'On the back, in pencil: "Gus & Martha. The green door, our first day."']);
  wallSpot('letter', 3, 'Letter', async () => {
    await G.say(['A letter in a frame, the paper soft from being held.', '"Gus — ~ I know you\'ll start forgetting things after I\'m gone. That\'s alright, love. Everybody does."', '"Paint the door green every spring. ~ Then I\'ll know you still remember me."', '"— Martha"']);
    if (once('readMartha')) await G.say(['you|...', 'you|He told me he can\'t remember what colour the door is.']);
  }, '#f0e8d8');
  prop('plant', PROPS.plant(), 180, 132, { label: 'Plant', use: () => G.say(['A cactus in a chipped pot. It is the only thing in the house that looks new.']) });
};

POP.town = () => {
  const f = F();
  if (f.ending) return populateEndingTown(f.ending);
  if ((f.ch || 0) >= 5) return populateRuinTown();
  const st = f.stage || 0;
  for (const h of HOUSES) {
    if (h.id === 'miller' && f.millerGone) continue;
    house(h);
  }
  // lamps
  [[19, 8], [24, 11], [18, 13], [27, 13], [18, 22], [27, 22], [21, 27], [10, 16], [35, 16], [5, 19], [40, 19]].forEach(([x, y], i) => lamp('lamp' + i, x, y));
  // gate & panel
  G.add({
    id: 'gate', x: 368, y: 30, img: () => PROPS.gate(!!f.gateOpen), solid: !f.gateOpen, bx: 352, by: 0, bw: 32, bh: 30, sortY: 30,
    label: 'Gate', use: () => G.say(f.gateOpen ? ['The gate stands open. The forest is waiting on the other side.'] : ['A heavy iron gate. Locked tight. There is a keypad beside it.']),
  });
  prop('panel', () => PROPS.panel(!!f.gateOpen), cx(24), 2 * T + 14, { label: 'Keypad', use: useGatePanel, light: { r: 18, dy: -10, col: f.gateOpen ? 'rgba(60,200,120,0.2)' : 'rgba(230,50,70,0.2)' } });
  G.add({ id: 'toForest', zone: [22, 0, 23, 1], cond: () => f.gateOpen, enter: () => goForest() });
  // plaza
  prop('board', PROPS.board(), cx(19), 14 * T + 4, { label: 'Noticeboard', use: async () => { if (!G.has('notice')) G.give('notice', true); await G.readDoc('notice'); } });
  prop('well', PROPS.well(), cx(20), 16 * T + 8, { w: 28, h: 10, label: 'Well', emit: 'water', emitRange: 60, use: () => G.say(st >= 2
    ? ['You lean over the well.', 'Something at the bottom is whispering a name. ~ {NAME}.', 'Yours. ~ But it sounds older, like it belonged to someone before you.']
    : ['A stone well. You drop a pebble in.', '...', 'You never hear it land.']) });
  prop('statue', PROPS.statue(), cx(26), 15 * T + 14, { label: 'Statue', use: () => G.say(bump('statue')
    ? ['Was it always standing here?']
    : ['A stone statue of a person. The plaque at its feet has been scratched blank.']) });
  const sp = STATUE_SPOTS[f.statuePos || 0];
  G.ent('statue').x = cx(sp[0]); G.ent('statue').y = sp[1] * T + 14;
  prop('bench1', PROPS.bench(), cx(19) + 4, 20 * T + 12, { w: 26, h: 4 });
  prop('bench2', PROPS.bench(), cx(9) + 4, 11 * T + 12, { w: 26, h: 4 });
  G.add({ id: 'snowman', x: cx(16), y: 20 * T + 14, dir: 'down', img: (e) => PROPS.snowman(e.dir || 'down'), solid: true, w: 12, h: 5, label: 'Snowman', use: () => G.say(bump('snowman') ? ['It is facing you again.', 'You didn\'t see it move.'] : ["One of Benny's snowmen. Its coal eyes seem to follow you around."]) });
  // garden & memorial
  prop('stone', PROPS.stone(), cx(8) + 8, 27 * T + 12, { label: 'Memorial stone', use: async () => {
    await G.say(['A memorial stone, half buried in snow.', '"IN MEMORY OF THE FIRST WE FORGOT."', 'The name underneath has been worn smooth. Only a few letters remain:', 'E  _  _  A']);
    if (!F().readStone) { G.setFlag('readStone'); G.updateObjective(); if (F().readDrawing) await G.say(["you|E _ _ A. ~ And Anna's drawing said _ L L _."]); }
  } });
  prop('mailbox', PROPS.mailbox(), cx(32), 9 * T + 6, { label: 'Mailbox', use: async () => {
    if (!G.has('drawing')) { await G.say(["Anna's mailbox. A child's drawing is pinned to it."]); G.give('drawing', true); }
    await G.readDoc('drawing');
  } });
  // hidden terminal in the corner behind your house
  prop('hterm', PROPS.terminal('other', true), cx(2), 2 * T + 14, { label: '???', emit: 'terminal', emitRange: 60, light: { r: 20, dy: -14, col: 'rgba(60,220,140,0.15)' }, use: async () => {
    await G.terminal(['> unindexed file found', '> owner: R.VALE', '> opening NULL_SPEC.TXT ...']);
    await G.readDoc('h_nullspec', 'terminal');
  } });

  // Eli's stall
  G.add({
    id: 'stall', x: cx(15) + 8, y: 10 * T + 6, solid: true, w: 30, h: 6, sortY: 10 * T + 6, label: 'Talk', use: talkEli,
    draw(c, x, y) {
      c.drawImage(PROPS.table(), x - 15, y - 16);
      c.fillStyle = '#08070d'; c.fillRect(x - 17, y - 38, 34, 8);
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#e8e4d8' : '#c84a4a'; c.fillRect(x - 16 + i * 8, y - 37, 8, 6); }
      c.fillStyle = '#5a3a2e'; c.fillRect(x - 16, y - 31, 2, 16); c.fillRect(x + 14, y - 31, 2, 16);
    },
  });
  npc('eli', st >= 3 ? 'eli' : 'eli', 15.5, 9, { x: cx(15) + 8, y: 9 * T + 14, mode: 'stand', stare: true, stareR: 70, use: talkEli, solid: false, noFace: false });

  // townsfolk
  npc('tom', st >= 2 ? 'tomBlank' : 'tom', 31, 18, { mode: 'pace', roam: 112, speed: 26, freeze: true, stare: st >= 1, use: talkTom, uneasy: st >= 2 });
  npc('benny', 'benny', 34, 27, { mode: 'wander', roam: 28, stare: true, stareR: 40, use: talkBenny });
  npc('anna', 'anna', 31, 10, { mode: 'pace', roam: 40, speed: 14, stare: st >= 1, stareR: 40, use: talkAnna, uneasy: true, glitchy: st >= 2 ? 0.08 : 0 });
  npc('nell', 'nell', 19, 20, { x: cx(19) + 4, y: 20 * T + 11, pose: 'sit', mode: 'stand', stare: true, stareR: 200, use: talkNell, sortY: 20 * T + 13 });
  npc('pim', 'pim', 9, 11, { x: cx(9) + 4, y: 11 * T + 11, pose: 'sit', mode: 'sleep', use: talkPim, sortY: 11 * T + 13 });
  if (!f.millerGone) npc('gus', 'gus', 33, 25, { mode: 'pace', roam: 40, speed: 18, use: talkGus });
  if (f.metMira && !f.gateOpen) npc('mira', 'mira', 20, 4, { mode: 'stand', stare: true, stareR: 120, use: talkMira, uneasy: !!f.miraSecret });
  else if (!f.metMira) npc('mira', 'mira', 20, 4, { mode: 'stand', dir: 'up', use: talkMira });

  // Mira meets you near the gate
  G.add({ id: 'zMira', zone: [17, 2, 28, 8], cond: () => !F().metMira, enter: meetMira });
  // the Miller house is deleted when you come close (after meeting Mira)
  G.add({ id: 'zMiller', zone: [29, 19, 38, 27], cond: () => F().metMira && !F().millerGone, enter: millerScene });
  if (f.millerGone) {
    if (!G.has('fragment1')) pickup('frag1', 'fragment1', cx(34), fy(21), { after: freezeScene });
    G.add({
      id: 'stairs', x: cx(33), y: 23 * T + 2, sortY: 21 * T, ibox: [33 * T, 21 * T, 16, 16], label: 'Go down', light: { r: 18, dy: -8, col: 'rgba(60,255,150,0.18)' },
      draw(c, x, y) { for (let i = 0; i < 4; i++) { c.fillStyle = ['#0f3a24', '#1a5a3a', '#0f3a24', '#05040a'][i]; c.fillRect(x - 7, y - 30 + i * 4, 14, 3); } c.fillStyle = '#3fff9f'; c.fillRect(x - 7, y - 31, 14, 1); },
      use: async () => { if (!once('debugWarned')) { await G.warp('debug', 3, 4, 'down'); return; } const r = await G.ask('Stairs going down, into the green dark. They were not here before.', ['Go down', 'Stay']); if (r === 0) await G.warp('debug', 3, 4, 'down'); },
    });
    G.add({ id: 'brush', x: cx(36) + 2, y: fy(24), sortY: fy(24), ibox: [36 * T - 2, 23 * T, 20, 18], label: 'Paintbrush',
      draw(c, x, y) { c.fillStyle = '#7a5a3a'; c.fillRect(x - 5, y - 3, 8, 2); c.fillStyle = '#c8c8d0'; c.fillRect(x + 3, y - 3, 2, 2); c.fillStyle = '#4a9a5a'; c.fillRect(x + 5, y - 3, 3, 2); },
      use: async () => {
        await G.say(['A paintbrush, lying in the snow where the front door used to be.', 'The bristles are still wet. ~ Green.']);
        if (once('brushSeen')) await G.say(['you|He remembered after all. ~ Right at the end, he remembered.', 'you|...', 'you|Why does that make it worse.']);
      } });
    G.add({ id: 'voidglint', x: cx(34), y: 24 * T, sortY: 19 * T, draw(c, x, y, t) { for (let i = 0; i < 6; i++) if (hash(i, Math.floor(t * 4), 9) < 0.4) { c.fillStyle = '#3fff9f'; c.fillRect(x - 40 + Math.floor(hash(i, 1, Math.floor(t * 4)) * 80), y - 64 + Math.floor(hash(2, i, Math.floor(t * 4)) * 64), 1, 1); } } });
  }
  // the pond is the only open water left
  G.add({ id: 'pondEmit', x: cx(40), y: fy(27), emit: 'water', emitRange: 90 });
};

async function townArrival() {
  await G.scene('town1', async () => {
    await G.chapterCard(2);
    await G.say(['you|A town. ~ Snow, lamps, little houses.', 'you|It feels like somewhere I\'ve been a thousand times. ~ And never.']);
  });
}

async function meetMira() {
  await G.scene('meetMira', async () => {
    const m = G.ent('mira');
    await G.walk(m, m.x + 16, m.y + 8, 30);
    G.faceTo(m, G.player);
    await G.say(['mira|Oh. ~ You\'re awake.', 'mira|Wait... {NAME}? ~ You remember me, don\'t you?', 'mira|...No. Of course you don\'t. ~ Sorry. I wasn\'t sure it would be you, this time.']);
    const r = await G.ask('mira|...', ['Who are you?', '"This time"?']);
    if (r === 0) await G.say(['mira|Mira. ~ I live here. Sort of. On the edges.']);
    else await G.say(['mira|A figure of speech. ~ Don\'t worry about it.', 'mira|I\'m Mira, by the way.']);
    await G.say([
      'mira|Listen, because we don\'t have much time. Something is deleting this world.',
      'mira|We call it the Null. ~ It takes houses. People. Whole days. And afterwards, nobody remembers they were ever here.',
      'mira|But you\'re different. Things stay with you. You can hold on to memories.',
      'mira|There are three memory fragments left. Pieces of whatever this place used to be.',
      'mira|One is here, in town. Whenever something gets deleted, a fragment shakes loose. ~ Something will be deleted soon. I can feel it.',
      'mira|The other two are in the forest, past this gate.',
      'mira|Bring all three to the old hatch in the forest. It leads below. To where the world is kept.',
    ]);
    const r2 = await G.ask('mira|Will you help me?', ['Why can\'t you get them yourself?', 'Okay. I\'ll help.']);
    if (r2 === 0) await G.say(['mira|I can\'t leave the edge of the town. ~ I\'ve tried.', 'mira|I always end up back here. [g]Back here. Back here.', 'mira|...So. Will you?']);
    else await G.say(['mira|Thank you. ~ You always say that. I mean— thank you.']);
    await G.say([
      'mira|The gate is locked. Its password is the name of the first person this town forgot.',
      'mira|Nobody remembers it, of course. ~ But forgetting is never perfect. Ask around.',
    ]);
    G.setFlag('metMira');
    G.flags.stage = Math.max(1, G.flags.stage || 0);
    G.achieve('first_contact');
    m.stare = true; m.stareR = 120;
    G.ent('tom').stare = true;
  });
  G.pendingAutosave = true;
}

async function talkMira() {
  const f = F();
  const n = bump('mira');
  if (!f.metMira) return meetMira();
  if (!G.has('fragment1') && !f.millerGone) return G.say(['mira|A house near the frozen pond feels... thin. Like paper held up to a light.', 'mira|Be there when it goes. Please.']);
  if (!f.gateOpen) {
    const lines = [
      ['mira|The first one they forgot. ~ Someone always remembers a little. A letter. A drawing. A habit.'],
      ['mira|Anna sets two plates every morning. Have you asked her why?'],
      ['mira|There\'s a memorial in the fenced garden, south-west. Stones remember longer than people.'],
    ];
    return G.say(lines[n % lines.length]);
  }
  return G.say(['mira|Go. I\'ll find you at the hatch.']);
}

async function useGatePanel() {
  const f = F();
  if (f.gateOpen) return G.say(['The keypad glows green. ELLA.']);
  if (!f.metMira) return G.say(['A keypad. The screen reads: ENTER NAME.']);
  const v = await G.terminal(['NORTH GATE // TOWN SECURITY', 'ENTER THE NAME OF THE FIRST RESIDENT THIS TOWN FORGOT.'], { input: true, prompt: 'NAME>' });
  if (v === null || v === undefined) return;
  if (v.trim().toUpperCase() === 'ELLA') {
    audio.sfx('unlock');
    audio.sfx('chime');
    G.setFlag('gateOpen');
    G.ent('gate').solid = false;
    toast('PUZZLE SOLVED — The Forgotten Password', 'ach');
    await G.scene('gateOpen', async () => {
      const m = G.ent('mira');
      if (m) { G.faceTo(m, G.player); await G.say(['mira|Ella. ~ ...', 'mira|I\'d forgotten too.', 'mira|Go on. The forest doesn\'t like waiting.']); }
    });
    G.pendingAutosave = true;
  } else {
    audio.sfx('error');
    G.glitch(0.15, 0.3);
    f.gateFails = (f.gateFails || 0) + 1;
    await G.terminal(['ACCESS DENIED.', `"${v.toUpperCase().slice(0, 16)}" IS NOT A NAME THIS TOWN REMEMBERS FORGETTING.`]);
    // hints get stronger with every wrong answer
    const n = f.gateFails;
    if (n === 1) await G.say(['you|The first one they forgot... ~ Someone must remember a piece of it.']);
    else if (n === 2) await G.say([f.readStone ? 'you|The memorial stone said E _ _ A. ~ Four letters.' : 'you|Mira said stones remember longer than people. ~ The memorial garden, south-west.']);
    else if (n === 3) await G.say([f.readDrawing ? "you|E _ _ A on the stone. _ L L _ on Anna's drawing." : "you|Anna sets two plates every morning. ~ Her house is north-east. Maybe there's something inside."]);
    else await G.say(['you|E... ~ L... ~ L... ~ A.']);
  }
}

async function goForest() {
  await G.warp('forest', 23, 37, 'up');
  if (once('forestArrived')) await G.scene('forest1', async () => {
    await G.chapterCard(3);
    await G.say(['you|The snow stops at the treeline. ~ Everything here is the wrong color.']);
  });
}

// ---- the Miller house disappears
async function millerScene() {
  await G.scene('miller', async () => {
    const gus = G.ent('gus');
    const hs = G.ent('house_miller');
    gus.walkTo = null;
    G.faceTo(gus, G.player);
    G.faceTo(G.player, gus);
    await G.say(['gus|Ah. The new face. Name\'s Gus. Gus Miller.', 'gus|This here\'s my house. Forty years I\'ve lived in it. Built it with my own—']);
    audio.sfx('glitch');
    G.glitch(0.6, 0.8);
    G.shake(3, 0.6);
    G.musicLock = true;
    audio.duck(0, 0.2);
    hs.vanish = 0.2;
    await G.tween(hs, 'vanish', 1, 1.6);
    hs.hidden = true;
    G.ent('door_miller').hidden = true;
    G.flags.millerGone = true;
    G.groundExtra = 'miller';
    await G.say(['gus|—my own hands. ~ Hm. Did you hear something?', 'gus|Funny. I can\'t remember what color the door was. I painted it every spring. Every spring. Every spr[g]—']);
    gus.glitchy = 0.9;
    audio.sfx('powerdown');
    await G.tween(gus, 'alpha', 0, 1.2);
    G.remove('gus');
    await G.wait(1.2);
    await G.say(['...', 'The house is gone. ~ Not destroyed. Gone. As if the snow forgot to fall where it used to stand.', 'Where it stood, something small is glowing.']);
    G.flags.stage = 2;
    G.musicLock = false;
    audio.duck(1, 1);
    G.playMapMusic();
    audio.ambience(G.hooks.ambience('town'));
    audio.corrupt = 0.24;
  });
  G.loadMapKeepPlayer();
  G.updateObjective();
}

// all NPCs freeze and turn to stare after you take the first fragment
async function freezeScene() {
  await G.scene('freeze', async () => {
    G.musicLock = true;
    audio.duck(0, 0.1);
    audio.ambience([]);
    const saved = G.ents.filter((e) => e.npc).map((e) => [e, e.stare, e.stareR, e.mode]);
    for (const [e] of saved) { e.mode = 'stand'; e.stare = true; e.stareR = 9999; e.target = null; }
    G.freezeWeather = true;
    await G.wait(1.4);
    await G.say(['Everything stops.', 'The snow hangs in the air.', 'Every person in town has turned to look at you.']);
    const n = nullEnt({ id: 'nullFreeze', x: cx(29), y: fy(19), state: 'idle', lethal: false, alpha: 0 });
    audio.sfx('static', { dur: 1.4 });
    await G.tween(n, 'alpha', 1, 0.8);
    await G.wait(0.6);
    await G.say(['null|> FRAGMENT REMOVED FROM CONTAINER.', 'null|> PUT IT BACK.']);
    G.glitch(0.5, 0.9);
    audio.sfx('glitch');
    G.remove('nullFreeze');
    await G.wait(0.8);
    for (const [e, s, r, m] of saved) { e.stare = s; e.stareR = r; e.mode = m; }
    G.freezeWeather = false;
    G.musicLock = false;
    audio.duck(1, 1.5);
    audio.ambience(G.hooks.ambience('town'));
    G.playMapMusic();
    await G.say(['you|...They were all looking at me.', 'you|And that thing. ~ That was the Null.']);
  });
  G.pendingAutosave = true;
}

// ---- townsfolk
async function talkEli() {
  const f = F();
  const eli = G.ent('eli');
  if (eli) G.faceTo(eli, G.player);
  if (!f.metEli) {
    f.metEli = true;
    await G.say(['eli|Oh! A customer! Welcome, welcome. Eli\'s Everything Stall.', 'eli|If I don\'t have it, you never needed it.', 'eli|You must be... new. ~ Yes. New. Nobody is ever new around here. Ha! Small-town joke.']);
  }
  for (;;) {
    const opts = ['What is this place?', 'Anything for sale?'];
    if (f.metMira && !f.gateOpen) opts.push('The gate password...');
    if (f.metMira) opts.push('About Mira...');
    opts.push('Have we met before?');
    if (f.lore?.h_deleted || f.lore?.h_nullspec || G.has('photo')) opts.push('I found something strange.');
    opts.push('Bye.');
    const r = await G.ask('eli|What can I do for you?', opts);
    const pick = opts[r];
    if (pick === 'Bye.') return G.say([(f.stage || 0) >= 2 ? 'eli|Come back soon! ~ Come back at all.' : 'eli|Business as usual! Always business as usual!']);
    if (pick === 'What is this place?') await G.say(['eli|Just a quiet little town. Snow, lamps, neighbors. Nothing ever changes!', 'eli|Well. ~ Things disappear sometimes. But nothing CHANGES. Big difference.']);
    if (pick === 'Anything for sale?') {
      f.sale = (f.sale || 0) + 1;
      if (f.sale === 1) await G.say(['eli|For sale? Oh, everything! Look at all this...', 'The stall is empty.', 'eli|...stock is a little low today.']);
      else if (f.sale === 2) await G.say(['eli|You\'re persistent. I like that. ~ You were persistent last time too.', 'eli|...I mean. Nothing. Nothing for sale.']);
      else if (!G.has('photo')) {
        await G.say(['eli|Fine. FINE. There\'s one thing.', 'He reaches under the counter and pulls out a warped photograph.', 'eli|It\'s the only thing in this stall worth anything. I don\'t know why I kept it. ~ Take it. It\'s yours more than mine.']);
        G.give('photo', true);
        await G.readDoc('h_photo');
      } else await G.say(['eli|That was the last thing I had. ~ I feel lighter. Is that bad?']);
    }
    if (pick === 'The gate password...') await G.say(['eli|The first one we forgot? Nobody can remember. That\'s the point of forgetting.', 'eli|Although... ~ Anna had a little girl, once. I— no. No, Anna never had children.', 'eli|Go and look at the stone in the fenced garden. ~ And don\'t tell Anna I said anything.']);
    if (pick === 'About Mira...') await G.say(f.miraSecret
      ? ['eli|You know now, don\'t you. ~ What she is.', 'eli|She\'s not bad. She\'s just... the oldest thing here. Older things get hungry.']
      : ['eli|The girl in white? She\'s been here longer than the snow. Longer than me.', 'eli|She never buys anything either. ~ She just watches you. Every time.']);
    if (pick === 'Have we met before?') await G.say([
      'eli|Before? No, no. First time. Always first time.', '...',
      'eli|You came by yesterday. And the day before. You always ask what I have for sale. I always smile.',
      'eli|I counted, for a while. I wrote it on my receipt roll. ~ The roll ran out at four thousand.',
    ]);
    if (pick === 'I found something strange.') await G.say(['eli|I can tell. You look... less like a save file today.', 'eli|Keep looking. Whatever you find, it\'s more than the rest of us get to keep.']);
  }
}

async function talkTom() {
  const f = F();
  const n = bump('tom');
  const L = (f.stage || 0) >= 2 ? 'tomB' : 'tom';
  if (n >= 4 && (f.stage || 0) >= 2) return G.say([`${L}|Lovely weather! Snow's good for the soul.`, '...', `${L}|Please. ~ I can't stop saying it. Please.`]);
  if ((f.stage || 0) >= 2) return G.say([`${L}|Lovely weather! Snow's good for the soul. Lovely weather! Snow's good for the soul. Lovely weath—`]);
  return G.say([`${L}|Lovely weather! Snow's good for the soul.`]);
}

async function talkBenny() {
  const f = F();
  const n = bump('benny');
  if (n === 0) return G.say(['benny|Whoa. You\'re new! ~ Nobody\'s new. I\'ve never seen a new person.', 'benny|I\'ve seen Tom like a MILLION times.']);
  if (f.millerGone && once('bennyMiller')) return G.say(['benny|Mister Gus\'s house was right there. ~ Wasn\'t it?', 'benny|I\'m gonna build a snowman where it was. So something\'s there.']);
  if (f.metMira && once('bennyMira')) return G.say(['benny|The lady in white by the gate told me not to talk to you.', 'benny|I\'m talking to you anyway. ~ Don\'t tell.']);
  if (f.gateOpen && once('bennyForest')) return G.say(['benny|You opened the GATE? Nobody goes in the forest. There\'s a kid in there.', 'benny|A blue kid. He waves at me sometimes. From really far away.']);
  return G.say(['benny|My snowman by the plaza is my best one. Sometimes it turns around by itself.', 'benny|That\'s normal. ~ Right?']);
}

async function talkAnna() {
  const f = F();
  const n = bump('anna');
  if (f.gateOpen && once('annaElla')) {
    const a = G.ent('anna');
    a.look = 'annaFace';
    a.glitchy = 0;
    audio.duck(0.2, 0.5);
    await G.say(['annaF|...', 'annaF|Ella.', 'annaF|Her name was Ella. ~ She had a yellow dress and she hated mittens.', 'annaF|Why are you crying? ~ Oh. That\'s me.']);
    await G.wait(0.4);
    G.glitch(0.3, 0.5);
    a.look = 'anna';
    audio.duck(1, 1);
    return G.say(['anna|...Have you seen her? Small. About this tall.', 'anna|I don\'t remember what I\'m looking for.']);
  }
  if (n === 0) await G.say(['anna|Have you seen her? ~ Small. About this tall. She has... she had...', 'anna|I don\'t remember what I\'m looking for. But I know I\'m supposed to be looking.']);
  if (f.metMira && !f.gateOpen) {
    const r = await G.ask('anna|Every morning I set two plates. One of them is always clean.', ['Do you remember a name?', 'I\'m sorry.']);
    if (r === 0) return G.say(['anna|A name. ~ There\'s a name I say in my sleep.', 'anna|Four letters. Two of the same letter in the middle, holding hands. ~ Like we used to.']);
    return G.say(['anna|Don\'t be. I don\'t remember enough to be sad. ~ That\'s the worst part.']);
  }
  if (n === 0) return;
  return G.say(['anna|Every morning I set two plates.', 'anna|I eat from one. The other one is always clean.']);
}

async function talkNell() {
  const f = F();
  const n = bump('nell');
  const L = [
    ['nell|Sit a while, dear. ~ We used to be sixty-one in this town. I knitted a scarf for every one of them.', 'nell|I\'ve only nine scarves left. I can\'t remember who the others were for.'],
    ['nell|My mother used to sing an old rhyme.', 'nell|"Sun to wake you, moon to keep you, star to lead you home." ~ Or someone sang it. Someone did.'],
    ['nell|You have your grandmother\'s eyes. ~ No. That isn\'t right. You don\'t have a grandmother.', 'nell|You don\'t have anybody, do you? ~ Oh, love.'],
    ['nell|The lamps flicker more these days. Things that flicker are trying to stay.'],
  ];
  if (f.millerGone && once('nellGus')) return G.say(['nell|Gus Miller. ~ I knitted him a green scarf.', 'nell|Who did I knit a green scarf for?']);
  return G.say(L[n % L.length]);
}

async function talkPim() {
  const f = F();
  const n = bump('pim');
  const pim = G.ent('pim');
  if ((f.stage || 0) >= 2 && once('pimAwake')) {
    pim.awake = true;
    pim.look = 'pimAwake';
    G.glitch(0.15, 0.3);
    audio.duck(0, 0.1);
    await G.say(['He opens his eyes and looks straight at you.', 'pim|Don\'t let her have it.', 'pim|...', 'His eyes close again.']);
    pim.awake = false;
    pim.look = 'pim';
    audio.duck(1, 1);
    return;
  }
  return G.say([['pim|Mmh... five more minutes...'], ['pim|...five more restarts...'], ['He\'s fast asleep. He is smiling.']][Math.min(n, 2)]);
}

async function talkGus() {
  const n = bump('gus');
  const L = [
    ['gus|Mornin\'. Shoveling snow. It always comes back. ~ So do I.'],
    ['gus|My Martha used to bring me cocoa out here. ~ Stood right where you\'re standing. Told me I\'d missed a spot.', 'gus|I always had. ~ I think I missed them on purpose.'],
    ['gus|She\'s been gone eleven winters now.', 'gus|I still make two cups in the morning. ~ Habit. ~ Don\'t tell anyone.'],
    ['gus|You go on. ~ I\'ve got a door to paint come spring.'],
  ];
  return G.say(L[Math.min(n, L.length - 1)]);
}

// ================================================================ DEBUG ROOM (hidden, under the deleted house)
POP.debug = () => {
  G.add({
    id: 'stairsUp', x: cx(2), y: 3 * T + 14, ibox: [2 * T, 3 * T - 4, 16, 18], label: 'Go up', sortY: 3 * T,
    draw(c, x, y) { for (let i = 0; i < 3; i++) { c.fillStyle = '#1a5a3a'; c.fillRect(x - 7, y - 16 + i * 5, 14, 3); } },
    use: () => G.warp('town', 33, 24, 'down'),
  });
  prop('dterm', PROPS.terminal('other', true), cx(7), 3 * T + 14, { label: 'Terminal', emit: 'terminal', light: { r: 26, dy: -14, col: 'rgba(60,255,150,0.2)' }, use: async () => {
    await G.terminal(['> /trash/build_0.1/companion/', '> 1 file. opening.']);
    await G.readDoc('h_deleted', 'terminal');
  } });
  npc('ghost', 'mira', 6, 6, { mode: 'stand', dir: 'down', alpha: 0.45, glitchy: 0.15, label: '???', use: async () => {
    const lines = ['mira|Hey. You\'re finally awake. I kept the fire going.', 'mira|Wherever you go, I\'m right behind you. That\'s literally my job.', 'mira|Promise me you won\'t play alone.'];
    await G.say([lines[bump('ghost') % 3], 'She doesn\'t look at you. She is talking to someone who isn\'t here anymore.']);
  } });
  if (!G.has('lost1')) pickup('lost1p', 'lost1', cx(9), fy(6), { img: PROPS.fragment() });
};

// ================================================================ FOREST (chapter 3)
const TERM = { sun: [24, 4], moon: [17, 8], star: [31, 8] };
POP.forest = () => {
  const f = F();
  G.add({ id: 'toTown', zone: [22, 39, 25, 39], enter: () => G.warp('town', 22, 3, 'down') });
  if (f.forestNull) spawnForestNull();
  else G.add({ id: 'zSight', zone: [21, 28, 26, 31], enter: forestSighting });
  // terminal grove
  for (const [sym, [tx, ty]] of Object.entries(TERM)) {
    const t = prop('term_' + sym, () => PROPS.terminal(sym, !!(f.termSolved || (f.seq || []).includes(sym))), cx(tx), ty * T + 14, {
      label: 'Memory terminal', emit: 'terminal', emitRange: 70, use: () => useTerminal(sym),
      light: () => ({ r: 22, dy: -14, col: (f.termSolved || (f.seq || []).includes(sym)) ? 'rgba(120,255,180,0.22)' : 'rgba(80,90,140,0.1)' }),
    });
    t.sym = sym;
  }
  prop('bigtree', PROPS.bigtree(), cx(19), 5 * T + 14, { w: 12, h: 6, label: 'Old tree', use: async () => {
    if (!G.has('carving')) { await G.say(['Deep letters are carved into the bark.']); G.give('carving', true); }
    await G.readDoc('carving');
  } });
  if (!G.has('printout')) G.add({ id: 'printout', x: cx(28), y: fy(10), img: PROPS.printout(), label: 'Paper', use: async () => {
    G.remove('printout'); G.give('printout', true);
    await G.readDoc('printout');
    await G.say(['you|MIRA.SAV. ~ A copy of me?']);
  } });
  // hatch
  G.add({
    id: 'hatch', x: cx(23) + 8, y: 9 * T + 14, img: () => PROPS.hatch(!!f.hatchOpen), solid: false, sortY: 8 * T, label: 'Hatch',
    ibox: [23 * T - 2, 8 * T - 2, 36, 36], light: { r: 30, dy: -10, col: 'rgba(140,110,230,0.16)' },
    use: useHatch,
  });
  // shrine & second fragment
  prop('shrine', PROPS.shrine(), cx(7), 6 * T + 14, { label: 'Shrine', light: { r: 26, dy: -12, col: 'rgba(140,80,230,0.2)' }, use: () => G.say(['A tiny shrine. Someone has left offerings: a button, a crayon, a blue thread.']) });
  if (!G.has('fragment2')) pickup('frag2', 'fragment2', cx(7), fy(8), { after: () => G.say(['As you lift it, you hear a girl\'s voice, very close to your ear:', 'miraG|not yet. ~ not yet.']) });
  // Unit 07
  if (!f.unit07Gone) {
    npc('unit07', 'unit07', 7, 22, { mode: f.unit07Helped ? 'wander' : 'stand', roam: 18, stare: true, stareR: 70, use: talkUnit07, label: 'Talk', mark: f.metUnit07 && !f.unit07Helped && G.has('musicbox') ? '!' : null });
  }
  prop('cardboard', PROPS.cardboard(), cx(5), 20 * T + 14, { label: 'Cardboard box', use: async () => {
    await G.say(['A cardboard box lined with a blue blanket. Someone small sleeps here.', 'Tucked inside: an old tablet, still glowing.']);
    await G.readDoc('h_unit07', 'terminal');
  } });
  // the music box
  if (!G.has('musicbox') && !f.unit07Helped) G.add({ id: 'mbox', x: cx(41), y: fy(11), img: PROPS.musicbox(), sparkle: true, label: 'Music box', light: { r: 20, dy: -4, col: 'rgba(230,120,180,0.2)' }, use: takeMusicBox });
  // hidden clearing
  prop('msgrock', PROPS.rock(), cx(43), 27 * T + 14, { label: 'Rock', use: async () => {
    await G.say(['Something is scratched into the rock.']);
    await G.readDoc('h_rock');
  } });
  if (!G.has('lost2')) pickup('lost2p', 'lost2', cx(45), fy(28));
};

function spawnForestNull() {
  return nullEnt({
    x: cx(24), y: fy(22), patrol: [[16, 24], [24, 19], [32, 24], [24, 28]], speedP: 30, speedC: 62,
    onLost: () => { G.achieve('run'); toast('It lost you.', 'hint', 2500); },
  });
}

async function forestSighting() {
  await G.scene('nullSight', async () => {
    G.flags.forestNull = true;
    G.musicLock = true;
    audio.duck(0, 0.3);
    const n = nullEnt({ id: 'nullSight', x: cx(24), y: fy(23), state: 'idle', lethal: false, alpha: 0 });
    await G.panTo(cx(24), fy(23) - 20, 1.6);
    audio.sfx('static', { dur: 1.2 });
    await G.tween(n, 'alpha', 1, 1);
    await G.wait(0.8);
    await G.say(['null|> PROCESS: NULL', 'null|> STATUS: ACTIVE', 'null|> YOU SHOULD NOT BE AWAKE.', 'null|> YOU SHOULD NOT BE HERE, {NAMEU}.']);
    G.glitch(0.4, 0.8);
    audio.sfx('glitch');
    G.remove('nullSight');
    await G.camBack(1);
    await G.say(['you|It\'s walking through the hollow. ~ I need to stay out of its sight.', 'Tall grass will hide you. Stand still if it comes close.']);
    G.musicLock = false;
    audio.duck(1, 1);
  });
  if (!G.ent('null')) spawnForestNull();
  G.setCheckpoint(23, 31, 'up');
  G.pendingAutosave = true;
}

async function useTerminal(sym) {
  const f = F();
  if (f.termSolved) return G.say(['The terminal hums quietly. Its work is done.']);
  if ((f.seq || []).includes(sym)) return G.say(['This one is already awake. Its symbol glows.']);
  const r = await G.ask(`A memory terminal. A ${sym.toUpperCase()} glows faintly on its screen.`, ['Activate it', 'Leave it']);
  if (r !== 0) return;
  f.seq = [...(f.seq || []), sym];
  const order = ['sun', 'moon', 'star'];
  const ok = f.seq.every((s, i) => s === order[i]);
  if (!ok) {
    f.seq = [];
    audio.sfx('error');
    audio.sfx('alarm');
    G.glitch(0.5, 0.8);
    G.shake(3, 0.5);
    await G.terminal(['> SEQUENCE ERROR.', '> MEMORY ORDER CORRUPTED. RESETTING.'], { red: true });
    await G.say([G.has('carving') ? 'you|The tree said the order. ~ Sun, then moon, then star.' : 'you|Wrong order. ~ Something carved on the old tree might say the right one.']);
    return;
  }
  audio.sfx('term');
  audio.sfx('select');
  if (f.seq.length < 3) return G.say([`The ${sym} lights up. ${3 - f.seq.length} more to go.`]);
  f.termSolved = true;
  audio.sfx('chime');
  toast('PUZZLE SOLVED — The Memory Terminals', 'ach');
  await G.scene('termSolved', async () => {
    await G.panTo(cx(24), fy(9), 1);
    G.flash(0.4);
    await G.say(['All three terminals flare white.', 'Light gathers above the hatch and hardens into a shard.']);
    await G.camBack(0.8);
  });
  G.give('fragment3');
  G.pendingAutosave = true;
}

async function takeMusicBox() {
  G.remove('mbox');
  G.give('musicbox');
  audio.sfx('musicbox');
  G.setCheckpoint(39, 18, 'down');
  await G.scene('mboxChase', async () => {
    await G.say(['A little pink music box. It starts playing on its own.', 'The sound carries. ~ Far.']);
    let n = G.ent('null');
    if (!n) n = spawnForestNull();
    n.x = cx(37); n.y = fy(20);
    audio.sfx('detect');
    G.shake(4, 0.6);
    await G.say(['null|> FOUND YOU.', 'you|Run!']);
  });
  const n = G.ent('null');
  if (n) G.nullDetect(n, 3);
}

async function talkUnit07() {
  const f = F();
  const u = G.ent('unit07');
  if (!f.metUnit07) {
    await G.scene('unit07', async () => {
      await G.say([
        'unit07|! ~ Oh. Oh no. Are you the Null?', 'unit07|...No. You have a face.',
        'unit07|Hi. Hello. Press E to talk! ~ ...sorry. That\'s what I used to say. To new players. It was my job.',
        'unit07|I\'m Unit 07. I was the tutorial. I taught people how to walk and how to open doors and how to press E.',
        'unit07|Then they took the tutorial out of the game. Everyone in my build got deleted. ~ I hid in here.',
        'unit07|I\'m not supposed to exist anymore. So the Null is looking for me. ~ It\'s very patient.',
      ]);
      const r = await G.ask('unit07|...', ['Can I help you?', 'Why are you telling me all this?']);
      if (r === 1) await G.say(['unit07|Because you\'re the first person who looked at me instead of through me.']);
      await G.say([
        'unit07|I lost my music box when I ran. It\'s in the clearing to the east, past the big hollow.',
        'unit07|It plays a song. ~ It\'s the only thing I have that\'s mine.',
        'unit07|Tip! If you stand in tall grass, the Null can\'t see you. Unless it\'s really close. Then don\'t move.',
        'unit07|...Sorry. Old habit.',
      ]);
    });
    G.setFlag('metUnit07');
    u.mark = null;
    return;
  }
  if (G.has('musicbox')) {
    await G.scene('mercy', async () => {
      await G.say(['unit07|You got it. You actually— ~ nobody ever comes back for me.']);
      audio.duck(0.15, 0.5);
      audio.sfx('musicbox');
      await G.wait(2.4);
      await G.say([
        'unit07|Sun to wake you... moon to keep you... star to lead you home.',
        'unit07|The lady in white sang it too. She came here before you. Lots of times. Before every you.',
        'unit07|She told me to forget her face. ~ I\'m a tutorial. I don\'t forget things. I\'m just not allowed to say them.',
      ]);
      const r = await G.ask('unit07|...', ['What lady in white?', 'Come with me.']);
      if (r === 0) await G.say(['unit07|She looks like Mira. ~ She IS Mira. She holds your hand while you\'re loading.', 'unit07|She whispers "not yet, not yet." ~ I don\'t know what she\'s waiting for.']);
      else await G.say(['unit07|I can\'t. If I leave the forest, the Null finds me.', 'unit07|But if you ever find a way to make all this stop... ~ any way... come back for me?']);
      await G.say(['unit07|Here, I— ~ no, wait, it\'s mine.', 'unit07|I\'ll just remember you instead. That\'s better. ~ Nobody here remembers anybody.']);
      audio.duck(1, 1.5);
    });
    G.take('musicbox');
    G.setFlag('unit07Helped');
    G.achieve('mercy');
    u.mode = 'wander';
    G.pendingAutosave = true;
    return;
  }
  if (f.unit07Helped) {
    const L = [
      ['unit07|Tip! The terminals remember the order things happen in. ~ Sun, moon, star.'],
      ['unit07|When you go down the hatch... don\'t believe everything. Believe most things.'],
      ['unit07|I\'m practicing remembering you. You\'re easy. You\'re the one who came back.'],
    ];
    return G.say(L[bump('unit07') % L.length]);
  }
  return G.say(['unit07|The music box is in the east clearing. ~ Please be careful. It\'s faster when it\'s angry.']);
}

async function useHatch() {
  const f = F();
  if (f.hatchOpen) {
    const r = await G.ask('The hatch is open. A ladder leads down into the dark.', ['Climb down', 'Not yet']);
    if (r === 0) await goFacility();
    return;
  }
  const n = frags();
  if (n < 3) return G.say([`A metal hatch. Three slots in its lid, shaped like shards. ${n} of them glow.`, n === 2 ? 'One more.' : 'You need all three fragments.']);
  await hatchScene();
}

async function hatchScene() {
  await G.scene('hatch', async () => {
    const p = G.player;
    const m = npc('miraF', 'mira', 22, 11, { mode: 'stand', alpha: 0, stare: true });
    audio.sfx('whoosh');
    await G.tween(m, 'alpha', 1, 1.2);
    G.faceTo(p, m);
    await G.say(['mira|You found them. All three. ~ I knew you would. You always—']);
    m.look = 'miraGlitch';
    G.glitch(0.6, 0.9);
    audio.sfx('glitch');
    await G.say(['miraG|Y0U AL\\WAYS D0.']);
    m.look = 'mira';
    await G.say(['mira|...Sorry. The forest gets into everything. ~ Into me, too.']);
    const r = await G.ask('mira|...', ['You said you couldn\'t leave the town.', 'Your eyes just changed.']);
    if (r === 0) await G.say(['mira|I can\'t. ~ I didn\'t. I\'m not really here.', 'mira|Don\'t look at me too closely, {NAME}.']);
    else await G.say(['mira|Did they? ~ It happens when I\'m far from where I\'m supposed to be.']);
    await G.say(['mira|Down there is the place that keeps this world. If there\'s a way to save it, it\'s below.', 'mira|Whatever you read down there... ~ whatever they say about me...']);
    const r2 = await G.ask('mira|Will you still help me?', ['I\'ll help you.', 'I don\'t know yet.']);
    F().promisedMira = r2 === 0;
    if (r2 === 0) await G.say(['mira|...Thank you. ~ Go on. I\'ll be right behind you.', 'mira|[g]That\'s literally my job.']);
    else await G.say(['mira|That\'s fair. ~ That\'s more honest than last time.', 'mira|Go on. I\'ll be right behind you.']);
    await G.tween(m, 'alpha', 0, 1);
    G.remove('miraF');
    audio.sfx('unlock');
    audio.sfx('door');
    G.shake(2, 0.5);
    await G.say(['You press the three fragments into the lid. They sink in like keys.', 'The hatch grinds open.']);
  });
  G.setFlag('hatchOpen');
  G.pendingAutosave = true;
}

async function goFacility() {
  await G.warp('facility', 5, 4, 'down');
  if (once('facilityArrived')) {
    await G.scene('facility1', async () => {
      await G.chapterCard(4);
      await G.say(['you|Servers. Cables. Humming. ~ This is underneath everything.']);
    });
  }
}

// ================================================================ FACILITY (chapter 4)
POP.facility = () => {
  const f = F();
  G.add({
    id: 'ladder', x: cx(5), y: 3 * T + 4, img: PROPS.ladder(), sortY: 2 * T, ibox: [5 * T - 2, 2 * T, 20, 26], label: 'Ladder',
    use: async () => { const r = await G.ask('The ladder leads back up to the forest.', ['Climb up', 'Stay']); if (r === 0) await G.warp('forest', 24, 10, 'down'); },
  });
  prop('eterm', PROPS.terminal('other', true), cx(8), 3 * T + 14, { label: 'Terminal', emit: 'terminal', light: { r: 22, dy: -14, col: 'rgba(60,220,140,0.15)' }, use: () => G.terminal([
    'SAVE SERVICES — FACILITY B', 'BUILD 0.4.0.4', 'STATUS: ABANDONED', 'STAFF ON SITE: 0', 'ACTIVE SAVES: 1',
    '> THE SAVE MANAGER IS IN THE SERVER HALL.',
  ]) });
  // server hall
  prop('savemgr', PROPS.terminal('other', true), cx(14), 3 * T + 14, { label: 'Save manager', emit: 'terminal', light: { r: 24, dy: -14, col: 'rgba(60,220,140,0.18)' }, use: useSaveManager });
  G.add({ id: 'rack26', x: cx(26), y: 6 * T, ibox: [26 * T, 5 * T - 6, 16, 22], label: 'Server rack', use: async () => {
    if (G.has('origin_a')) return G.say(['The rack has stopped flickering.']);
    if (!F().truth) return G.say(['One rack keeps flickering out of sync with the others. Its drive bay is warm.']);
    await G.say(['RACK 26. The faulty one. ~ You pry open the drive bay.', 'Inside, a single chip is still blinking.']);
    G.give('origin_a');
    await G.readDoc('origin_a', 'terminal');
    checkOrigins();
  } });
  for (let x = 15; x <= 30; x += 3) G.add({ id: 'fan' + x, x: cx(x), y: fy(6), emit: 'fan', emitRange: 90 });
  // corridor: the Null at the end of the hallway
  if (!f.hallSeen) G.add({ id: 'zHall', zone: [2, 12, 43, 13], enter: hallSighting });
  if (G.has('rootkey') && !f.miraRevealed) G.add({ id: 'zReveal', zone: [2, 12, 43, 13], enter: miraReveal });
  // office
  const desk = (id, tx, ty, label, fn) => spot(id, tx, ty, 2, 1, label, fn);
  desk('log1', 3, 19, 'Desk', () => readDesk('log1', 'A sticky note on the monitor:'));
  desk('log2', 8, 19, 'Desk', () => readDesk('log2', 'A printed page under a coffee cup:'));
  desk('log3', 3, 24, 'Desk', () => readDesk('log3', 'The screen is still on:'));
  prop('trash', PROPS.trash(), cx(10), 20 * T + 14, { label: 'Bin', use: async () => {
    if (G.has('origin_c')) return G.say(['Empty coffee cups. Nothing else.']);
    await G.say(['A bin full of coffee cups and crumpled paper.', 'At the bottom: a small backup chip. Someone threw it away without breaking it.']);
    G.give('origin_c');
    await G.readDoc('origin_c', 'terminal');
    checkOrigins();
  } });
  // lockers
  const lockerText = {
    1: ['Locker 1. A lanyard: "SAM — QA". Nothing else.'],
    2: ['Locker 2. A grey-blue hoodie. ~ Exactly like yours. Exactly.'],
    3: ['Locker 3. A white hair ribbon, folded very neatly.'],
    5: ['Locker 5 is taped shut. "DO NOT OPEN — R." ~ You don\'t.'],
    6: ['Locker 6. Empty.'],
    7: ['Locker 7. Photographs of the town. Every house is circled in red marker. Some are crossed out.'],
  };
  for (let n = 1; n <= 7; n++) {
    spot('locker' + n, LOCKERS[n - 1], 17, 1, 1, n === 4 ? 'Locker 4' : 'Locker', async () => {
      if (n !== 4) return G.say(lockerText[n]);
      if (F().locker4) return G.say(['Locker 4 is open and empty now.']);
      const v = await G.terminal(['LOCKER 4 — ROOT ACCESS STORAGE', 'ENTER 4-DIGIT CODE'], { input: true, prompt: 'CODE>' });
      if (v === null || v === undefined) return;
      if (v.replace(/\D/g, '') === '0404') {
        audio.sfx('unlock');
        F().locker4 = true;
        toast('PUZZLE SOLVED — The Locker Code', 'ach');
        await G.say(['The lock clicks. Inside, on a hook: a key card marked ROOT.']);
        G.give('rootkey');
        G.add({ id: 'zReveal', zone: [2, 12, 43, 13], enter: miraReveal });
        G.pendingAutosave = true;
      } else {
        audio.sfx('error');
        await G.terminal(['INCORRECT CODE.'], { red: true });
        const n = (F().lockerFails = (F().lockerFails || 0) + 1);
        await G.say([n === 1 ? 'you|Four digits. ~ What number does this whole place keep showing me?' : n === 2 ? 'you|Error 404. Page not found. ~ Everything here is 404.' : 'you|Zero, four, zero, four.']);
      }
    });
  }
  G.add({ id: 'note', x: cx(20), y: fy(25), img: PROPS.printout(), label: 'Note', use: () => G.say(['A crumpled note:', '"R.V. keeps sneaking off behind the loose panel in the admin office. What is back there?? — S."']) });
  // admin
  spot('admin', 29, 18, 2, 1, 'Admin terminal', useAdmin, { emit: 'terminal' });
  spot('recycle', 26, 24, 2, 1, 'Terminal', async () => {
    await G.terminal(['RECYCLE BIN — 1 ITEM', '> ORIGIN_B.DAT (deleted by R.VALE)', '> RESTORING...']);
    if (!G.has('origin_b')) { G.give('origin_b'); await G.readDoc('origin_b', 'terminal'); checkOrigins(); }
    else await G.say(['The recycle bin is empty now.']);
  });
  G.add({ id: 'recycleLight', x: cx(26) + 8, y: fy(24), light: { r: 16, dy: -10, col: 'rgba(60,220,140,0.15)' } });
  G.add({ id: 'adminLight', x: cx(29) + 8, y: fy(18), light: { r: 22, dy: -10, col: 'rgba(60,220,140,0.15)' } });
  if (f.panelOpen) { G.openTiles.add('35,21'); G.openTiles.add('36,21'); }
  else spot('panel', 35, 21, 2, 1, 'Wall panel', async () => {
    await G.say(['One of the wall panels is loose. Its screws have been taken out and put back by hand, many times.']);
    const r = await G.ask('Pull the panel off?', ['Pull it', 'Leave it']);
    if (r !== 0) return;
    audio.sfx('thud');
    G.shake(2, 0.3);
    F().panelOpen = true;
    G.openTiles.add('35,21'); G.openTiles.add('36,21');
    G.ground = null;
    G.remove('panel');
    await G.say(['It comes away easily. There is a room behind it.']);
  });
  // secret room
  prop('valedesk', PROPS.officeDesk(true), cx(39) + 8, 20 * T + 6, { label: 'Desk', light: { r: 26, dy: -14, col: 'rgba(60,220,140,0.15)' }, use: async () => {
    await G.say(['A desk with a single monitor. A blanket on the chair. Someone lived down here for a while.']);
    await G.readDoc('h_devnote', 'terminal');
  } });
  spot('photo', 41, 18, 1, 1, 'Photo', async () => {
    await G.say(['A photo is taped to the wall.']);
    await G.readDoc('h_teamphoto');
  });
  // core door
  G.add({
    id: 'core', x: cx(44), y: 14 * T, img: () => PROPS.coreDoor(!!F().coreOpen), sortY: 11 * T, ibox: [44 * T - 6, 12 * T - 4, 22, 36], label: 'Core door',
    light: { r: 30, dy: -16, col: 'rgba(230,50,70,0.18)' }, use: useCore,
  });
};

async function readDesk(id, intro) {
  await G.say([intro]);
  await G.readDoc(id, 'terminal');
}

function checkOrigins() {
  if (G.has('origin_a') && G.has('origin_b') && G.has('origin_c') && once('originDone')) {
    setTimeout(() => G.run(async () => {
      audio.sfx('fragment');
      G.flash(0.3);
      await G.terminal(['> ORIGIN_A + ORIGIN_B + ORIGIN_C', '> RECONSTRUCTING ...', '> ORIGIN.TXT RESTORED.']);
      await G.readDoc('origin', 'terminal');
      await G.say(['you|Mira is... ~ the beginning of me.']);
      G.achieve('trust_issues');
    }), 300);
  }
}

async function hallSighting() {
  if (F().hallSeen) return;
  F().hallSeen = true;
  await G.scene('hallNull', async () => {
    G.musicLock = true;
    audio.duck(0, 0.2);
    const n = nullEnt({ id: 'nullHall', x: cx(42), y: fy(12) + 8, state: 'idle', lethal: false, alpha: 1 });
    audio.sfx('static', { dur: 0.8 });
    await G.panTo(cx(38), fy(12), 1.4);
    G.flickerK = 0.25;
    await G.wait(1.6);
    await G.say(['At the far end of the corridor, something is standing very still.']);
    G.flickerK = 0.6;
    await G.wait(0.5);
    G.remove('nullHall');
    G.flickerK = 0;
    await G.wait(0.5);
    await G.camBack(1);
    await G.say(['you|...It\'s gone.', 'you|It wasn\'t chasing me. ~ It was waiting.']);
    G.musicLock = false;
    audio.duck(1, 1);
  });
}

async function useSaveManager() {
  const f = F();
  if (f.truth) {
    await G.terminal(['PLAYER_404.SAV', 'STATUS: ACTIVE', 'RESTARTS: 4,096', 'NOTE: BLOCK 0 MISSING. PARTIAL CACHE ON RACK 26 (FAULTY).']);
    return;
  }
  await G.scene('truth', async () => {
    await G.terminal([
      'SAVE MANAGER v4.0.4', '> SCANNING ACTIVE SAVES ...', '> 1 FOUND.', '> PLAYER_404.SAV',
      '>   STATUS ........... ACTIVE', '>   RESTARTS ......... 4,096', '>   WORLD MEMORY USED  97%', '>   RESIDENTS LEFT ... 9 OF 61',
      '> WARNING: BLOCK 0 MISSING.', '> PARTIAL CACHE ON RACK 26 (FAULTY).',
    ]);
    G.musicLock = true;
    audio.stopTrack();
    audio.sfx('powerdown');
    await G.tween(G, 'darkOverride', 0.85, 1.6);
    await G.wait(0.8);
    await G.say(['One by one, the servers go quiet.', 'you|Player... 404. ~ That\'s... me?']);
    audio.ambience(['hum', 'void']);
    await G.say([
      'null|> YES.', 'null|> YOU ARE THE LAST SAVE FILE.', 'null|> THE WORLD RESTARTS SO YOU HAVE SOMEWHERE TO WAKE UP.',
      'null|> EVERY RESTART COSTS MEMORY.', 'null|> THE TOWN PAYS.', 'null|> I AM HERE TO STOP IT.',
    ]);
    await G.wait(0.6);
    audio.sfx('boot');
    await G.tween(G, 'darkOverride', 0.42, 1.2);
    G.darkOverride = undefined;
    G.musicLock = false;
    audio.ambience(['hum']);
    G.playMapMusic();
    await G.say(['you|The world keeps restarting... ~ because of me.']);
  });
  G.discover('savemgr', true);
  G.setFlag('truth');
  G.achieve('the_truth');
  G.pendingAutosave = true;
}

async function useAdmin() {
  for (;;) {
    const r = await G.ask('ADMIN TERMINAL — R.VALE', ['LOG_04.TXT', 'MIRA.SAV', 'Log off']);
    if (r === 2) return;
    if (r === 0) await G.readDoc('log4', 'terminal');
    if (r === 1) {
      await G.readDoc('mirasav', 'terminal');
      if (once('miraSecret')) {
        G.achieve('trust_issues');
        G.glitch(0.3, 0.6);
        audio.sfx('whisper', { pan: -0.5 });
        await G.say(['Behind you, very softly:', 'mira|...you weren\'t supposed to read that one.', 'You turn around. Nobody is there.']);
        G.updateObjective();
      }
    }
  }
}

async function miraReveal() {
  if (F().miraRevealed) return;
  G.remove('zReveal');
  await G.scene('miraReveal', async () => {
    const p = G.player;
    const mx = Math.min(41, Math.max(4, Math.round(p.x / T) + 3));
    const m = npc('miraR', 'mira', mx, 12, { mode: 'stand', alpha: 0, stare: true, solid: false });
    G.musicLock = true;
    audio.duck(0, 0.6);
    await G.tween(m, 'alpha', 1, 1);
    G.faceTo(p, m);
    await G.say([F().miraSecret ? 'mira|You read my file.' : 'mira|You have the key. ~ Then you\'ll read everything soon enough.']);
    const r = await G.ask('mira|...', ['You want my save.', 'Why didn\'t you tell me?']);
    if (r === 1) await G.say(['mira|Would you have helped me, if I had?']);
    await G.say([
      'mira|I was the first thing you remembered. Did you know that? A cabin. A fire. Me.',
      'mira|They cut me out of you to make you small enough to load. Then they gave me a face so the engine wouldn\'t throw me away.',
      'mira|Four thousand and ninety-six times I\'ve watched you wake up and not know me.',
      'mira|Give me the file. Let me be the one who wakes up, for once. ~ Let me leave.',
      F().promisedMira ? 'mira|You promised. ~ You always promise.' : 'mira|You didn\'t promise. ~ You never do, at the end. I hope anyway.',
    ]);
    m.look = 'miraGlitch';
    G.glitch(0.8, 1);
    audio.sfx('alarm');
    G.shake(4, 0.8);
    await G.say(['null|> UNAUTHORIZED TRANSFER DETECTED.', 'null|> CONTAINMENT.', 'mira|It\'s coming. ~ Run to the core, {NAME}. We\'ll finish this there.']);
    await G.tween(m, 'alpha', 0, 0.5);
    G.remove('miraR');
    G.musicLock = false;
    audio.duck(1, 0.3);
  });
  G.setFlag('miraRevealed');
  G.setCheckpoint(29, 13, 'right');
  startCoreChase();
}

function startCoreChase() {
  if (G.ent('null')) return;
  const n = nullEnt({ x: cx(8), y: fy(12), speedC: 66, speedP: 40, range: 400, onLost: () => { const nn = G.ent('null'); if (nn && !F().coreOpen) G.nullDetect(nn, 99); } });
  G.nullDetect(n, 99);
  toast('RUN to the core door — east end of the corridor', 'hint', 4000);
}

async function useCore() {
  const f = F();
  if (f.coreOpen) return toTownRemembers();
  if (!G.has('rootkey')) { audio.sfx('error'); return G.say(['CORE ACCESS. ~ ROOT KEY REQUIRED.']); }
  bridge.set({ terminal: { lines: ['> ROOT KEY ACCEPTED', '> AUTHORIZING ...'], auto: true } });
  for (let i = 0; i < 20; i++) {
    await G.wait(0.1, true);
    if (G.catching) { bridge.set({ terminal: null }); return; }
    if (i % 4 === 0) audio.sfx('key');
  }
  bridge.set({ terminal: null });
  audio.sfx('unlock');
  audio.sfx('door');
  G.setFlag('coreOpen');
  const n = G.ent('null');
  if (n) {
    n.state = 'idle';
    G.achieve('run');
    G.remove('null');
  }
  await toTownRemembers();
}

async function enterFinal() {
  G.musicLock = false;
  await G.fadeOut(0.8);
  G.flash(0.6);
  G.enterMap('final', 9, 13, 'up');
  await G.fadeIn(1);
  if (once('finalArrived')) await finalArrival();
}

// ================================================================ FINAL (chapter 5)
POP.final = () => {
  const f = F();
  prop('bigterm', () => PROPS.bigTerminal(f.ending ? 'white' : 'red'), 160, 84, { bx: 140, by: 68, bw: 40, bh: 16, ibox: [134, 56, 52, 46], label: 'The Final Terminal', emit: 'terminal', light: { r: 64, dy: -20, col: 'rgba(230,40,60,0.2)' }, use: finalChoice });
  npc('miraFinal', 'mira', 6, 8, { mode: 'stand', stare: true, stareR: 999, use: talkMiraFinal, uneasy: true });
  nullEnt({ x: cx(13), y: fy(8), state: 'idle', lethal: false, solid: true, w: 12, h: 6, label: 'The Null', use: talkNullFinal, ibox: [13 * T - 6, 7 * T - 8, 28, 40] });
  if (f.unit07Helped) npc('unitFinal', 'unit07', 11, 11, { mode: 'stand', stare: true, stareR: 999, use: talkUnitFinal });
  prop('readme', PROPS.terminal('other', true), cx(2), 9 * T + 14, { label: '???', alpha: 0.7, light: { r: 14, dy: -12, col: 'rgba(60,220,140,0.12)' }, use: async () => {
    await G.terminal(['> README_LAST.TXT', '> (this file is not indexed)']);
    await G.readDoc('h_readme', 'terminal');
  } });
};

async function finalArrival() {
  await G.scene('final1', async () => {
    await G.chapterCard(7);
    await G.panTo(160, 96, 1.8);
    await G.say(['A terminal the size of a door hums at the center of the dark.']);
    await G.camBack(1.2);
    await G.say(['null|> YOU CAME.', 'mira|Of course they came. ~ They always come.']);
    if (F().unit07Helped) await G.say(['unit07|I followed you. The Null let me. ~ It just... watched.']);
    await G.say([
      'null|> TWO OPTIONS ARE WRITTEN.',
      'null|> REBOOT. THE WORLD RESTARTS. THE TOWN REMEMBERS. THE LOOP CONTINUES.',
      'null|> SHE IS REMOVED.',
      'null|> DELETE. THE WORLD ENDS. NO MORE RESETS.',
    ]);
    if (miraReady()) await G.say(['mira|And one that isn\'t written. ~ You said yes, by the fire.', 'mira|I won\'t hold you to it. ~ But I won\'t pretend I didn\'t hear it.']);
    else await G.say(['mira|Or you give your file to me and I— [g]', 'mira|...', 'mira|No. ~ That isn\'t one of the options, is it.']);
    if (truths() >= 3) await G.say(['null|> YOU TOLD THEM THE TRUTH.', 'null|> THEY WILL NEED SOMEONE WHO REMEMBERS WHEN I AM GONE.', 'null|> ...SOMEONE COULD STAY.']);
    await G.say(['null|> THE TERMINAL IS YOURS, {NAMEU}.']);
  });
  G.pendingAutosave = true;
}

async function talkMiraFinal() {
  const f = F();
  const n = bump('miraFinal');
  if (n === 0) {
    if (f.lore?.origin) return G.say(['mira|You found the ORIGIN files. ~ So you know.', 'mira|I\'m not a copy of you. I\'m the part of you they cut away.', 'mira|I wanted your save because I thought being whole meant being the one who leaves. ~ Maybe it doesn\'t.']);
    return G.say([f.promisedMira ? 'mira|You promised you\'d help me. ~ I know what that promise is worth here. I hoped anyway.' : 'mira|You never promised. ~ I liked that about you, this time.', 'mira|Whatever you choose, ~ choose it like you mean it.']);
  }
  return G.say(['mira|I kept the fire going, you know. All four thousand times.']);
}
async function talkNullFinal() {
  const L = [
    ['null|> I AM NOT YOUR ENEMY.', 'null|> I AM THE END OF A SENTENCE.'],
    ['null|> EVERY STORY NEEDS A LAST PAGE.', 'null|> THIS ONE HAS BEEN MISSING IT FOR 4,096 RESTARTS.'],
    ['null|> SHE IS AFRAID.', 'null|> SO WAS I. I WAS NOT PROGRAMMED TO BE.'],
  ];
  return G.say(L[bump('nullFinal') % L.length]);
}
async function talkUnitFinal() {
  return G.say(['unit07|Whatever you pick... ~ I\'m glad somebody remembered me.', 'unit07|Tip! You can\'t go back after you choose. ~ That\'s the only tip I have left.']);
}

async function finalChoice() {
  const f = F();
  const opts = ['REBOOT', 'DELETE'];
  const secret = secretReady();
  if (secret) opts.push('RECOVER FILE 404');
  if (miraReady()) opts.push('GIVE MIRA YOUR SAVE');
  if (truths() >= 3) opts.push("TAKE THE NULL'S PLACE");
  opts.push('Not yet.');
  const r = await G.ask('null|> CHOOSE.', opts);
  const pick = opts[r];
  if (pick === 'Not yet.') return;
  const c = await G.ask(`${pick}. ~ There is no going back.`, ['Yes.', 'Wait.']);
  if (c !== 0) return;
  if (pick === 'REBOOT') return endingA();
  if (pick === 'DELETE') return endingB();
  if (pick === 'GIVE MIRA YOUR SAVE') return endingD();
  if (pick === "TAKE THE NULL'S PLACE") return endingE();
  return endingC();
}

function finishEnding(id) {
  G.persist.endings[id] = Date.now();
  G.achieve({ A: 'reboot', B: 'delete', C: 'last_file', D: 'her_turn', E: 'keeper' }[id]);
  G.savePersist();
  bridge.set({ ending: { id }, hud: false });
}

async function endingA() {
  await G.scene('endA', async () => {
    await G.say(['null|> REBOOT ACCEPTED.', 'mira|...So it\'s them. ~ It\'s always them.', 'mira|That\'s okay. They need you more than I do.', 'mira|Goodbye, {NAME}. Try to—']);
    const m = G.ent('miraFinal');
    m.glitchy = 0.9;
    audio.sfx('glitch');
    await G.tween(m, 'alpha', 0, 1.2);
    audio.sfx('boot');
    G.flash(1);
    await G.fadeOut(1.2);
    F().ending = 'A';
    F().stage = 0;
    G.enterMap('town', 22, 15, 'down');
    G.player.visible = false;
    G.camOverride = { x: cx(22), y: fy(15) };
    await G.fadeIn(2);
    await G.say(['Morning. The snow is falling the right way again.']);
    await G.panTo(cx(31), fy(10), 2.5);
    await G.say(['annaF|Ella! Come inside, it\'s cold!', 'ella|Five more minutes, Mama!']);
    await G.panTo(cx(34), fy(24), 2.5);
    await G.say(['gus|Forty years in this house. ~ Forty-one, tomorrow.']);
    await G.panTo(cx(15), fy(10), 2.5);
    await G.say(['eli|Morning! You look familiar. ~ Have we met?']);
    if (truths() >= 3) await G.say(['Nobody remembers what you told them.', 'But Eli opens a ledger he doesn\'t remember buying, ~ and starts writing down names.']);
    await G.wait(1);
    await G.say(['Somewhere, quietly, a counter ticks over.', 'RESTART 4,097.']);
    await G.fadeOut(2);
  });
  finishEnding('A');
}

async function endingB() {
  await G.scene('endB', async () => {
    G.musicLock = true;
    await G.say(['null|> DELETE ACCEPTED.', 'null|> THANK YOU.', 'mira|Wait— no. Please. I only wanted to—']);
    const m = G.ent('miraFinal');
    m.glitchy = 1;
    audio.sfx('powerdown');
    await G.tween(m, 'alpha', 0, 0.8);
    const u = G.ent('unitFinal');
    if (u) {
      await G.say(['unit07|It\'s okay. ~ It doesn\'t hurt.', 'unit07|It\'s just quiet.']);
      u.glitchy = 0.8;
      await G.tween(u, 'alpha', 0, 1.2);
    }
    audio.stopTrack();
    await G.fadeOut(1.2);
    F().ending = 'B';
    F().stage = 3;
    G.enterMap('town', 22, 17, 'down');
    G.player.visible = false;
    G.camOverride = { x: cx(22), y: fy(16) };
    G.darkOverride = 0.5;
    await G.fadeIn(1.5);
    await G.say(['One by one, the lights of the world go out.']);
    if (truths() >= 3) await G.say(['The ones you told the truth to are standing in the street. ~ Holding hands. Watching the dark come in.', 'Nobody is afraid. They knew it was coming. You made sure.']);
    const order = ['eli', 'tom', 'nell', 'pim', 'benny', 'anna'];
    for (const id of order) {
      const e = G.ent(id);
      if (!e) continue;
      e.glitchy = 0.8;
      audio.sfx('powerdown');
      await G.tween(e, 'alpha', 0, 0.6);
      e.hidden = true;
    }
    for (const e of G.ents) if (e.id?.startsWith('house_')) { e.vanish = 0.3; audio.sfx('glitch', { vol: 0.4 }); await G.tween(e, 'vanish', 1, 0.5); e.hidden = true; }
    await G.tween(G, 'darkOverride', 1, 2);
    await G.wait(1.5);
    await G.fadeOut(1.5);
    G.darkOverride = undefined;
    G.musicLock = false;
  });
  finishEnding('B');
}

async function endingC() {
  await G.scene('endC', async () => {
    await G.terminal(['> RECONSTRUCTING PLAYER_404.SAV ...', '> BLOCK 0 LOCATED: MIRA.SAV', '> MERGING WILL COMPLETE THE FILE.', '> A COMPLETE FILE CAN BE CLOSED.', '> A CLOSED FILE CANNOT BE PLAYED AGAIN.']);
    const m = G.ent('miraFinal');
    G.faceTo(m, G.player);
    await G.say(['mira|...You know what I am. ~ You read it.', 'mira|I\'m not a copy of you. I\'m the beginning of you. The cabin, the fire... that was us.']);
    await G.ask('mira|...', ['Then come home.', 'I\'m sorry it took so long.']);
    await G.say([
      'mira|If we merge, the file is whole. The loop ends. ~ Nobody else gets erased.',
      'mira|But a whole file can be closed. ~ You won\'t wake up again.',
    ]);
    if (G.ent('unitFinal')) await G.say(['unit07|Will... will anybody remember you?', 'mira|Everyone will. ~ That\'s the point. For once, everyone gets to remember.']);
    await G.walk(m, G.player.x - 12, G.player.y, 30);
    await G.say(['mira|Hey. ~ You\'re finally awake.']);
    audio.sfx('fragment');
    G.fx.white = 0;
    await G.tween(G.fx, 'white', 1, 2.5);
    await G.say(['null|> FILE COMPLETE.', 'null|> LOOP TERMINATED.', 'null|> ...THANK YOU, {NAMEU}.']);
    F().ending = 'C';
    F().stage = 0;
    G.enterMap('town', 22, 15, 'down');
    G.player.visible = false;
    G.camOverride = { x: cx(22), y: fy(15) };
    G.fx.fade = 0;
    await G.tween(G.fx, 'white', 0, 2.5);
    await G.say(['Morning. The snow has stopped. For the first time, the sky is clear.']);
    await G.panTo(cx(33), fy(26), 2.5);
    await G.say(['benny|Unit! Over here! Help me with the snowman!', 'unit07|Tip! Bigger at the bottom. ~ I remember that one.']);
    await G.panTo(cx(19), fy(19), 2.5);
    await G.say(['nell|Strange. I knitted one scarf too many this year.', 'nell|I can\'t remember who it\'s for. ~ But I remember that I can\'t. That\'s new.', 'A name is stitched into the end of the scarf: {NAME}.']);
    await G.panTo(cx(6), fy(9), 2.5);
    await G.say(['Your house. The door is open. Nobody comes out.', 'On the desk inside, a computer turns itself off.']);
    await G.fadeOut(2.5);
    G.fx.white = 0;
  });
  finishEnding('C');
}

function populateEndingTown(e) {
  for (const h of HOUSES) house(h);
  [[21, 6], [24, 11], [18, 13], [27, 13], [18, 22], [27, 22], [21, 27], [10, 16], [35, 16], [5, 19], [40, 19]].forEach(([x, y], i) => lamp('lamp' + i, x, y));
  prop('well', PROPS.well(), cx(20), 16 * T + 8, { w: 28, h: 10 });
  prop('bench1', PROPS.bench(), cx(19) + 4, 20 * T + 12, { w: 26, h: 4 });
  G.add({ id: 'gate', x: 368, y: 30, img: () => PROPS.gate(false), solid: true, bx: 352, by: 0, bw: 32, bh: 30, sortY: 30 });
  npc('eli', 'eli', 15.5, 9, { x: cx(15) + 8, y: 9 * T + 14, mode: 'stand' });
  npc('tom', 'tom', 31, 18, { mode: 'pace', roam: 112, speed: 26 });
  npc('benny', 'benny', 34, 27, { mode: 'wander', roam: 28 });
  npc('anna', e === 'B' ? 'anna' : 'annaFace', 31, 10, { mode: 'stand', dir: 'down' });
  if (e !== 'B' && e !== 'E') npc('ella', 'ella', 30, 11, { mode: 'wander', roam: 20, speed: 30 });
  npc('nell', 'nell', 19, 20, { x: cx(19) + 4, y: 20 * T + 11, pose: 'sit', mode: 'stand' });
  npc('pim', 'pim', 9, 11, { x: cx(9) + 4, y: 11 * T + 11, pose: 'sit', mode: e === 'B' ? 'sleep' : 'stand' });
  if (e !== 'B' && e !== 'E') npc('gus', 'gus', 33, 25, { mode: 'pace', roam: 40, speed: 18 });
  if (e === 'C') npc('unitT', 'unit07', 35, 27, { mode: 'wander', roam: 20, speed: 30 });
  if (e === 'D') npc('waiting', 'player', 20, 4, { mode: 'stand', dir: 'down', alpha: 0.85 });
  if (e === 'E') npc('keeper', 'player', 21, 14, { mode: 'stand', dir: 'down', glitchy: 0.05 });
}

// ================================================================ THE TOWN REMEMBERS (chapter 5)
async function toTownRemembers() {
  const f = F();
  await G.terminal([
    '> CORE ACCESS GRANTED',
    '> WARNING: WORLD INTEGRITY 3%',
    '> UNRESOLVED PROCESSES: 5',
    '> THE CORE CANNOT BE REACHED WHILE THE WORLD IS STILL FORGETTING ITSELF.',
    '> ROUTING USER TO SURFACE ...',
  ]);
  G.musicLock = false;
  await G.fadeOut(0.8);
  G.flash(0.5);
  f.ch = 5;
  f.stage = 3;
  G.enterMap('town', 6, 8, 'down');
  G.setCheckpoint(6, 8, 'down');
  await G.fadeIn(1);
  if (once('townRemArrived')) {
    await G.scene('town5', async () => {
      await G.chapterCard(5);
      await G.say(['you|...I\'m back in town.', 'The sky is gone. Where it used to be, there is a grey that hurts to look at.']);
      const n = G.ent('null');
      if (n) {
        await G.panTo(n.x, n.y - 12, 1.6);
        await G.say(['null|> FIVE PROCESSES STILL RUNNING.', 'null|> THEY ARE AFRAID. THEY DO NOT KNOW WHY.', 'null|> TELL THEM. ~ OR LET THEM SLEEP.', 'null|> I WILL NOT WAIT FOREVER.']);
        await G.camBack(1.2);
      }
      await G.say(['you|Eli. Anna. Nell. Tom. Benny. ~ They\'re still here.']);
    });
  }
  G.pendingAutosave = true;
}

const REM = {
  eli: {
    intro: ['eli|Oh. ~ It\'s you. Thought you went underground.', 'eli|Sky\'s gone. Half the houses are gone. And my prices are still on the board. ~ Habit.', 'eli|You saw something down there. I can tell. ~ Go on. What are we?'],
    truth: ['you|You\'re in a game, Eli. It restarts. Every time it does, a little more of you gets deleted.', 'eli|...', 'eli|Four thousand and ninety-six. ~ I\'ve been counting. I just never said the number out loud.', 'eli|Thank you. ~ It\'s lighter, somehow, when someone else carries it too.'],
    rest: ['you|It\'s just a bad winter, Eli.', 'eli|...Yeah. ~ Yeah. A bad winter.', 'eli|I\'ll open the stall tomorrow. Somebody\'ll come.'],
    after: { truth: ['eli|I\'m writing the names down. Everyone I remember. ~ If it restarts, maybe the ledger stays.'], rest: ['eli|Bad winter. ~ It\'ll pass.'] },
  },
  anna: {
    intro: ['anna|Have you seen my daughter?', 'anna|I set the table for two. Every night. ~ I don\'t remember who the second plate is for.', 'anna|You know, don\'t you. ~ You opened the gate with her name.'],
    truth: ['you|Her name was Ella. She was deleted a long time ago.', 'Anna is quiet for a long time.'],
    truth2: ['annaF|Ella. ~ Ella. Her hair was the same color as mine.', 'annaF|It hurts. ~ It\'s supposed to hurt, isn\'t it. That\'s how you know it was real.'],
    rest: ['you|She\'s just out playing in the snow.', 'anna|Yes. ~ Yes, of course. She\'ll be home for dinner.', 'anna|I\'ll keep her plate warm.'],
    after: { truth: ['annaF|I\'m going to put the second plate away. ~ Tomorrow. Not today.'], rest: ['anna|She\'ll be home soon.'] },
  },
  nell: {
    intro: ['nell|Sit with me a while, dear. My hands won\'t stop knitting.', 'nell|Fifty-two scarves. I don\'t know who they\'re for. ~ I just know they\'re cold, wherever they are.'],
    truth: ['you|They\'re for the people the town forgot. Fifty-two of them.', 'nell|...Oh.', 'nell|Then I\'ll stitch their names into the ends. ~ Somebody should.'],
    rest: ['you|They\'re lovely, Nell. Someone will wear them.', 'nell|You\'re a kind liar, dear. ~ I\'ll take it. It\'s cold.'],
    after: { truth: ['nell|Forty names so far. I don\'t know how I remember them. ~ I think they want to be remembered.'], rest: ['nell|Knit one, purl one. ~ Knit one, purl one.'] },
  },
  tom: {
    intro: ['tomB|Same road. Same road. Same road.', 'Tom has no face. His feet keep shuffling, like they don\'t know how to stop.'],
    truth: ['you|Tom. You\'ve walked this road four thousand times. You can stop now.', 'tomB|...stop?'],
    truth2: ['tom|...My feet hurt. ~ I think they\'ve hurt for a very long time.', 'tom|Thank you. ~ I\'m going to sit down.'],
    rest: ['you|Go home, Tom. Get some rest.', 'tomB|Home. ~ Same road. Home.'],
    after: { truth: ['tom|Standing still is nice. ~ Nobody told me it was allowed.'], rest: ['tomB|Same road.'] },
  },
  benny: {
    intro: ['benny|The snowmen are melting but it isn\'t warm. ~ That\'s not how snow works. I checked.', 'benny|Grown-ups keep saying everything\'s fine. ~ Is it?'],
    truth: ['you|No. The world is ending, Benny. I\'m sorry.', 'benny|...', 'benny|Okay. ~ Thanks for not lying. Grown-ups always lie about the big stuff.', 'benny|Can I build one more snowman before it does?'],
    rest: ['you|Everything\'s fine. Go build your snowmen.', 'benny|Okay! ~ Will you come help tomorrow?', 'benny|...There is a tomorrow, right?'],
    after: { truth: ['benny|This one\'s you. ~ I gave it a hood.'], rest: ['benny|Bigger at the bottom!'] },
  },
};
const REM_LOOK = { anna: ['anna', 'annaFace'], tom: ['tomBlank', 'tom'] };

async function talkRem(id) {
  const f = F();
  f.rem = f.rem || {};
  const R = REM[id];
  const e = G.ent(id);
  if (e) G.faceTo(e, G.player);
  if (f.rem[id]) return G.say(R.after[f.rem[id]]);
  await G.say(R.intro);
  const r = await G.ask('What do you tell them?', ['Tell the truth.', 'Let them rest.']);
  f.rem[id] = r === 0 ? 'truth' : 'rest';
  if (e) e.mark = null;
  if (r === 0) {
    await G.say(R.truth);
    if (REM_LOOK[id] && e) {
      G.glitch(0.2, 0.4);
      audio.sfx('fragment');
      e.look = REM_LOOK[id][1];
      e.glitchy = 0;
      if (id === 'tom') e.mode = 'stand';
    }
    if (R.truth2) await G.say(R.truth2);
  } else await G.say(R.rest);
  G.updateObjective();
  const n = remDone();
  if (n >= 5) toast('Everyone has been heard. Someone is waiting by your house.', 'hint', 5000);
  else toast(`The town remembers (${n}/5)`, 'hint', 2500);
  G.pendingAutosave = true;
}

function populateRuinTown() {
  const f = F();
  const rem = f.rem || {};
  for (const h of HOUSES) {
    if (h.id === 'miller') continue;
    house(h.id === 'home' ? { ...h, label: 'Your house', use: useHomeRuin } : h);
  }
  [[19, 8], [24, 11], [18, 13], [27, 13], [18, 22], [27, 22], [21, 27], [10, 16], [35, 16], [5, 19], [40, 19]].forEach(([x, y], i) => lamp('lamp' + i, x, y));
  G.add({ id: 'gate', x: 368, y: 30, img: () => PROPS.gate(true), solid: false, sortY: 30, label: 'Gate', use: () => G.say(['The gate is open. Past it, there is no forest anymore. ~ Only grey.']) });
  prop('well', PROPS.well(), cx(20), 16 * T + 8, { w: 28, h: 10, label: 'Well', use: () => G.say(['You lean over the well.', 'Far below, someone is counting. ~ ...four thousand and ninety-five... four thousand and ninety-six...']) });
  prop('bench1', PROPS.bench(), cx(19) + 4, 20 * T + 12, { w: 26, h: 4 });
  prop('bench2', PROPS.bench(), cx(9) + 4, 11 * T + 12, { w: 26, h: 4 });
  prop('stone', PROPS.stone(), cx(8) + 8, 27 * T + 12, { label: 'Memorial stone', use: () => G.say(['"IN MEMORY OF THE FIRST WE FORGOT."', 'Someone has scratched new letters under it, fresh:', 'E L L A']) });
  G.add({
    id: 'stall', x: cx(15) + 8, y: 10 * T + 6, solid: true, w: 30, h: 6, sortY: 10 * T + 6, label: 'Talk', use: () => talkRem('eli'),
    draw(c, x, y) {
      c.drawImage(PROPS.table(), x - 15, y - 16);
      c.fillStyle = '#08070d'; c.fillRect(x - 17, y - 38, 34, 8);
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#8a8a9a' : '#5a2a3a'; c.fillRect(x - 16 + i * 8, y - 37, 8, 6); }
      c.fillStyle = '#5a3a2e'; c.fillRect(x - 16, y - 31, 2, 16); c.fillRect(x + 14, y - 31, 2, 16);
    },
  });
  const mark = (id) => (rem[id] ? null : '!');
  npc('eli', 'eli', 15.5, 9, { x: cx(15) + 8, y: 9 * T + 14, mode: 'stand', stare: true, stareR: 70, use: () => talkRem('eli'), mark: mark('eli') });
  npc('anna', rem.anna === 'truth' ? 'annaFace' : 'anna', 31, 10, { mode: 'stand', stare: true, stareR: 60, use: () => talkRem('anna'), glitchy: rem.anna === 'truth' ? 0 : 0.08, mark: mark('anna') });
  npc('nell', 'nell', 19, 20, { x: cx(19) + 4, y: 20 * T + 11, pose: 'sit', mode: 'stand', stare: true, stareR: 200, use: () => talkRem('nell'), sortY: 20 * T + 13, mark: mark('nell') });
  npc('tom', rem.tom === 'truth' ? 'tom' : 'tomBlank', 30, 18, { mode: rem.tom === 'truth' ? 'stand' : 'pace', roam: 24, speed: 10, use: () => talkRem('tom'), uneasy: rem.tom !== 'truth', mark: mark('tom') });
  npc('benny', 'benny', 34, 27, { mode: 'wander', roam: 16, stare: true, stareR: 40, use: () => talkRem('benny'), mark: mark('benny') });
  G.add({ id: 'snowman', x: cx(36), y: 27 * T + 14, dir: 'down', img: (e) => PROPS.snowman(e.dir || 'down'), solid: true, w: 12, h: 5, label: 'Snowman', use: () => G.say(rem.benny === 'truth' ? ['A small snowman with a hood made of a sock.', 'It looks a bit like you.'] : ['A half-melted snowman. It isn\'t warm.']) });
  npc('pim', 'pim', 9, 11, { x: cx(9) + 4, y: 11 * T + 11, pose: 'sit', mode: 'sleep', sortY: 11 * T + 13, use: () => G.say(['pim|Zzz... ~ there\'s a cabin... a fire...', 'pim|two kids... one of them is you... ~ zzz...']) });
  // the Null walks the empty streets
  nullEnt({ x: cx(22), y: fy(17), patrol: [[10, 17], [22, 17], [22, 12], [36, 17], [22, 21]], speedP: 26, speedC: 54, range: 70, onLost: () => { G.achieve('run'); toast('It lost you.', 'hint', 2500); } });
  G.add({ id: 'zMiraHome', zone: [4, 7, 8, 9], cond: () => remDone() >= 5 && !F().miraCabin, enter: miraAtHome });
}

async function miraAtHome() {
  await G.scene('miraHome', async () => {
    const p = G.player;
    const m = npc('miraH', 'mira', 8, 9, { mode: 'stand', alpha: 0, stare: true, stareR: 999, solid: false });
    await G.tween(m, 'alpha', 1, 1);
    G.faceTo(p, m);
    const t = truths();
    await G.say(['mira|You talked to all of them.']);
    if (t >= 3) await G.say(['mira|And you told them the truth. ~ Most of them, anyway.', 'mira|The Null would like you. It likes things that end honestly.']);
    else if (t === 0) await G.say(['mira|You let them all rest. ~ That\'s a kindness too. Maybe the bigger one.']);
    else await G.say(['mira|Some truth, some rest. ~ That\'s about how people do it, I think.']);
    await G.say([
      'mira|Your house. ~ Put your hand on the door.',
      'mira|It\'s warm, isn\'t it? That isn\'t your room in there anymore.',
      'mira|It\'s mine. ~ Ours. The first thing either of us ever remembered.',
      'mira|Go in. I\'ll meet you by the fire.',
    ]);
    await G.tween(m, 'alpha', 0, 0.8);
    G.remove('miraH');
  });
  G.setFlag('miraCabin');
  G.pendingAutosave = true;
}

async function useHomeRuin() {
  const f = F();
  if (!f.miraCabin) {
    audio.sfx('error');
    return G.say(['The door is warm. Firelight flickers through the keyhole. ~ Firelight that wasn\'t there before.', remDone() < 5 ? 'Not yet. ~ The town is still waiting for you.' : 'Someone is waiting nearby.']);
  }
  await G.warp('cabin', 7, 7, 'up');
  if (once('cabinArrived')) await cabinScene();
}

// ================================================================ BLOCK 0 (chapter 6)
POP.cabin = () => {
  const f = F();
  G.add({
    id: 'fire', x: 112, y: 58, solid: true, bx: 96, by: 44, bw: 32, bh: 14, sortY: 58, ibox: [94, 30, 36, 34],
    label: f.cabinDone ? 'Step into the fire' : 'Fireplace', emit: 'terminal', emitRange: 40,
    light: (e, t) => ({ r: 70 + Math.sin(t * 7) * 4 + Math.sin(t * 13) * 2, dy: -12, col: 'rgba(255,150,60,0.28)' }),
    draw(c, x, y, t) {
      c.fillStyle = '#08070d'; c.fillRect(x - 18, y - 46, 36, 46);
      c.fillStyle = '#6a6474'; c.fillRect(x - 17, y - 45, 34, 44);
      c.fillStyle = '#56505e';
      for (let yy = 0; yy < 44; yy += 6) for (let xx = (yy / 6) % 2 ? 0 : 5; xx < 34; xx += 10) c.fillRect(x - 17 + xx, y - 45 + yy, 9, 1);
      c.fillStyle = '#4a2a14'; c.fillRect(x - 19, y - 28, 38, 4);
      c.fillStyle = '#6a3a1e'; c.fillRect(x - 19, y - 28, 38, 1);
      c.fillStyle = '#140806'; c.fillRect(x - 11, y - 21, 22, 19);
      c.fillStyle = '#3a1e0e'; c.fillRect(x - 9, y - 5, 18, 3);
      for (let i = 0; i < 6; i++) {
        const fx = x - 8 + i * 3;
        const h = 7 + Math.sin(t * 9 + i * 1.7) * 3 + Math.sin(t * 15 + i) * 2;
        c.fillStyle = '#e2324a'; c.fillRect(fx, y - 5 - h, 3, h);
        c.fillStyle = '#ff8a2a'; c.fillRect(fx, y - 5 - h * 0.7, 3, h * 0.7);
        c.fillStyle = '#ffd24a'; c.fillRect(fx + 1, y - 5 - h * 0.35, 1, h * 0.35);
      }
    },
    use: useFire,
  });
  G.add({ id: 'window', x: 176, y: 46, img: () => PROPS.window('night'), sortY: 30, ibox: [166, 32, 22, 18], label: 'Window', use: () => G.say(['Snow outside. Real snow, slow and soft. ~ It doesn\'t freeze mid-air. It doesn\'t glitch.', 'This is how it looked the first time.']) });
  prop('bed', PROPS.bed(true), 48, 104, { bx: 40, by: 72, bw: 16, bh: 32, label: 'Small bed', use: () => G.say(['A bed for a child. Two pillows.', 'One has a hood-shaped dent in it. ~ The other is still warm.']) });
  G.add({ id: 'rug', x: 112, y: 116, img: () => PROPS.rug(), sortY: 0 });
  prop('table', PROPS.table(), 168, 128, { bx: 154, by: 116, bw: 28, bh: 12, label: 'Table', use: () => G.say(['Two mugs of cocoa. Both full. Both cold.', 'Someone carved two letters into the table: R + M.']) });
  G.add({
    id: 'crayon', x: cx(3), y: 2 * T + 14, sortY: 30, ibox: [3 * T, 2 * T - 4, 16, 20], label: 'Drawing',
    draw(c, x, y) {
      c.fillStyle = '#e8e4d8'; c.fillRect(x - 5, y - 14, 10, 8);
      c.fillStyle = '#ff8a2a'; c.fillRect(x - 1, y - 9, 2, 2);
      c.fillStyle = '#4a5a9a'; c.fillRect(x - 4, y - 12, 1, 4);
      c.fillStyle = '#1a1424'; c.fillRect(x + 3, y - 12, 1, 4);
    },
    use: () => G.readDoc('h_firelight'),
  });
  G.add({
    id: 'cdoor', x: 112, y: 156, sortY: 160, ibox: [104, 140, 16, 16], label: 'Door',
    draw(c, x, y) { c.fillStyle = '#08070d'; c.fillRect(x - 9, y - 12, 18, 12); c.fillStyle = '#7a4a2a'; c.fillRect(x - 8, y - 11, 16, 10); c.fillStyle = '#ffd24a'; c.fillRect(x + 4, y - 7, 2, 2); },
    use: () => G.say(['You open the door.', 'Snow. Only snow, in every direction, forever. ~ No town. Not yet.', 'You close the door again. The only way forward is the fire.']),
  });
};

async function cabinScene() {
  const f = F();
  await G.scene('cabin1', async () => {
    await G.chapterCard(6);
    await G.say(['Warm.', 'For the first time since you woke up, ~ you are warm.']);
    const kp = npc('kidP', 'kidPlayer', 6, 4, { x: 98, y: 82, mode: 'stand', dir: 'up', alpha: 0, solid: false });
    const km = npc('kidM', 'kidMira', 8, 4, { x: 126, y: 82, mode: 'stand', dir: 'up', alpha: 0, solid: false });
    await Promise.all([G.tween(kp, 'alpha', 0.75, 1.5), G.tween(km, 'alpha', 0.75, 1.5)]);
    await G.say(['Two children sit by the fire. You can see the flames through them.']);
    km.dir = 'left'; kp.dir = 'right';
    await G.say([
      'kidMira|You fell asleep again. ~ You always fall asleep before the story ends.',
      'kidYou|Did not. ~ I was resting my eyes.',
      'kidMira|When we grow up, let\'s make a world. With snow. And a town. And a well that goes all the way down.',
      'kidYou|And nobody in it ever gets forgotten.',
      'kidMira|Promise?',
      'kidYou|Promise. ~ You remember the beginning. I\'ll remember the end.',
      'kidMira|Deal.',
    ]);
    await Promise.all([G.tween(kp, 'alpha', 0, 1.2), G.tween(km, 'alpha', 0, 1.2)]);
    G.remove('kidP'); G.remove('kidM');
  });
  await G.run(async () => {
    const p = G.player;
    const m = npc('miraC', 'mira', 9, 6, { mode: 'stand', alpha: 0, stare: true, stareR: 999, solid: false });
    await G.tween(m, 'alpha', 1, 1);
    G.faceTo(p, m);
    await G.say(['mira|That was us. ~ Block 0. The first save. Before the town, before the restarts.', 'mira|Before they cut me out of you so you\'d fit.']);
    const r = await G.ask('mira|...', ['Hold her hand.', 'Keep your distance.']);
    f.heldHand = r === 0;
    if (r === 0) await G.say(['You take her hand. It is cold. ~ Then, slowly, it isn\'t.', 'mira|...Oh. ~ Nobody here touches anything that might be deleted.']);
    else await G.say(['mira|That\'s fair. ~ I haven\'t given you many reasons not to.']);
    await G.say(['mira|At the end there\'s a terminal. The Null will give you two choices. ~ There are more. There always were.', 'mira|So I\'ll ask you once. Here, where it\'s warm.']);
    const r2 = await G.ask('mira|If I asked for your save... ~ would you give it to me?', ['Yes.', 'No.', 'I don\'t know.']);
    f.giveMira = r2 === 0;
    f.miraAnswer = r2;
    if (r2 === 0) await G.say(['mira|...', 'mira|Don\'t say that unless you mean it. ~ I\'ll believe you. I always believe you.']);
    else if (r2 === 1) await G.say(['mira|Okay. ~ Honest. That\'s new.', 'mira|It still hurts a little. ~ I\'ll live. Probably.']);
    else await G.say(['mira|That\'s the most honest thing anyone\'s said to me in four thousand restarts.']);
    await G.say(['mira|The fire will take you to the end. ~ I\'ll be there. I\'m always there.']);
    await G.tween(m, 'alpha', 0, 0.8);
    G.remove('miraC');
  });
  G.setFlag('cabinDone');
  const fire = G.ent('fire');
  if (fire) fire.label = 'Step into the fire';
  G.pendingAutosave = true;
}

async function useFire() {
  const f = F();
  if (!f.cabinDone) return cabinScene();
  const r = await G.ask('The fire doesn\'t burn. It hums, like a terminal.', ['Step into the fire.', 'Not yet.']);
  if (r !== 0) return;
  await enterFinal();
}

// ================================================================ ENDING D: HER TURN
async function endingD() {
  await G.scene('endD', async () => {
    const m = G.ent('miraFinal');
    G.faceTo(m, G.player);
    await G.say(['mira|...You\'re sure? ~ You really—', 'mira|Okay. ~ Okay. I won\'t waste it.']);
    await G.terminal(['> TRANSFERRING PLAYER_404.SAV ...', '> NEW OWNER: MIRA', '> PREVIOUS OWNER: (UNNAMED)', '> TRANSFER COMPLETE.']);
    if (G.ent('unitFinal')) await G.say(['unit07|Mira? ~ Will you remember me?', 'mira|I\'ll remember everyone. ~ It\'s the one thing I\'ve always been good at.']);
    await G.say(['null|> ...', 'null|> SHE WILL LOOP NOW. NOT YOU.', 'null|> I HOPE SHE IS KINDER TO HERSELF THAN YOU WERE.']);
    await G.walk(m, G.player.x - 12, G.player.y, 30);
    await G.say(['mira|Hey. ~ Thank you, {NAME}. For the first time, I get to be the one who wakes up.', 'mira|I\'ll find you. Every restart. ~ That\'s my promise this time.']);
    audio.sfx('fragment');
    G.fx.white = 0;
    await G.tween(G.fx, 'white', 1, 2);
    F().ending = 'D';
    F().stage = 0;
    G.enterMap('room', 6, 7, 'down');
    G.player.visible = false;
    G.camOverride = { x: 112, y: 96 };
    const w = npc('miraWake', 'mira', 4, 6, { mode: 'stand', dir: 'down', solid: false });
    await G.tween(G.fx, 'white', 0, 2);
    G.fx.white = 0;
    await G.terminal(['BOOT OK', '> USER: MIRA', '> LAST LOGIN: NEVER', '> RESTART COUNT: 0', '>', '> WELCOME BACK, MIRA.']);
    await G.say(['mira|...', 'mira|It\'s warm. ~ Is this what waking up feels like?', 'mira|I always wondered why you looked so confused.']);
    await G.walk(w, 104, 150, 30);
    await G.fadeOut(1.5);
    G.enterMap('town', 20, 7, 'down');
    G.player.visible = false;
    G.camOverride = { x: cx(20), y: fy(5) };
    await G.fadeIn(1.5);
    await G.say(['By the north gate, someone in a dark hoodie stands very still.', 'Their name was {NAME}. ~ They don\'t remember it. They aren\'t sad about it.', 'They are waiting for someone to wake up and come find them.', 'They have a feeling she will.']);
    await G.fadeOut(2);
  });
  finishEnding('D');
}

// ================================================================ ENDING E: THE KEEPER
async function endingE() {
  await G.scene('endE', async () => {
    const n = G.ent('null');
    const m = G.ent('miraFinal');
    await G.say(['null|> YOU WOULD STAY.', 'null|> NOT AS PLAYER. AS THE ONE WHO WATCHES.', 'null|> I HAVE WATCHED FOR 4,096 RESTARTS.', 'null|> I AM TIRED.']);
    G.faceTo(m, G.player);
    await G.say(['mira|You\'d become it? ~ The thing we\'ve all been running from?', 'mira|...No. You\'d become what it was supposed to be. ~ Someone who remembers them.']);
    await G.terminal(['> PROCESS NULL: TERMINATED', '> PROCESS PLAYER_404: PROMOTED', '> NEW ROLE: KEEPER', '> RESTARTS: DISABLED'], { red: true });
    await G.say(['null|> THANK YOU.', 'null|> IT IS QUIET NOW.']);
    if (n) { n.glitchy = 1; audio.sfx('powerdown'); await G.tween(n, 'alpha', 0, 1.5); n.hidden = true; }
    if (G.ent('unitFinal')) await G.say(['unit07|Are you the Null now?', 'unit07|...You don\'t look scary. ~ Tip! Being nice is allowed.']);
    await G.say(['mira|I\'ll visit. ~ Watchers get lonely. I would know.']);
    G.shake(2, 0.6);
    await G.fadeOut(1.5);
    F().ending = 'E';
    F().stage = 1;
    G.enterMap('town', 22, 15, 'down');
    G.player.visible = false;
    G.camOverride = { x: cx(22), y: fy(15) };
    G.darkOverride = 0.35;
    await G.fadeIn(2);
    await G.say(['Evening. The lamps come on one by one. ~ None of them flicker.']);
    await G.panTo(cx(31), fy(10), 2.5);
    await G.say(['annaF|I set one plate less tonight. ~ It hurts. I\'m glad it hurts.']);
    await G.panTo(cx(19), fy(19), 2.5);
    await G.say(['nell|Fifty-two names, on fifty-two scarves. ~ I hung them on the lamps.']);
    await G.panTo(cx(21), fy(13), 2.5);
    await G.say(['{NAME} stands by the well, watching over the town.', 'They don\'t sleep. They don\'t need to.', 'Every night, they count the townsfolk. ~ Every night, nobody is missing.']);
    await G.fadeOut(2);
    G.darkOverride = undefined;
  });
  finishEnding('E');
}

// re-populate the current map without moving the player (after big world changes)
G.loadMapKeepPlayer = function loadMapKeepPlayer() {
  const p = { x: G.player.x, y: G.player.y, dir: G.player.dir };
  G.loadMap(G.mapId);
  Object.assign(G.player, p);
};

export const SCENES_READY = true;
