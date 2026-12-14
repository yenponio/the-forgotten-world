import { useCallback, useEffect, useRef, useState } from 'react';
import { Game, TOOLS, MAX_ENERGY } from './game/game.js';
import { spriteURL, ICON_COLORS } from './game/sprites.js';
import { sfx } from './game/sfx.js';
import { api } from './api.js';
import CharacterCreator from './CharacterCreator.jsx';
import Dialogue from './Dialogue.jsx';
import Backpack from './Backpack.jsx';
import Tutorial, { TUTORIAL } from './Tutorial.jsx';
import { Crafting, ChestView, ObjectView } from './Crafting.jsx';
import { NPCS, NPC_BY_ID } from './game/npcs.js';

const fmtTime = (min) => {
  const h = Math.floor(min / 60) % 24, m = min % 60;
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SEASONS = ['spring', 'summer', 'fall', 'winter'];
const seasonOf = (day) => SEASONS[Math.floor((day - 1) / 28) % 4];
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const INTERACT_HINT = { bed: 'SPACE or click: Sleep', door: 'SPACE: Enter house', shop: 'SPACE: Enter shop', bin: 'SPACE: Open shipping bin' };
const SHOP_ITEMS = [
  { id: 'rod1', name: 'Fiberglass Rod', price: 500, desc: 'Bigger catch bar. Fish are easier to keep.', rod: 1, icon: 'rod' },
  { id: 'rod2', name: 'Iridium Rod', price: 2000, desc: 'Huge catch bar for legendary fish.', rod: 2, icon: 'rod' },
  { id: 'bread', name: 'Fresh Bread', price: 30, desc: 'Restores 30 energy (eaten right away).', icon: 'wood' },
  { id: 'tonic', name: 'Energy Tonic', price: 120, desc: 'Fully restores your energy.', icon: 'crystal' },
];
const RES_PRICE = { wood: 2, stone: 1, ore: 8 };
const RES_NAME = { wood: 'Wood', stone: 'Stone', ore: 'Copper Ore' };

const TOOL_NAMES = { rod: 'Fishing Rod', axe: 'Axe', pick: 'Pickaxe' };
const WALK_HINT = {
  rod: 'Hold SPACE to cast · 1-3 switch tools · ESC pause',
  axe: 'SPACE to chop trees · 1-3 switch tools · ESC pause',
  pick: 'SPACE to break rocks · 1-3 switch tools · ESC pause',
};
const HINTS = {
  charge: 'Release SPACE to cast!',
  fly: 'Casting...',
  wait: 'Waiting for a bite...  (SPACE to reel in)',
  bite: 'A BITE! Press SPACE now!',
  reel: 'Hold SPACE / mouse to lift the green bar. Keep the fish inside!',
  swing: '',
  show: '',
};

function Sprite({ shape, colors, scale = 3, silhouette }) {
  return <img className="px" src={spriteURL(shape, colors || ICON_COLORS[shape], scale, silhouette)} alt="" />;
}

function Btn({ onClick, children, ...rest }) {
  return (
    <button {...rest} onClick={(e) => { e.currentTarget.blur(); sfx.click(); onClick(); }}>
      {children}
    </button>
  );
}

const toggleFullscreen = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
};

