import { useEffect, useRef, useState, useCallback } from 'react';
import { G } from './engine.js';
import './scenes.js';
import { audio } from './audio.js';
import { bridge, useBridge, toast } from './bridge.js';
import { api, SLOTS } from './api.js';
import { portrait, nullPortrait, icon } from './art.js';
import CharCreator from './CharCreator.jsx';
import { TouchControls, PadKeyboard, useLayout, PhoneDiagram } from './Controls.jsx';
import { startInput, tap, getLayout, setLayout, autoTouch, isTouch } from './input.js';
import { LOOKS, ITEMS, LORE, HIDDEN_LORE, ACH, ENDINGS, CHAPTERS, CREDITS } from './story.js';

const SPEED = { slow: 45, normal: 24, fast: 10, instant: 0 };
const fmtTime = (s) => { s = Math.round(s || 0); const m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, '0')}`; };
const fmtDate = (d) => (d ? new Date(d).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
const sfx = (n, o) => audio.sfx(n, o);
const isAdvance = (k) => k === ' ' || k === 'Enter' || k === 'e' || k === 'E';

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}

// ============================================================ shared bits
function Canvas({ draw, w, h, className, animate }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    let raf = 0;
    const tick = () => {
      x.clearRect(0, 0, w, h);
      draw(x, performance.now() / 1000);
      if (animate) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [draw, w, h, animate]);
  return <canvas ref={ref} width={w} height={h} className={className} />;
}

function Portrait({ look }) {
  const draw = useCallback((x, t) => {
    if (look === 'null') x.drawImage(nullPortrait(t), 0, 0, 32, 32, 0, 0, 64, 64);
    else if (LOOKS[look]) x.drawImage(portrait(look, LOOKS[look]), 0, 0, 32, 32, 0, 0, 64, 64);
  }, [look]);
  return <Canvas draw={draw} w={64} h={64} className="portrait" animate={look === 'null'} />;
}

function Icon({ kind, size = 36 }) {
  const draw = useCallback((x) => x.drawImage(icon(kind), 0, 0, 18, 18, 0, 0, 36, 36), [kind]);
  return <Canvas draw={draw} w={36} h={36} className="icon" style={{ width: size }} />;
}

// menu with keyboard + mouse navigation
function Menu({ items, onBack, className = '' }) {
  const [sel, setSel] = useState(() => Math.max(0, items.findIndex((i) => !i.disabled)));
  useEffect(() => {
    const onKey = (e) => {
      const k = e.key;
      if (k === 'ArrowDown' || k === 's' || k === 'ArrowUp' || k === 'w') {
        e.preventDefault();
        const d = k === 'ArrowDown' || k === 's' ? 1 : -1;
        setSel((s) => {
          let n = s;
          for (let i = 0; i < items.length; i++) { n = (n + d + items.length) % items.length; if (!items[n].disabled) break; }
          return n;
        });
        sfx('move');
      } else if (k === 'Enter' || k === ' ' || k === 'e') {
        e.preventDefault();
        const it = items[sel];
        if (it && !it.disabled) { sfx('select'); it.on(); }
      } else if ((k === 'Escape' || k === 'Backspace') && onBack) { e.preventDefault(); sfx('back'); onBack(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [items, sel, onBack]);
  return (
    <div className={'menu ' + className}>
      {items.map((it, i) => (
        <button key={it.label} className={'mbtn' + (i === sel ? ' sel' : '')} disabled={it.disabled}
          onMouseEnter={() => !it.disabled && setSel(i)} onClick={() => { sfx('select'); it.on(); }}>
          <span className="caret">{i === sel ? '>' : ' '}</span>{it.label}{it.note && <small>{it.note}</small>}
        </button>
      ))}
    </div>
  );
}

function useEsc(fn) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); sfx('back'); fn(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fn]);
}

function Panel({ title, onClose, children, wide, className = '' }) {
  useEsc(onClose);
  return (
    <div className="overlay">
      <div className={'mbox' + (wide ? ' wide' : '') + (className ? ' ' + className : '')}>
        <h2 className="glitchtext" data-text={title}>{title}</h2>
        {children}
        <button className="mbtn close" onClick={() => { sfx('back'); onClose(); }}>{'< Back'} <small className="k-kb">ESC</small></button>
      </div>
    </div>
  );
}

// ============================================================ sub screens
function Settings({ onClose }) {
  const [s, setS] = useState({ ...G.settings });
  const set = (k, v) => { G.setSetting(k, v); setS({ ...G.settings }); sfx('move'); };
  const slider = (k, label) => (
    <div className="row">
      <label>{label}</label>
      <input type="range" min="0" max="1" step="0.05" value={s[k]} onChange={(e) => set(k, Number(e.target.value))} />
      <span className="val">{Math.round(s[k] * 100)}%</span>
    </div>
  );
  const toggle = (k, label) => (
    <div className="row">
      <label>{label}</label>
      <button className={'tog' + (s[k] ? ' on' : '')} onClick={() => set(k, !s[k])}>{s[k] ? 'ON' : 'OFF'}</button>
    </div>
  );
  return (
    <Panel title="SETTINGS" onClose={onClose}>
      <div className="settings">
        {slider('master', 'Master volume')}
        {slider('music', 'Music volume')}
        {slider('sfx', 'Sound effects')}
        <div className="row">
          <label>Text speed</label>
          <div className="seg">
            {Object.keys(SPEED).map((k) => <button key={k} className={s.text === k ? 'on' : ''} onClick={() => set('text', k)}>{k}</button>)}
          </div>
        </div>
        <div className="row"><label>Fullscreen</label><button className="tog" onClick={toggleFullscreen}>TOGGLE</button></div>
        {toggle('shake', 'Screen shake')}
        {toggle('reduceFlash', 'Reduce flashing effects')}
        {toggle('marker', 'Objective arrow')}
        <div className="row">
          <label>Layout</label>
          <div className="seg">
            {[['pc', 'PC'], ['phone', 'Phone']].map(([k, l]) => <button key={k} className={(getLayout() || (autoTouch() ? 'phone' : 'pc')) === k ? 'on' : ''} onClick={() => { setLayout(k); setS({ ...G.settings }); sfx('move'); }}>{l}</button>)}
          </div>
        </div>
      </div>
    </Panel>
  );
}

function Controls({ onClose }) {
  const rows = [
    ['WASD / Arrow keys', 'Move'], ['SHIFT (hold)', 'Run'], ['E', 'Interact / examine'], ['SPACE / ENTER / E', 'Continue dialogue'], ['Arrow keys + ENTER', 'Pick an answer'],
    ['Q', 'Inventory & journal'], ['ESC', 'Pause menu'], ['TAB', 'Skip a cutscene you have seen before'], ['Tall grass', 'Hides you from the Null. Stand still when it is close.'],
  ];
  const pad = [
    ['D-pad / Left stick', 'Move, pick answers, move between buttons'], ['LT / RT (hold)', 'Run'], ['A', 'Interact / continue / select'], ['B', 'Back / close'],
    ['X', 'Skip a cutscene you have seen before'], ['Y / SELECT', 'Inventory & journal'], ['START', 'Pause menu'], ['LB / RB', 'Switch tabs, turn your character'],
  ];
  const touch = [
    ['D-pad', 'Move (slide your thumb to turn)'], ['A', 'Interact / continue (glows when something is usable)'], ['B', 'Hold to run · back / close in menus'],
    ['X', 'Journal: what to do next'], ['Y', 'Bag: items & notes'], ['RUN', 'Keep running on / off'], ['HINT', 'Show your next goal'], ['MENU', 'Pause menu'],
    ['Tap', 'Dialogue, answers and menu buttons can be tapped directly'],
  ];
  return (
    <Panel title="CONTROLS" onClose={onClose}>
      <h3 className="ch">KEYBOARD</h3>
      <table className="ctable"><tbody>{rows.map(([a, b]) => <tr key={a}><td><kbd>{a}</kbd></td><td>{b}</td></tr>)}</tbody></table>
      <h3 className="ch">CONTROLLER</h3>
      <table className="ctable"><tbody>{pad.map(([a, b]) => <tr key={a}><td><kbd>{a}</kbd></td><td>{b}</td></tr>)}</tbody></table>
      <h3 className="ch">TOUCH</h3>
      <table className="ctable"><tbody>{touch.map(([a, b]) => <tr key={a}><td><kbd>{a}</kbd></td><td>{b}</td></tr>)}</tbody></table>
    </Panel>
  );
}

function Credits({ onClose }) {
  return (
    <Panel title="CREDITS" onClose={onClose}>
      <div className="credits-static">
        {CREDITS.map(([a, b], i) => <div key={i}><b>{a}</b>{b && <span>{b}</span>}</div>)}
      </div>
    </Panel>
  );
}

function Achievements({ onClose }) {
  const got = G.persist.ach;
  return (
    <Panel title="ACHIEVEMENTS" onClose={onClose} wide>
      <div className="ach-grid">
        {Object.entries(ACH).map(([k, a]) => (
          <div key={k} className={'ach' + (got[k] ? ' got' : '')}>
            <b>{got[k] ? a.name : '???'}</b>
            <span>{got[k] || k === 'first_contact' || k === 'lost_memory' ? a.desc : 'Locked'}</span>
          </div>
        ))}
      </div>
      <p className="muted">{Object.keys(got).length} / {Object.keys(ACH).length} unlocked · achievements carry over to every new playthrough</p>
    </Panel>
  );
}

function Gallery({ onClose, onView }) {
  const got = G.persist.endings;
  return (
    <Panel title="ENDING GALLERY" onClose={onClose} wide>
      <div className="gallery">
        {Object.entries(ENDINGS).map(([k, e]) => (
          <button key={k} className={'gcard e' + k + (got[k] ? ' got' : '')} disabled={!got[k]} onClick={() => onView(k)}>
            <b>{got[k] ? e.title : `ENDING ${k} — ???`}</b>
            <span>{got[k] ? e.desc : e.hint ? `Hint: ${e.hint}` : 'Not yet reached.'}</span>
            {got[k] && <em>View ending</em>}
          </button>
        ))}
      </div>
    </Panel>
  );
}

function Archive({ onClose, runOnly }) {
  const found = runOnly ? G.flags.lore || {} : G.persist.lore;
  const keys = Object.keys(LORE).filter((k) => found[k]);
  const [sel, setSel] = useState(keys[0] || null);
  const hidden = HIDDEN_LORE.filter((k) => G.persist.lore[k]).length;
  return (
    <Panel title="MEMORY ARCHIVE" onClose={onClose} wide>
      <p className="muted">Hidden files discovered: {hidden} / {HIDDEN_LORE.length}</p>
      <div className="split">
        <div className="list">
          {Object.keys(LORE).map((k) => (
            <button key={k} disabled={!found[k]} className={(sel === k ? 'on ' : '') + (LORE[k].hidden ? 'hid' : '')} onClick={() => { setSel(k); sfx('move'); }}>
              {found[k] ? LORE[k].title : '— corrupted —'}
            </button>
          ))}
        </div>
        <div className="detail">
          {sel ? <><h3>{LORE[sel].title}</h3><pre>{G.fmt(LORE[sel].text)}</pre></> : <p className="muted">Nothing recovered yet.</p>}
        </div>
      </div>
    </Panel>
  );
}

function Saves({ mode, onClose, onLoaded }) {
  const [slots, setSlots] = useState(null);
  const [msg, setMsg] = useState('');
  const refresh = () => api.slots().then(setSlots);
  useEffect(() => { refresh(); }, []);
  const doSave = async (slot) => {
    if (!G.canSave()) { setMsg('You can\'t save right now.'); sfx('error'); return; }
    await G.saveTo(slot);
    sfx('chime');
    setMsg(`Saved to slot ${slot}.`);
    refresh();
  };
  const doLoad = async (slot) => {
    const data = await api.load(slot);
    if (!data) { setMsg('That slot is empty.'); return; }
    sfx('select');
    onLoaded(data);
  };
  const del = async (slot) => { await api.del(slot); sfx('back'); refresh(); };
  return (
    <Panel title={mode === 'save' ? 'SAVE GAME' : 'LOAD GAME'} onClose={onClose} wide>
      {!slots ? <p className="muted">Reading save files...</p> : (
        <div className="slots">
          {slots.map(({ slot, meta }) => {
            const canSave = mode === 'save' && slot !== 'auto';
            return (
              <div key={slot} className={'slot' + (meta ? '' : ' empty')}>
                <div className="sname">{slot === 'auto' ? 'AUTOSAVE' : `SLOT ${slot}`}</div>
                {meta ? (
                  <div className="smeta">
                    <b>{meta.name ? `${meta.name} · ` : ''}Chapter {meta.chapter}: {meta.chapterName}</b>
                    <span>{meta.place} · {fmtTime(meta.playtime)} played · {fmtDate(meta.date)}</span>
                  </div>
                ) : <div className="smeta"><span>— empty —</span></div>}
                <div className="sbtns">
                  {mode === 'load' && meta && <button className="mbtn" onClick={() => doLoad(slot)}>Load</button>}
                  {canSave && <button className="mbtn" onClick={() => doSave(slot)}>{meta ? 'Overwrite' : 'Save'}</button>}
                  {meta && slot !== 'auto' && mode === 'load' && <button className="mbtn danger" onClick={() => del(slot)}>Delete</button>}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {msg && <p className="msg">{msg}</p>}
    </Panel>
  );
}

function Inventory({ onClose }) {
  const ui = useBridge();
  const [tab, setTab] = useState(() => bridge.get().invTab || 'items');
  const inv = G.inv;
  const items = inv.filter((k) => ITEMS[k] && ITEMS[k].kind !== 'note');
  const notes = Object.keys(LORE).filter((k) => G.flags.lore?.[k]);
  const [sel, setSel] = useState(null);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'q' || e.key === 'Q') { e.preventDefault(); onClose(); }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const tabs = ['items', 'notes', 'quests', 'archive'];
        const i = tabs.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1);
        setTab(tabs[(i + tabs.length) % tabs.length]); setSel(null); sfx('move');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, onClose]);
  const ob = ui.objective || {};
  const frags = ['fragment1', 'fragment2', 'fragment3'];
  return (
    <Panel title="INVENTORY" onClose={onClose} wide className="inv">
      <div className="tabs">
        {[['items', 'Items'], ['notes', 'Notes'], ['quests', 'Journal'], ['archive', 'Archive']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setSel(null); sfx('move'); }}>{l}</button>
        ))}
      </div>
      <div className="invbody">
      {tab === 'items' && (
        <>
          <div className="fragbar">
            {frags.map((k, i) => <div key={k} className={'frag' + (inv.includes(k) ? ' got' : '')}>{inv.includes(k) ? <Icon kind="fragment" /> : <span>{i + 1}</span>}</div>)}
            <span className="muted">Memory fragments {frags.filter((k) => inv.includes(k)).length}/3</span>
          </div>
          <div className="split">
            <div className="grid">
              {items.length === 0 && <p className="muted">Your pockets are empty.</p>}
              {items.map((k) => (
                <button key={k} className={'cell' + (sel === k ? ' on' : '')} onClick={() => { setSel(k); sfx('move'); }} title={ITEMS[k].name}>
                  <Icon kind={ITEMS[k].icon} />
                </button>
              ))}
            </div>
            <div className="detail">
              {sel ? (<><h3>{ITEMS[sel].name}</h3><p>{ITEMS[sel].desc}</p>{ITEMS[sel].lore && <pre>{G.fmt(LORE[ITEMS[sel].lore].text)}</pre>}</>) : <p className="muted">Select an item.</p>}
            </div>
          </div>
        </>
      )}
      {tab === 'notes' && (
        <div className="split">
          <div className="list">
            {notes.length === 0 && <p className="muted">No notes or documents yet.</p>}
            {notes.map((k) => <button key={k} className={(sel === k ? 'on ' : '') + (LORE[k].hidden ? 'hid' : '')} onClick={() => { setSel(k); sfx('move'); }}>{LORE[k].title}</button>)}
          </div>
          <div className="detail">{sel && LORE[sel] ? <><h3>{LORE[sel].title}</h3><pre>{G.fmt(LORE[sel].text)}</pre></> : <p className="muted">Select a document to reread it.</p>}</div>
        </div>
      )}
      {tab === 'quests' && (
        <div className="quests">
          <h3>Chapter {ob.chapter}: {CHAPTERS[ob.chapter] || ''}</h3>
          <div className="q main">◆ {ob.main}</div>
          {(ob.opt || []).map((o) => <div key={o} className="q">◇ {o}</div>)}
          {(ob.sec || []).map((o) => <div key={o} className="q secret">✦ {o}</div>)}
          {ob.ready && <div className="q secret">✦ Something new is possible at the end.</div>}
          <h3 className="mt">Story so far</h3>
          <ul className="log">{storyLog().map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
      )}
      {tab === 'archive' && <ArchiveInline />}
      </div>
    </Panel>
  );
}

function ArchiveInline() {
  const keys = Object.keys(LORE).filter((k) => G.persist.lore[k]);
  const [sel, setSel] = useState(keys[0] || null);
  return (
    <div className="split">
      <div className="list">
        <p className="muted">Everything you have ever found, across every playthrough.</p>
        {keys.map((k) => <button key={k} className={(sel === k ? 'on ' : '') + (LORE[k].hidden ? 'hid' : '')} onClick={() => setSel(k)}>{LORE[k].title}</button>)}
      </div>
      <div className="detail">{sel ? <><h3>{LORE[sel].title}</h3><pre>{G.fmt(LORE[sel].text)}</pre></> : null}</div>
    </div>
  );
}

function storyLog() {
  const f = G.flags;
  const out = [];
  if (f.pcUsed) out.push('Woke up in a small room. The computer said: WELCOME BACK, PLAYER.');
  if (f.metMira) out.push('Met Mira at the north gate. She asked for three memory fragments.');
  if (f.millerGone) out.push('Watched the Miller house, and Gus, be deleted.');
  if (G.has('fragment1')) out.push('Took the first fragment. Everyone turned to stare.');
  if (f.gateOpen) out.push('Opened the gate with a forgotten name: ELLA.');
  if (f.forestNull) out.push('Saw the Null in the forest hollow.');
  if (f.metUnit07) out.push('Met Unit 07, a tutorial who hid from his own deletion.');
  if (f.unit07Helped) out.push("Returned Unit 07's music box.");
  if (f.termSolved) out.push('Woke the terminals: sun, moon, star.');
  if (f.hatchOpen) out.push('Opened the hatch. Mira glitched.');
  if (f.truth) out.push('Learned the truth: you are PLAYER_404.SAV, the last save file.');
  if (f.miraSecret) out.push("Read MIRA.SAV. She wants your save file.");
  if (f.miraRevealed) out.push('Mira asked for your file. The Null came.');
  if (f.coreOpen) out.push('Reached the core. It sent you back to the surface.');
  const rem = Object.entries(f.rem || {});
  if (rem.length) out.push(`Spoke to the town (${rem.length}/5): told ${rem.filter(([, v]) => v === 'truth').length} the truth, let ${rem.filter(([, v]) => v === 'rest').length} rest.`);
  if (f.cabinDone) out.push(f.giveMira ? 'In the cabin of Block 0, you told Mira you would give her your save.' : 'In the cabin of Block 0, you remembered the first fire.');
  if (f.finalArrived) out.push('Reached the final terminal.');
  return out.length ? out : ['Nothing yet. You only just woke up.'];
}

// ============================================================ in-game overlays
function Dialogue({ d, menuOpen }) {
  const [shown, setShown] = useState(0);
  const [sel, setSel] = useState(0);
  const parts = useRef({ clean: '', marks: [] });
  // strip markers: "~" = pause, "[g]" = glitch
  useEffect(() => {
    let clean = '';
    const marks = [];
    for (let i = 0; i < d.text.length; i++) {
      if (d.text.startsWith('[g]', i)) { marks.push({ at: clean.length, g: true }); i += 2; continue; }
      if (d.text[i] === '~') { marks.push({ at: clean.length, p: true }); continue; }
      clean += d.text[i];
    }
    parts.current = { clean, marks };
    setSel(0);
    const spd = SPEED[G.settings.text] ?? 24;
    if (!spd) { setShown(clean.length); return undefined; }
    setShown(0);
    let i = 0, timer = 0, dead = false;
    const step = () => {
      if (dead) return;
      const mk = marks.filter((m) => m.at === i && !m.done);
      let delay = spd;
      for (const m of mk) {
        m.done = true;
        if (m.p) delay = 420;
        if (m.g) { G.glitch(0.25, 0.6); sfx('glitch', { vol: 0.6 }); }
      }
      if (mk.some((m) => m.p)) { timer = setTimeout(step, delay); return; }
      i++;
      setShown(i);
      if (d.pitch && i % 2 === 0 && clean[i - 1] !== ' ') sfx('blip', { pitch: d.pitch * (0.95 + Math.random() * 0.1), wave: d.wave });
      if (i < clean.length) timer = setTimeout(step, /[.,!?]/.test(clean[i - 1]) ? spd * 5 : spd);
    };
    timer = setTimeout(step, 60);
    return () => { dead = true; clearTimeout(timer); };
  }, [d]);
  const done = shown >= parts.current.clean.length;
  const finish = () => setShown(parts.current.clean.length);
  // choices ignore key presses for a moment so a quick double-tap can't pick an answer unseen
  const readyAt = useRef(0);
  useEffect(() => { if (done) readyAt.current = performance.now() + (d.choices ? 350 : 90); }, [done, d]);
  useEffect(() => {
    if (menuOpen) return undefined;
    const onKey = (e) => {
      if (d.choices && done) {
        if (performance.now() < readyAt.current || e.repeat) return;
        if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); setSel((s) => (s + 1) % d.choices.length); sfx('move'); }
        else if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); setSel((s) => (s - 1 + d.choices.length) % d.choices.length); sfx('move'); }
        else if (/^[1-9]$/.test(e.key) && Number(e.key) <= d.choices.length) { sfx('select'); d.resolve(Number(e.key) - 1); }
        else if (isAdvance(e.key)) { e.preventDefault(); sfx('select'); d.resolve(sel); }
        return;
      }
      if (isAdvance(e.key)) {
        e.preventDefault();
        if (e.repeat) return;
        if (!done) finish(); else if (performance.now() >= readyAt.current) d.resolve();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [d, done, sel, menuOpen]);
  const style = d.style || '';
  return (
    <div className={'dialogue ' + style} onClick={() => { if (!d.choices) { if (!done) finish(); else d.resolve(); } }}>
      {d.look && <Portrait look={d.look} />}
      <div className="dbody">
        {d.name && <div className="dname">{d.name}</div>}
        <div className="dtext">{parts.current.clean.slice(0, shown)}<span className="ghost">{parts.current.clean.slice(shown)}</span></div>
        {d.choices && done && (
          <div className="choices">
            {d.choices.map((c, i) => (
              <button key={c} className={i === sel ? 'sel' : ''} onMouseEnter={() => setSel(i)} onClick={(e) => { e.stopPropagation(); sfx('select'); d.resolve(i); }}>
                <span className="caret">{i === sel ? '>' : ' '}</span>{c}
              </button>
            ))}
          </div>
        )}
        {done && !d.choices && <div className="next">▼</div>}
      </div>
    </div>
  );
}

function Terminal({ t, menuOpen }) {
  const [n, setN] = useState(0);
  const [val, setVal] = useState('');
  const inp = useRef(null);
  const full = t.lines.join('\n');
  useEffect(() => {
    setN(0); setVal('');
    let i = 0, dead = false;
    const id = setInterval(() => {
      if (dead) return;
      i += 2;
      if (i % 6 === 0) sfx('key');
      setN(i);
      if (i >= full.length) clearInterval(id);
    }, 9);
    return () => { dead = true; clearInterval(id); };
  }, [t, full]);
  const done = n >= full.length;
  useEffect(() => { if (done && t.input) setTimeout(() => inp.current?.focus(), 30); }, [done, t.input]);
  useEffect(() => {
    if (menuOpen || t.input || t.auto) return undefined;
    const onKey = (e) => {
      if (isAdvance(e.key) || e.key === 'Escape') { e.preventDefault(); if (!done) setN(full.length); else t.resolve(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [t, done, full, menuOpen]);
  return (
    <div className="termwrap" onClick={() => { if (!t.input && !t.auto) { if (!done) setN(full.length); else t.resolve(); } }}>
      <div className={'terminal' + (t.red ? ' red' : '')}>
        <pre>{full.slice(0, n)}{!done && <span className="cursor">█</span>}</pre>
        {done && t.input && (
          <form onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); sfx('term'); t.resolve(val); }}>
            <span>{t.prompt} </span>
            <input ref={inp} value={val} maxLength={20} spellCheck={false} autoComplete="off"
              onChange={(e) => { setVal(e.target.value); sfx('key'); }}
              onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); t.resolve(null); } }} />
            <div className="hint"><span className="k-kb">ENTER to submit · ESC to cancel</span><span className="k-pad">Tap Enter / Go on the keyboard to submit · B to cancel</span></div>
          </form>
        )}
        {done && !t.input && !t.auto && <div className="hint blink">[ press <span className="k-kb">ENTER</span><span className="k-pad">A</span> ]</div>}
      </div>
    </div>
  );
}

function Doc({ doc, menuOpen }) {
  useEffect(() => {
    if (menuOpen) return undefined;
    let ready = false;
    const tm = setTimeout(() => { ready = true; }, 250);
    const onKey = (e) => { if (ready && (isAdvance(e.key) || e.key === 'Escape')) { e.preventDefault(); sfx('back'); doc.resolve(); } };
    window.addEventListener('keydown', onKey);
    return () => { clearTimeout(tm); window.removeEventListener('keydown', onKey); };
  }, [doc, menuOpen]);
  return (
    <div className="docwrap" onClick={() => doc.resolve()}>
      <div className={'doc ' + doc.style}>
        <h3>{doc.title}</h3>
        <pre>{doc.text}</pre>
        <div className="hint"><span className="k-kb">E / ENTER</span><span className="k-pad">A</span> to close</div>
      </div>
    </div>
  );
}

function Hud({ ui }) {
  const ob = ui.objective;
  return (
    <>
      {ob && (
        <div className="hud-obj">
          <div className="chap">CHAPTER {ob.chapter} · {CHAPTERS[ob.chapter]}</div>
          <div className="main">{ob.main}</div>
          {(ob.opt || []).slice(0, 3).map((o) => <div key={o} className="opt">{o}</div>)}
        </div>
      )}
      <div className="hud-keys"><kbd>Q</kbd> Inventory <kbd>ESC</kbd> Menu</div>
      {ui.hidden && <div className="hud-hidden">HIDDEN</div>}
      {ui.prompt && !ui.dialogue && <div className="prompt"><kbd><span className="k-kb">E</span><span className="k-pad">A</span></kbd> {ui.prompt}</div>}
    </>
  );
}

function ChapterCard({ card }) {
  return (
    <div className="card">
      <div className="cnum">CHAPTER {card.num}</div>
      <div className="ctitle glitchtext" data-text={card.title}>{card.title}</div>
    </div>
  );
}

function Toasts({ toasts }) {
  return <div className="toasts">{toasts.map((t) => <div key={t.id} className={'toast ' + t.kind}>{t.text}</div>)}</div>;
}

// ============================================================ endings
function EndingScreen({ ending, onDone }) {
  const E = ENDINGS[ending.id];
  const [phase, setPhase] = useState(0); // 0..lines, then credits
  useEffect(() => {
    audio.music({ A: 'endA', B: 'endB', C: 'endC', D: 'endC', E: 'endA' }[ending.id] || 'endA');
    const tms = [];
    const delays = ENDINGS[ending.id].lines.map((_, i) => 1500 + i * 6000).concat([1500 + ENDINGS[ending.id].lines.length * 6000]);
    delays.forEach((d, i) => tms.push(setTimeout(() => { setPhase(i + 1); if (ending.id === 'C' && i === 1) sfx('glitch'); }, d)));
    return () => tms.forEach(clearTimeout);
  }, [ending]);
  const creditsAt = E.lines.length + 1;
  useEffect(() => {
    const onKey = (e) => { if (phase >= creditsAt && (e.key === 'Enter' || e.key === 'Escape')) onDone(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, creditsAt, onDone]);
  const line = phase >= 1 && phase <= E.lines.length ? E.lines[phase - 1] : null;
  return (
    <div className={'ending e' + ending.id}>
      {line && <div key={phase} className={'eline' + (phase === 2 && ending.id === 'C' ? ' notfound' : '')}>{line}</div>}
      {phase >= creditsAt && (
        <div className="roll">
          <div className="etitle">{E.title}</div>
          <div className="scroll">
            {CREDITS.map(([a, b], i) => <div key={i} className="cr"><b>{a}</b>{b && <span>{b}</span>}</div>)}
            <div className="cr"><b>{E.lines[E.lines.length - 1]}</b></div>
          </div>
          <button className="mbtn" onClick={onDone}>Return to title <small>ENTER</small></button>
        </div>
      )}
    </div>
  );
}

// ============================================================ title
function Title({ onStart, onLoadData }) {
  const [panel, setPanel] = useState(null);
  const [slots, setSlots] = useState([]);
  const [confirmNew, setConfirmNew] = useState(false);
  const [view, setView] = useState(null);
  useEffect(() => { api.slots().then(setSlots); }, [panel]);
  const latest = slots.filter((s) => s.meta).sort((a, b) => b.meta.date - a.meta.date)[0];
  const close = useCallback(() => setPanel(null), []);
  if (view) return <EndingScreen ending={{ id: view, replay: true }} onDone={() => { setView(null); audio.music('menu'); }} />;
  if (panel === 'settings') return <Settings onClose={close} />;
  if (panel === 'controls') return <Controls onClose={close} />;
  if (panel === 'credits') return <Credits onClose={close} />;
  if (panel === 'ach') return <Achievements onClose={close} />;
  if (panel === 'gallery') return <Gallery onClose={close} onView={(k) => setView(k)} />;
  if (panel === 'archive') return <Archive onClose={close} />;
  if (panel === 'load') return <Saves mode="load" onClose={close} onLoaded={onLoadData} />;
  if (confirmNew) {
    return (
      <div className="overlay">
        <div className="mbox">
          <h2>NEW GAME?</h2>
          <p>Start again from the beginning. Your save slots, achievements, archive and endings are kept.</p>
          <Menu items={[{ label: 'Wake up', on: () => { setConfirmNew(false); onStart(); } }, { label: 'Cancel', on: () => setConfirmNew(false) }]} onBack={() => setConfirmNew(false)} />
        </div>
      </div>
    );
  }
  const items = [
    ...(latest ? [{ label: 'Continue', note: `${latest.meta.name ? latest.meta.name + " · " : ""}Ch.${latest.meta.chapter} · ${fmtTime(latest.meta.playtime)}`, on: () => setPanel('load') }] : []),
    { label: 'New Game', on: () => (latest ? setConfirmNew(true) : onStart()) },
    { label: 'Settings', on: () => setPanel('settings') },
    { label: 'Memory Archive', on: () => setPanel('archive') },
    { label: 'Achievements', on: () => setPanel('ach') },
    { label: 'Ending Gallery', on: () => setPanel('gallery') },
    { label: 'Controls', on: () => setPanel('controls') },
    { label: 'Credits', on: () => setPanel('credits') },
  ];
  return (
    <div className="title">
      <div className="logo">
        <div className="l404 glitchtext" data-text="404">404</div>
        <div className="lsub">THE FORGOTTEN WORLD</div>
        <div className="tag">Some things were never meant to be remembered.</div>
      </div>
      <Menu items={items} className="tmenu" />
      <div className="foot">{Object.keys(G.persist.endings).length}/{Object.keys(ENDINGS).length} endings · {Object.keys(G.persist.ach).length}/{Object.keys(ACH).length} achievements</div>
    </div>
  );
}

function PauseMenu({ onClose }) {
  const [panel, setPanel] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const close = useCallback(() => setPanel(null), []);
  const load = async (data) => { bridge.set({ menu: null }); await G.startGame(data); };
  if (panel === 'settings') return <Settings onClose={close} />;
  if (panel === 'controls') return <Controls onClose={close} />;
  if (panel === 'save') return <Saves mode="save" onClose={close} onLoaded={load} />;
  if (panel === 'load') return <Saves mode="load" onClose={close} onLoaded={load} />;
  if (panel === 'inv') return <Inventory onClose={close} />;
  if (confirm) {
    return (
      <div className="overlay">
        <div className="mbox">
          <h2>QUIT TO TITLE?</h2>
          <p>Unsaved progress since your last save will be lost. (The game autosaves at every chapter and at important moments.)</p>
          <Menu items={[{ label: 'Quit', on: () => G.quitToTitle() }, { label: 'Cancel', on: () => setConfirm(false) }]} onBack={() => setConfirm(false)} />
        </div>
      </div>
    );
  }
  return (
    <div className="overlay">
      <div className="mbox pause">
        <h2 className="glitchtext" data-text="PAUSED">PAUSED</h2>
        <div className="pinfo">{G.map?.name} · {fmtTime(G.playtime)} played</div>
        <Menu onBack={onClose} items={[
          { label: 'Resume', on: onClose },
          { label: 'How to Play', on: () => { onClose(); bridge.set({ tutorial: { resolve: () => bridge.set({ tutorial: null }) } }); } },
          { label: 'Inventory & Journal', on: () => setPanel('inv') },
          { label: 'Save Game', on: () => setPanel('save'), disabled: !G.canSave(), note: G.canSave() ? '' : 'not now' },
          { label: 'Load Game', on: () => setPanel('load') },
          { label: 'Settings', on: () => setPanel('settings') },
          { label: 'Controls', on: () => setPanel('controls') },
          { label: 'Quit to Title', on: () => setConfirm(true) },
        ]} />
      </div>
    </div>
  );
}

// ============================================================ how to play (shown at the start, skippable)
function howToPages() {
  const pad = document.body.classList.contains('dev-pad');
  if (!pad && isTouch()) return [
    { title: 'WELCOME', rows: [
      ['', 'You woke up somewhere you don\'t remember. These pages show you the buttons on your screen.'],
      ['', 'Skip them any time. Read them again from MENU: How to Play.'],
    ] },
    { title: 'YOUR BUTTONS', diagram: true, rows: [] },
    { title: 'MOVING', rows: [
      ['D-PAD', 'Walk. Slide your thumb around it to turn without lifting.'],
      ['B (hold)', 'Run while you hold it.'],
      ['RUN', 'Or tap RUN at the top to keep running on. Tap again to walk.'],
    ] },
    { title: 'USING THINGS', rows: [
      ['A', 'Talk, open doors, read and pick things up. Walk close until a name appears at the bottom.'],
      ['A glows', 'There is something you can use right now.'],
      ['A or tap', 'Continue a conversation. Tap an answer to choose it.'],
      ['B', 'Close a note or a terminal. Menus have their own Back button.'],
    ] },
    { title: 'MENUS', rows: [
      ['Y', 'Bag: your items and notes.'],
      ['X', 'Journal: what to do next, and the story so far.'],
      ['MENU', 'Pause: save, load and settings.'],
      ['SKIP', 'Appears in cutscenes you have already seen.'],
    ] },
    { title: 'IF YOU GET LOST', rows: [
      ['HINT', 'Tells you your next goal.'],
      ['→', 'A yellow arrow points the way. Turn it off in Settings.'],
      ['', 'Houses in town can be entered. Clues are everywhere.'],
    ] },
    { title: 'THE NULL', rows: [
      ['', 'Later, something will hunt you. If it sees you, hold B and run.'],
      ['', 'Tall grass hides you. Stand still in it while the Null is close.'],
      ['', 'If it catches you, you go back to a moment ago. Nothing is lost.'],
    ] },
  ];
  const K = (kb, gp) => (pad ? gp : kb);
  return [
    { title: 'WELCOME', rows: [
      ['', 'You woke up somewhere you don\'t remember. These pages show you how to get around.'],
      ['', 'Skip them any time. You can read them again from the pause menu: How to Play.'],
    ] },
    { title: 'MOVING', rows: [
      [K('WASD / ARROWS', 'D-PAD / STICK'), 'Walk around.'],
      [K('SHIFT (hold)', 'LT / RT (hold)'), 'Run.'],
    ] },
    { title: 'TALKING & LOOKING', rows: [
      [K('E', 'A'), 'Use, open, read or talk. Walk up to something until its name appears at the bottom of the screen.'],
      [K('E / SPACE / ENTER', 'A'), 'Continue a conversation.'],
      [K('ARROWS + ENTER', 'D-PAD + A'), 'Pick an answer.'],
    ] },
    { title: 'MENUS', rows: [
      [K('Q', 'Y'), 'Inventory: items, notes, and the Journal (what to do next).'],
      [K('ESC', 'START'), 'Pause: save, load, settings.'],
      [K('TAB', 'X'), 'Skip a cutscene you have already seen.'],
    ] },
    { title: 'IF YOU GET LOST', rows: [
      ['→', 'A yellow arrow points to your next goal. You can turn it off in Settings.'],
      ['', 'The box in the top-left always says what to do next.'],
      ['', 'Houses in town can be entered. Look around: clues are everywhere.'],
    ] },
    { title: 'THE NULL', rows: [
      ['', 'Later, something will hunt you. If it sees you, run.'],
      ['', 'Tall grass hides you. Stand still in it while the Null is close.'],
      ['', 'If it catches you, you go back to a moment ago. Nothing is lost.'],
    ] },
  ];
}

function HowToPlay({ t }) {
  const [i, setI] = useState(0);
  const pages = howToPages();
  const last = i === pages.length - 1;
  const next = useCallback(() => { sfx('select'); if (last) t.resolve(); else setI((n) => n + 1); }, [last, t]);
  const prev = useCallback(() => { if (i > 0) { sfx('move'); setI((n) => n - 1); } }, [i]);
  const skip = useCallback(() => { sfx('back'); t.resolve(); }, [t]);
  useEffect(() => {
    const onKey = (e) => {
      const k = e.key;
      if (e.repeat) return;
      if (k === 'Enter' || k === ' ' || k === 'e' || k === 'E' || k === 'ArrowRight' || k === 'd') { e.preventDefault(); next(); }
      else if (k === 'ArrowLeft' || k === 'a') { e.preventDefault(); prev(); }
      else if (k === 'Escape' || k === 'Backspace') { e.preventDefault(); skip(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, skip]);
  const p = pages[i];
  return (
    <div className="overlay tut" data-keys>
      <div className="mbox tutbox" data-keys>
        <div className="tut-step">HOW TO PLAY · {i + 1}/{pages.length}</div>
        <h2 className="glitchtext" data-text={p.title}>{p.title}</h2>
        {p.diagram && <PhoneDiagram />}
        <table className="ctable tut-rows"><tbody>
          {p.rows.map(([k, d]) => <tr key={d}><td>{k && <kbd>{k}</kbd>}</td><td>{d}</td></tr>)}
        </tbody></table>
        <div className="tut-dots">{pages.map((_, n) => <span key={n} className={n === i ? 'on' : ''} />)}</div>
        <div className="tut-btns">
          <button className="mbtn" onClick={skip}>Skip tutorial</button>
          <span className="tut-gap" />
          {i > 0 && <button className="mbtn" onClick={prev}>{'< Back'}</button>}
          <button className="mbtn tut-next" onClick={next}>{last ? 'Start playing' : 'Next >'}</button>
        </div>
      </div>
    </div>
  );
}

// ============================================================ app
export default function App404() {
  const ui = useBridge();
  const canvas = useRef(null);
  const [ready, setReady] = useState(false);
  const layout = useLayout();

  useEffect(() => {
    startInput();
    G.attach(canvas.current);
    // only boot to the title once; if this component reloads mid-game, keep playing
    if (G.mode === 'off') G.loadPersist().then(() => { G.titleMode(); setReady(true); });
    else setReady(true);
  }, []);

  // global keys: pause, inventory
  useEffect(() => {
    const onKey = (e) => {
      if (ui.screen !== 'game' || ui.ending || ui.tutorial) return;
      const typing = document.activeElement && document.activeElement.tagName === 'INPUT';
      if (typing) return;
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (ui.menu || ui.terminal || ui.doc) return;
        e.preventDefault();
        sfx('select');
        audio.duck(0.4, 0.3);
        bridge.set({ menu: 'pause' });
      } else if ((e.key === 'q' || e.key === 'Q') && !ui.menu && !ui.dialogue && !ui.terminal && !ui.doc && !ui.card) {
        e.preventDefault();
        sfx('select');
        bridge.set({ menu: 'inventory', invTab: 'items' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ui]);

  const begin = () => {
    audio.init();
    G.applySettings();
    audio.music('menu');
    audio.ambience(['wind']);
    bridge.set({ screen: 'title' });
  };
  // start screen: pick PC or Phone layout first (remembered; changeable in Settings)
  const [pick, setPick] = useState(() => getLayout() || (autoTouch() ? 'phone' : 'pc'));
  const choose = (l) => { setLayout(l); begin(); };
  useEffect(() => {
    if (ui.screen !== 'boot' || !ready) return undefined;
    const onKey = (e) => {
      const k = e.key;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w', 's'].includes(k)) { e.preventDefault(); setPick((p) => (p === 'pc' ? 'phone' : 'pc')); sfx('move'); }
      else if (k === 'Enter' || k === ' ' || k === 'e' || k === 'E') { e.preventDefault(); choose(pick); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ui.screen, ready, pick]);

  const closeMenu = useCallback(() => { audio.duck(1, 0.3); bridge.set({ menu: null }); }, []);
  const [creating, setCreating] = useState(false);
  const startNew = () => { sfx('select'); setCreating(true); };
  const beginGame = (char) => { setCreating(false); G.startGame(null, char); };
  const loadData = (d) => G.startGame(d);
  const endDone = () => { if (ui.ending?.replay) bridge.set({ ending: null }); else G.quitToTitle(); };
  const menuOpen = !!ui.menu;

  return (
    <div className={'f404' + (ui.screen === 'game' ? ' ingame' : '') + (layout.touch ? ' touch' : '') + (layout.portrait ? ' portrait' : '')}>
      <canvas ref={canvas} className="game" />
      {ui.screen === 'boot' && (
        <div className="boot">
          <div className="l404 glitchtext" data-text="404">404</div>
          {!ready ? <div className="blink">LOADING...</div> : (
            <div className="layout-pick">
              <div className="lp-q">How are you playing?</div>
              <div className="lp-btns">
                <button className={'lp-btn' + (pick === 'pc' ? ' sel' : '')} onMouseEnter={() => setPick('pc')} onClick={() => choose('pc')}>
                  <b>PC</b><small>keyboard, mouse or controller</small>
                </button>
                <button className={'lp-btn' + (pick === 'phone' ? ' sel' : '')} onMouseEnter={() => setPick('phone')} onClick={() => choose('phone')}>
                  <b>PHONE</b><small>touch buttons on screen</small>
                </button>
              </div>
              <div className="lp-hint">You can change this later in Settings.</div>
            </div>
          )}
          <div className="warn">This game contains flashing lights, glitch effects and psychological horror themes.<br />Headphones recommended. Flashing can be reduced in Settings.</div>
        </div>
      )}
      {ui.screen === 'title' && !creating && <Title onStart={startNew} onLoadData={loadData} />}
      {ui.screen === 'title' && creating && <CharCreator onBack={() => setCreating(false)} onStart={beginGame} />}
      {ui.screen === 'game' && (
        <>
          {ui.hud && !ui.card && <Hud ui={ui} />}
          {ui.dialogue && <Dialogue d={ui.dialogue} menuOpen={menuOpen} />}
          {ui.terminal && <Terminal t={ui.terminal} menuOpen={menuOpen} />}
          {ui.doc && <Doc doc={ui.doc} menuOpen={menuOpen} />}
          {ui.card && <ChapterCard card={ui.card} />}
          {ui.skiphint && <div className="skiphint" onClick={() => tap('Tab')}><kbd><span className="k-kb">TAB</span><span className="k-pad">X</span></kbd> skip scene</div>}
          {ui.menu === 'pause' && <PauseMenu onClose={closeMenu} />}
          {ui.menu === 'inventory' && <Inventory onClose={closeMenu} />}
        </>
      )}
      {ui.tutorial && <HowToPlay t={ui.tutorial} />}
      {ui.ending && <EndingScreen ending={ui.ending} onDone={endDone} />}
      {layout.touch && <TouchControls ui={ui} />}
      <PadKeyboard />
      <Toasts toasts={ui.toasts} />
    </div>
  );
}