export default function App() {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const [save, setSave] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [objId, setObjId] = useState(null);
  const [clock, setClock] = useState(360);
  const [hint, setHint] = useState('walk');
  const [tool, setTool] = useState('rod');
  const [area, setArea] = useState('Meadow Pond');
  const [energy, setEnergy] = useState(MAX_ENERGY);
  const [interact, setInteract] = useState(null);
  const [quests, setQuests] = useState([]);
  const [talkTo, setTalkTo] = useState(null);
  const [bagTab, setBagTab] = useState('items');
  const [screen, setScreen] = useState('title'); // title | howto | howto-title | game
  const [modal, setModal] = useState(null); // pause | bag | book | help
  const [toasts, setToasts] = useState([]);
  const [askNew, setAskNew] = useState(false);
  const [tut, setTut] = useState(() => { const v = localStorage.getItem('pp_tutorial'); return v === null ? -1 : +v; });
  const tutRef = useRef(tut);
  const setTutorial = (v) => { tutRef.current = v; setTut(v); localStorage.setItem('pp_tutorial', String(v)); };
  const tutEvent = (ev) => {
    const i = tutRef.current;
    if (i >= 0 && TUTORIAL[i] && TUTORIAL[i].ev === ev) { sfx.coin(); setTutorial(i + 1); }
  };
  const [card, setCard] = useState(null);
  const [offline, setOffline] = useState(false);
  const [view, setView] = useState({ w: 320, h: 192, scale: 3 });

  const screenRef = useRef(screen);
  screenRef.current = screen;

  const toast = useCallback((text) => {
    const id = Math.random();
    setToasts((t) => [...t.slice(-2), { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  const sleep = useCallback(async (passedOut) => {
    const s = await api.sleep();
    setSave({ ...s, has_save: true });
    gameRef.current?.newDay(s.weather, s.world, passedOut);
    setClock(360);
    gameRef.current && api.save(gameRef.current.snapshot()).catch(() => {});
    toast(passedOut ? `You passed out! Day ${s.day} begins.` : `Good morning! Day ${s.day}.`);
    if (s.shipped_earned > 0) { sfx.coin(); toast(`The shipping bin paid ${s.shipped_earned}g!`); }
    if ((s.day - 1) % 28 === 0) toast(`${cap(seasonOf(s.day))} has arrived!`);
    toast(s.weather === 'rain' ? 'Rainy day - some fish love the rain.' : 'Clear skies today.');
  }, [toast]);

  const hooks = useRef({});
  hooks.current = {
    requestCast: (b) => api.cast(b),
    reportCatch: async (b) => {
      const r = await api.catch(b);
      setSave((old) => ({ ...r.state, has_save: true, player: old?.player }));
      setCard(r);
      return r;
    },
    gather: (b) => api.gather(b).then((s) => setSave((old) => ({ ...s, has_save: true, player: old?.player })))
      .catch(() => toast('Could not save.')),
    onClock: setClock,
    onDayEnd: () => sleep(true),
    onToast: toast,
    onState: setHint,
    onEvent: (ev) => tutEvent(ev),
    onTool: setTool,
    onEnergy: (e) => setEnergy(Math.round(e)),
    onInteract: setInteract,
    onUse: (kind) => {
      if (kind === 'door') { gameRef.current?.enterHouse(); return; }
      if (kind.startsWith('obj:')) { setObjId(kind.slice(4)); setModal('obj'); return; }
      if (kind.startsWith('npc:')) {
        const id = kind.slice(4);
        gameRef.current?.faceNpc(id);
        tutEvent('talk');
        api.quests().then((q) => { setQuests(q); setTalkTo(id); setModal('talk'); }).catch(() => toast('Cannot reach the server.'));
        return;
      }
      setModal(kind === 'bin' ? 'ship' : kind);
    },
    onPlace: (kind, x, y) => api.place(kind, x, y)
      .then((s) => { setSave((old) => ({ ...s, has_save: true, player: old?.player })); toast('Placed!'); })
      .catch((e) => toast(e.message || "Can't place that.")),
    onPickup: (f) => api.forage(f.id, f.key)
      .then((r) => setSave((old) => ({ ...r.state, has_save: true, player: old?.player })))
      .catch(() => {}),
    onArea: (a) => { setArea(a); if (screenRef.current === 'game') toast(a); },
  };

  // create the game once
  useEffect(() => {
    const proxy = new Proxy({}, { get: (_, k) => (...a) => hooks.current[k]?.(...a) });
    const g = new Game(canvasRef.current, proxy);
    gameRef.current = g;
    return () => g.destroy();
  }, []);

  // full-window canvas with crisp integer scaling
  useEffect(() => {
    const fit = () => {
      const scale = Math.max(2, Math.floor(Math.min(innerWidth / 420, innerHeight / 240)));
      const w = Math.ceil(innerWidth / scale), h = Math.ceil(innerHeight / scale);
      gameRef.current?.resize(w, h);
      setView({ w, h, scale });
    };
    fit();
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, []);

  useEffect(() => {
    api.recipes().then(setRecipes).catch(() => {});
    Promise.all([api.state(), api.fish()])
      .then(([s, f]) => {
        setSave(s);
        setCatalog(f);
        gameRef.current?.loadWorld(s.world);
        gameRef.current?.setWeather(s.weather);
        gameRef.current?.setLook(s.look);
      })
      .catch(() => setOffline(true));
  }, []);

  useEffect(() => { if (save) gameRef.current?.setWeather(save.weather); }, [save?.weather]);
  useEffect(() => { gameRef.current?.setRod(save?.rod); }, [save?.rod]);
  useEffect(() => { gameRef.current?.setObjects(save?.objects); }, [save?.objects]);
  // keep quest list + "!" / "?" marks above villagers up to date
  useEffect(() => {
    if (!save) return;
    api.quests().then(setQuests).catch(() => {});
  }, [save]);
  useEffect(() => {
    const marks = {};
    for (const n of NPCS) {
      const qs = Object.keys(n.quests).map((id) => quests.find((q) => q.id === id)).filter(Boolean);
      if (qs.some((q) => q.status === 'active' && q.progress >= q.goal)) marks[n.id] = '?';
      else if (qs.some((q) => q.status === 'available')) marks[n.id] = '!';
    }
    gameRef.current?.setNpcMarks(marks);
  }, [quests]);
  // new day: season + today's forage
  useEffect(() => {
    if (!save || !catalog.length) return;
    const byIdMap = Object.fromEntries(catalog.map((f) => [f.id, f]));
    gameRef.current?.setSeason(seasonOf(save.day));
    gameRef.current?.spawnForage(save.day, save.foraged, byIdMap);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [save?.day, catalog]);
  useEffect(() => { gameRef.current?.setPaused(screen !== 'game' || !!modal); }, [screen, modal]);
  useEffect(() => {
    if (!card) return;
    const id = setTimeout(() => setCard(null), 3200);
    return () => clearTimeout(id);
  }, [card]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target?.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (k === 'f') toggleFullscreen();
      if (screenRef.current !== 'game') return;
      if (k === 'escape' && gameRef.current?.placing) { gameRef.current.cancelPlace(); return; }
      if (k === 'escape' || k === 'p') setModal((m) => (m ? null : 'pause'));
      if (k === 'c') setModal((m) => (m === 'craft' ? null : m || 'craft'));
      if (k === 'b' || k === 'i' || k === 'tab') { e.preventDefault(); setBagTab('items'); setModal((m) => (m === 'bag' ? null : m || 'bag')); }
      if (k === 'j') { setBagTab('fish'); setModal((m) => (m === 'bag' ? null : m || 'bag')); }
      if (k === 'q') { setBagTab('quests'); setModal((m) => (m === 'bag' ? null : m || 'bag')); }
      if (k === 'h') setModal((m) => (m === 'help' ? null : m || 'help'));
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  // ------------------------------------------------------------ menu actions
  const newGame = () => {
    if (save?.has_save) { setAskNew(true); return; }
    setScreen('create');
  };

  const createCharacter = async (name, look) => {
    const s = await api.reset({ name, look });
    setSave({ ...s, has_save: true });
    gameRef.current?.setLook(s.look);
    gameRef.current?.newDay(s.weather, s.world);
    gameRef.current?.setTool('rod');
    setClock(360);
    setTutorial(0);
    setScreen('game');
    toast('Day 1 - welcome to Pixel Pond!');
  };

  const continueGame = () => {
    const g = gameRef.current;
    g.setLook(save.look);
    g.loadWorld(save.world);
    g.setWeather(save.weather);
    g.restore(save.player);
    setClock(save.player?.minutes ?? 360);
    setScreen('game');
    toast(`Welcome back, ${save.name || 'Farmer'}! Day ${save.day}.`);
  };

  const saveGame = async (quiet) => {
    try {
      await api.save(gameRef.current.snapshot());
      setSave(await api.state());
      if (!quiet) { sfx.coin(); toast('Game saved!'); }
    } catch {
      toast('Could not save - is the Python server running?');
    }
  };

  const exitToTitle = async () => {
    await saveGame(true);
    setModal(null);
    setScreen('title');
  };

  const sell = async (uids) => {
    const r = await api.sell(uids);
    setSave((old) => ({ ...r.state, has_save: true, player: old?.player }));
    if (r.earned > 0) { sfx.coin(); toast(`Sold for ${r.earned}g!`); }
  };
  const questChoice = async (action, q) => {
    try {
      const r = await api.quest(q.id, action);
      setSave((old) => ({ ...r.state, has_save: true, player: old?.player }));
      setQuests(r.quests);
      if (action === 'accept') { sfx.bite(); toast(`New quest: ${q.title}`); }
      else { sfx.catch(); toast(`Quest complete! +${q.reward}g`); }
    } catch {
      toast('Something went wrong.');
    }
    setModal(null);
  };

  const applyState = (s) => setSave((old) => ({ ...s, has_save: true, player: old?.player }));
  const craft = async (id) => {
    try { applyState(await api.craft(id)); sfx.coin(); toast('Crafted!'); } catch (e) { toast(e.message || "Can't craft that."); }
  };
  const placeItem = (id) => { setModal(null); gameRef.current?.startPlace(id); };
  const pickupObj = async () => {
    try { applyState(await api.pickupObj(objId)); sfx.pop(); setModal(null); } catch (e) { toast(e.message || "Can't pick that up."); }
  };
  const moveChest = async (uid, to) => {
    try { applyState(await api.chest(objId, uid, to)); sfx.click(); } catch (e) { toast(e.message || "Can't move that."); }
  };

  const eat = async (uid) => {
    try {
      const r = await api.eat(uid);
      setSave((old) => ({ ...r.state, has_save: true, player: old?.player }));
      gameRef.current?.addEnergy(r.energy);
      sfx.pop();
      toast(`Yum! +${r.energy} energy`);
    } catch {
      toast("You can't eat that!");
    }
  };

  const ship = async (body) => {
    const s = await api.ship(body);
    setSave((old) => ({ ...s, has_save: true, player: old?.player }));
    sfx.thud();
  };

  const buy = async (item) => {
    try {
      const r = await api.buy(item.id);
      setSave((old) => ({ ...r.state, has_save: true, player: old?.player }));
      sfx.coin();
      if (r.energy) { gameRef.current?.addEnergy(r.energy); toast(`Yum! +${r.energy} energy`); }
      else toast(`You got the ${item.name}!`);
    } catch {
      toast('Not enough gold!');
    }
  };

  const sellResource = async (item) => {
    const r = await api.sellResource(item);
    setSave((old) => ({ ...r.state, has_save: true, player: old?.player }));
    if (r.earned > 0) { sfx.coin(); toast(`Sold ${item} for ${r.earned}g!`); }
  };

  const byId = Object.fromEntries(catalog.map((f) => [f.id, f]));
  const res = { wood: 0, stone: 0, ore: 0, ...(save?.resources || {}) };
  const objHint = interact?.startsWith('obj:') && (save?.objects || []).find((o) => o.id === interact.slice(4));
  const interactHint = interact?.startsWith('npc:') ? `SPACE: Talk to ${NPC_BY_ID[interact.slice(4)]?.name}`
    : objHint ? (objHint.kind === 'chest' ? 'SPACE: Open chest' : `SPACE: ${recipes.find((r) => r.id === objHint.kind)?.name || 'Use'}`)
    : INTERACT_HINT[interact];
  const hintText = hint === 'walk' ? (interact ? interactHint : WALK_HINT[tool]) : HINTS[hint];

  return (
    <div className="root">
      <canvas
        ref={canvasRef}
        width={view.w}
        height={view.h}
        style={{ width: view.w * view.scale, height: view.h * view.scale }}
      />

      {offline && (
        <div className="overlay dark">
          <div className="panel">
            <h2>Can't reach the Python server</h2>
            <p>Start it with: <code>python backend/app.py</code> then refresh.</p>
          </div>
        </div>
      )}

      {/* ---------------- title screen ---------------- */}
      {!offline && screen === 'title' && (
        <div className="overlay dim">
          <div className="title-box">
            <h1 className="logo">PIXEL<br />POND</h1>
            <div className="tagline">a cozy fishing adventure</div>
            <div className="menu">
              {save?.has_save && (
                <Btn className="big" onClick={continueGame}>Continue <span className="small">{save.name || 'Farmer'} · Day {save.day} · {save.gold}g</span></Btn>
              )}
              <Btn className="big" onClick={newGame} disabled={!save}>New Game</Btn>
              <Btn onClick={() => setScreen('howto-title')}>How to Play</Btn>
              <Btn onClick={toggleFullscreen}>Fullscreen [F]</Btn>
            </div>
          </div>
          {askNew && (
            <div className="overlay" onClick={() => setAskNew(false)}>
              <div className="panel modal confirm-box" onClick={(e) => e.stopPropagation()}>
                <h2>Start a new game?</h2>
                <p>Your current save ({save?.name || 'Farmer'}, Day {save?.day}) will be erased.</p>
                <div className="row">
                  <Btn className="big" onClick={() => { setAskNew(false); setScreen('create'); }}>Yes, start over</Btn>
                  <Btn className="big" onClick={() => setAskNew(false)}>Cancel</Btn>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------------- character creator ---------------- */}
      {screen === 'create' && (
        <div className="overlay dim">
          <CharacterCreator onDone={createCharacter} onBack={() => setScreen('title')} />
        </div>
      )}

      {/* ---------------- instructions ---------------- */}
      {(screen === 'howto' || screen === 'howto-title') && (
        <div className="overlay dim">
          <div className="panel modal">
            <HowTo />
            <div className="row">
              {screen === 'howto'
                ? <Btn className="big" onClick={() => { setScreen('game'); toast('Day 1 - welcome to Pixel Pond!'); }}>Start Playing!</Btn>
                : <Btn onClick={() => setScreen('title')}>Back</Btn>}
            </div>
          </div>
        </div>
      )}

      {/* ---------------- in-game HUD ---------------- */}
      {screen === 'game' && save && (
        <>
          <div className="hud">
            <div className="panel clock">
              <div>{save.name || 'Farmer'}</div>
              <div className="small">{cap(seasonOf(save.day))} · {WEEKDAYS[(save.day - 1) % 7]}. {((save.day - 1) % 28) + 1}</div>
              <div className="small">{area}</div>
              <div className="row">
                <Sprite shape={save.weather === 'rain' ? 'rain' : 'sun'} scale={2} />
                <span>{fmtTime(clock)}</span>
              </div>
            </div>
            <div className="panel gold row"><Sprite shape="coin" scale={2} /> {save.gold}g</div>
          </div>

          <div className="topbar">
            <Btn onClick={() => setModal('pause')}>Menu [Esc]</Btn>
          </div>

          <div className="energy" title={`Energy ${energy}/${MAX_ENERGY}`}>
            <div className="energy-bar">
              <div
                className="energy-fill"
                style={{
                  height: `${(energy / MAX_ENERGY) * 100}%`,
                  background: energy > 50 ? '#5ad84a' : energy > 20 ? '#f0c030' : '#e84a3a',
                }}
              />
            </div>
            <div className="energy-label">E</div>
          </div>

          {tut >= 0 && TUTORIAL[tut] && !modal && (
            <Tutorial step={tut} onSkip={() => setTutorial(-1)} onFinish={() => setTutorial(-1)} />
          )}

          <div className="toasts">{toasts.map((t) => <div key={t.id} className="toast">{t.text}</div>)}</div>

          <div className="bottom">
            {hintText && <div className="hint">{hintText}</div>}
            <div className="hotbar">
              {TOOLS.map((t, i) => (
                <button
                  key={t}
                  className={'slot-btn' + (tool === t ? ' active' : '')}
                  title={TOOL_NAMES[t]}
                  onClick={(e) => { e.currentTarget.blur(); gameRef.current?.setTool(t); }}
                >
                  <span className="num">{i + 1}</span>
                  <Sprite shape={t} scale={3} />
                </button>
              ))}
              {(res.wood > 0 || res.stone > 0 || res.ore > 0) && <div className="divider" />}
              {[['wood', 'Wood'], ['stone', 'Stone'], ['ore', 'Copper Ore']].filter(([k]) => res[k] > 0).map(([k, label]) => (
                <div key={k} className="slot-btn static" title={label}>
                  <Sprite shape={k} scale={3} /><span className="count">{res[k]}</span>
                </div>
              ))}
              <div className="divider" />
              <button className="slot-btn menu-slot" title="Backpack [B]" onClick={(e) => { e.currentTarget.blur(); setBagTab('items'); setModal('bag'); }}>
                <span className="num">B</span><Sprite shape="bag" scale={3} />
              </button>
              <button className="slot-btn menu-slot" title="Crafting [C]" onClick={(e) => { e.currentTarget.blur(); setModal('craft'); }}>
                <span className="num">C</span><Sprite shape="hammer" scale={3} />
              </button>
              <button className="slot-btn menu-slot" title="Quests [Q]" onClick={(e) => { e.currentTarget.blur(); setBagTab('quests'); setModal('bag'); }}>
                <span className="num">Q</span><Sprite shape="scroll" scale={3} />
              </button>
            </div>
            <div className="tool-name">{TOOL_NAMES[tool]}</div>
          </div>

          {card && (
            <div className="card panel">
              <Sprite shape={card.fish.shape} colors={card.fish.colors} scale={5} />
              <div>
                <div className="title">{card.fish.trash ? 'You fished up' : 'You caught'} {card.fish.name}!</div>
                <div>{card.item.size} cm · {card.item.price}g</div>
                <div className="badges">
                  {card.first_catch && <span className="badge new">NEW!</span>}
                  {card.new_record && <span className="badge rec">RECORD!</span>}
                  {card.item.perfect && <span className="badge perf">PERFECT</span>}
                </div>
              </div>
            </div>
          )}

          {modal === 'talk' && talkTo && (
            <Dialogue
              key={talkTo + quests.length}
              npc={NPC_BY_ID[talkTo]}
              quests={quests}
              storyIdx={save.stories?.[talkTo] || 0}
              onStory={(id) => api.story(id).then(applyState).catch(() => {})}
              onChoice={questChoice}
              onClose={() => setModal(null)}
            />
          )}

          {modal && modal !== 'talk' && (
            <div className="overlay" onClick={() => setModal(null)}>
              <div className="panel modal" onClick={(e) => e.stopPropagation()}>
                {modal === 'pause' && (
                  <div className="pause">
                    <h2>Paused</h2>
                    <div className="menu">
                      <Btn className="big" onClick={() => setModal(null)}>Continue</Btn>
                      <Btn className="big" onClick={() => saveGame(false)}>Save Game</Btn>
                      <Btn onClick={() => setModal('help')}>How to Play</Btn>
                      <Btn onClick={toggleFullscreen}>Fullscreen [F]</Btn>
                      <Btn className="danger" onClick={exitToTitle}>Save &amp; Exit to Title</Btn>
                    </div>
                  </div>
                )}
                {modal === 'help' && (
                  <>
                    <HowTo />
                    <Btn onClick={() => setModal(null)}>Back to game</Btn>
                  </>
                )}
                {modal === 'bed' && (
                  <div className="pause">
                    <h2>Go to bed?</h2>
                    <p>Sleep until morning. Your energy will be restored and the game saved.</p>
                    <div className="menu">
                      <Btn onClick={() => { setModal(null); sleep(false); }}>Yes, sleep</Btn>
                      <Btn onClick={() => setModal(null)}>Not yet</Btn>
                    </div>
                  </div>
                )}
                {modal === 'craft' && <TutEv ev="craft" fire={tutEvent} />}
                {modal === 'bag' && <TutEv ev="bag" fire={tutEvent} />}
                {modal === 'craft' && <Crafting recipes={recipes} save={save} onCraft={craft} onPlace={placeItem} />}
                {modal === 'obj' && (() => {
                  const o = (save.objects || []).find((x) => x.id === objId);
                  if (!o) return null;
                  return o.kind === 'chest'
                    ? <ChestView obj={o} save={save} byId={byId} onMove={moveChest} onPickup={pickupObj} />
                    : <ObjectView obj={o} recipes={recipes} onPickup={pickupObj} />;
                })()}
                {modal === 'bag' && (
                  <Backpack tab={bagTab} setTab={setBagTab} save={save} byId={byId} catalog={catalog} quests={quests} onEat={eat} fmtTime={fmtTime} />
                )}
                {modal === 'ship' && <ShippingBin save={save} byId={byId} onShip={ship} />}
                {modal === 'shop' && <Shop save={save} onBuy={buy} />}

              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function TutEv({ ev, fire }) {
  useEffect(() => { fire(ev); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function HowTo() {
  return (
    <>
      <h2>How to Play</h2>
      <div className="howto">
        <div>
          <h3>Moving</h3>
          <ul>
            <li><b>WASD / Arrows</b> walk, hold <b>SHIFT</b> to run</li>
            <li><b>M</b> world map</li>
            <li>Explore ponds, the river and the beach. Each has different fish.</li>
          </ul>
          <h3>Tools</h3>
          <ul>
            <li><b>1</b> Fishing Rod · <b>2</b> Axe · <b>3</b> Pickaxe (or mouse wheel)</li>
            <li><b>Axe</b>: face a tree, press <b>SPACE</b> to chop for wood</li>
            <li><b>Pickaxe</b>: break rocks for stone and orange-speckled rocks for copper ore</li>
            <li>Find the <b>Crystal Cave</b> in the Rocky Peaks (north-east)!</li>
            <li>Stumps sometimes regrow overnight.</li>
            <li>Walk over <b>forage</b> (shells, berries, mushrooms, quartz) to pick it up. New ones appear daily.</li>
            <li>Sell things in the <b>shipping bin</b> by your cabin. You get paid the next morning.</li>
            <li>Visit the <b>Shop</b> south of the pond for rod upgrades and snacks.</li>
            <li>Every 28 days the <b>season</b> changes. Some fish only appear in certain seasons.</li>
            <li>Tools use <b>energy</b> (bar at bottom-right). <b>Eat</b> fish from your bag, or go home (face your door, press <b>SPACE</b>) and click your <b>bed</b> to sleep.</li>
          </ul>
        </div>
        <div>
          <h3>Fishing</h3>
          <ul>
            <li>Face water, <b>hold SPACE</b> to charge, release to cast. Farther = deeper = rarer fish.</li>
            <li>When <b>!</b> appears, press <b>SPACE</b> fast.</li>
            <li><b>Hold SPACE</b> to lift the green bar. Keep the fish inside until the meter fills.</li>
            <li>Never lose it = <b>PERFECT</b> (+25% price).</li>
          </ul>
          <h3>Menus</h3>
          <ul>
            <li><b>C</b> crafting: make chests, campfires, lanterns, benches from wood, stone and ore</li>
            <li><b>B</b> backpack · <b>Q</b> quests · <b>J</b> fish journal · <b>ESC</b> pause / save · <b>F</b> fullscreen</li>
            <li>Talk to villagers with <b>SPACE</b>. A <b>!</b> means they have a quest, a <b>?</b> means you can turn one in.</li>
          </ul>
        </div>
      </div>
    </>
  );
}

function Bag({ save, byId, onEat }) {
  const items = [...save.inventory].reverse();
  const res = { wood: 0, stone: 0, ore: 0, ...(save.resources || {}) };
  return (
    <>
      <h2>Bag</h2>
      <p className="small">Sell things by putting them in the <b>shipping bin</b> next to your cabin.</p>
      <h3>Materials</h3>
      <div className="grid">
        {Object.keys(RES_PRICE).map((k) => (
          <div key={k} className="slot">
            <Sprite shape={k} scale={3} />
            <div className="name">{RES_NAME[k]} x{res[k]}</div>
            <div className="small">{RES_PRICE[k]}g each</div>
          </div>
        ))}
      </div>
      <h3>Items</h3>
      {items.length === 0 ? <p>Nothing yet. Go fishing or foraging!</p> : (
        <div className="grid">
          {items.map((i) => {
            const f = byId[i.fish_id];
            if (!f) return null;
            const edible = !f.trash && (!f.forage || f.edible);
            return (
              <div key={i.uid} className="slot" title={f.desc}>
                <Sprite shape={f.shape} colors={f.colors} scale={3} />
                <div className="name">{f.name}{i.perfect && ' ★'}</div>
                <div className="small">{f.forage ? 'forage' : `${i.size}cm`} · {i.price}g</div>
                {edible && <Btn className="mini" onClick={() => onEat(i.uid)}>Eat</Btn>}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function ShippingBin({ save, byId, onShip }) {
  const items = [...save.inventory].reverse();
  const res = { wood: 0, stone: 0, ore: 0, ...(save.resources || {}) };
  const shipped = save.shipped || [];
  const pending = shipped.reduce((s, i) => s + i.price, 0);
  return (
    <>
      <h2>Shipping Bin</h2>
      <p className="small">Items placed here are sold overnight. You get paid when you wake up.</p>
      <div className="ship-total">In the bin: <b>{shipped.length}</b> lots · <b>{pending}g</b> tomorrow</div>
      <h3>Materials</h3>
      <div className="grid">
        {Object.keys(RES_PRICE).map((k) => (
          <div key={k} className="slot">
            <Sprite shape={k} scale={3} />
            <div className="name">{RES_NAME[k]} x{res[k]}</div>
            <Btn className="mini" disabled={!res[k]} onClick={() => onShip({ resource: k })}>Ship all {res[k] * RES_PRICE[k]}g</Btn>
          </div>
        ))}
      </div>
      <h3>Items</h3>
      {items.length === 0 ? <p>Your bag is empty.</p> : (
        <div className="grid">
          {items.map((i) => {
            const f = byId[i.fish_id];
            if (!f) return null;
            return (
              <div key={i.uid} className="slot" title={f.desc}>
                <Sprite shape={f.shape} colors={f.colors} scale={3} />
                <div className="name">{f.name}{i.perfect && ' ★'}</div>
                <Btn className="mini" onClick={() => onShip({ uids: [i.uid] })}>Ship {i.price}g</Btn>
              </div>
            );
          })}
        </div>
      )}
      {items.length > 0 && <Btn onClick={() => onShip({})}>Ship all items ({items.reduce((s, i) => s + i.price, 0)}g)</Btn>}
    </>
  );
}

function Shop({ save, onBuy }) {
  const rod = save.rod || 0;
  return (
    <>
      <h2>Pond &amp; Tackle Shop</h2>
      <p className="small">Welcome! You have <b>{save.gold}g</b>.</p>
      <div className="grid">
        {SHOP_ITEMS.map((it) => {
          const owned = it.rod && rod >= it.rod;
          const locked = it.rod && rod < it.rod - 1;
          return (
            <div key={it.id} className="slot">
              <Sprite shape={it.icon} scale={3} colors={it.id === 'rod2' ? { b: '#8a6ad8', d: '#4a2a7a', g: '#e8e0ff', l: '#ffffff' } : it.id === 'rod1' ? { b: '#e8e8e8', d: '#5a5a63', g: '#d8843a', l: '#ffffff' } : it.id === 'tonic' ? { b: '#5ad84a', l: '#e8ffe0', d: '#2a8a2a', f: '#5ad84a' } : { b: '#d8a050', d: '#a86a30', o: '#f0d090' }} />
              <div className="name">{it.name}</div>
              <div className="small">{it.desc}</div>
              {owned ? <span className="small"><b>Owned</b></span>
                : locked ? <span className="small">Buy the Fiberglass Rod first</span>
                  : <Btn className="mini" disabled={save.gold < it.price} onClick={() => onBuy(it)}>Buy {it.price}g</Btn>}
            </div>
          );
        })}
      </div>
    </>
  );
}

function Journal({ save, catalog }) {
  const fish = catalog.filter((f) => !f.trash && !f.forage);
  const caught = fish.filter((f) => save.collection[f.id]).length;
  const hrs = ([a, b]) => `${fmtTime(a * 60)}-${fmtTime((b % 24) * 60)}`;
  return (
    <>
      <h2>Fish Journal ({caught}/{fish.length})</h2>
      <div className="grid">
        {fish.map((f) => {
          const c = save.collection[f.id];
          return (
            <div key={f.id} className="slot" title={c ? f.desc : ''}>
              <Sprite shape={f.shape} colors={f.colors} scale={3} silhouette={!c} />
              <div className="name">{c ? f.name : '???'}</div>
              <div className="small">
                {c ? `x${c.count} · best ${c.best_size}cm`
                  : `${f.areas.join('/')} · ${f.seasons.length === 4 ? 'all year' : f.seasons.join('/')} · ${hrs(f.hours)} · ${f.weather.length === 2 ? 'any weather' : f.weather[0]}${f.min_depth >= 0.5 ? ' · deep' : ''}`}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
