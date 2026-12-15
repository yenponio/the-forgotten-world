// On-screen touch controls (phones/tablets) and the controller letter picker.
import { useEffect, useRef, useState } from 'react';
import { keyDown, keyUp, tap, back, isTouch, isPortrait, padKeyboard, typeInto } from './input.js';
import { audio } from './audio.js';
import { bridge, toast } from './bridge.js';

const DIR_KEYS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const buzz = (ms = 8) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };

// touch device + orientation, kept up to date on rotate/resize
export function useLayout() {
  const get = () => ({ touch: isTouch(), portrait: isPortrait() });
  const [l, setL] = useState(get);
  useEffect(() => {
    const on = () => setL(get());
    window.addEventListener('resize', on);
    window.addEventListener('orientationchange', on);
    return () => { window.removeEventListener('resize', on); window.removeEventListener('orientationchange', on); };
  }, []);
  return l;
}

// ------------------------------------------------------------------ d-pad: slide a finger to change direction
function DPad() {
  const cur = useRef(null);
  const pid = useRef(null);
  const [dir, setDir] = useState(null);
  const set = (d) => {
    if (cur.current === d) return;
    if (cur.current) keyUp(DIR_KEYS[cur.current]);
    cur.current = d;
    setDir(d);
    if (d) { keyDown(DIR_KEYS[d]); buzz(6); }
  };
  const dirAt = (e, el) => {
    const r = el.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < r.width * 0.1) return cur.current;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  };
  useEffect(() => () => set(null), []);
  return (
    <div className="tc-dpad"
      onPointerDown={(e) => { e.preventDefault(); pid.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); set(dirAt(e, e.currentTarget)); }}
      onPointerMove={(e) => { if (e.pointerId === pid.current) set(dirAt(e, e.currentTarget)); }}
      onPointerUp={(e) => { if (e.pointerId === pid.current) { pid.current = null; set(null); } }}
      onPointerCancel={() => { pid.current = null; set(null); }}
      onContextMenu={(e) => e.preventDefault()}>
      {['up', 'down', 'left', 'right'].map((d) => <div key={d} className={'tc-arm ' + d + (dir === d ? ' on' : '')} />)}
      <div className="tc-hub" />
    </div>
  );
}

// small pixel icons for the top buttons
const ICONS = {
  run: 'M3 1h2v2H3zM2 4h4v1H5v2l2 2-1 1-2-2-1 1H1V8h1l1-1V5H2z',
  bag: 'M3 1h4v2h2v7H1V3h2zm1 1v1h2V2zM3 5v1h4V5z',
  menu: 'M1 2h8v1.5H1zm0 3h8v1.5H1zm0 3h8v1.5H1z',
  skip: 'M1 2l4 3-4 3zm4 0l4 3-4 3z',
  hint: 'M4 1h2v1h1v1h1v3H7v1H6v1H4V7H3V6H2V3h1V2h1zm0 8h2v1H4z',
  book: 'M1 1h3l1 1 1-1h3v8H6l-1 1-1-1H1zm1 1v6h2l.5.5V2.5L4 2zm4.5.5v6L7 8h2V2H7z',
};
const Ico = ({ k }) => <svg viewBox="0 0 10 10" className="tc-ico" aria-hidden="true"><path d={ICONS[k]} fill="currentColor" /></svg>;

// a button that acts on press (not on release) so it feels instant
function TBtn({ className, label, sub, icon, down, up, lit }) {
  const [on, setOn] = useState(false);
  return (
    <button type="button" className={'tc-btn ' + className + (on ? ' on' : '') + (lit ? ' lit' : '')}
      onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setOn(true); buzz(); down(); }}
      onPointerUp={() => { setOn(false); up?.(); }}
      onPointerCancel={() => { setOn(false); up?.(); }}
      onContextMenu={(e) => e.preventDefault()}>
      {icon && <Ico k={icon} />}<span>{label}</span>{sub && <small>{sub}</small>}
    </button>
  );
}

export function TouchControls({ ui }) {
  const [runOn, setRunOn] = useState(false);
  const bHeld = useRef(false);
  useEffect(() => () => { keyUp('Shift'); }, []);
  if (ui.screen !== 'game' || ui.ending) return null;
  const free = !ui.menu && !ui.dialogue && !ui.terminal && !ui.doc && !ui.tutorial && !ui.card;
  const toggleRun = () => { const n = !runOn; setRunOn(n); if (n) keyDown('Shift'); else keyUp('Shift'); };
  // B: hold to run while walking around, back/close everywhere else
  const bDown = () => { if (free) { bHeld.current = true; keyDown('Shift'); } else back(); };
  const bUp = () => { if (bHeld.current) { bHeld.current = false; if (!runOn) keyUp('Shift'); } };
  const openInv = (tab) => { if (!free) return; audio.sfx('select'); bridge.set({ menu: 'inventory', invTab: tab }); };
  const hint = () => {
    const ob = ui.objective;
    if (!ob) return;
    audio.sfx('select');
    toast([ob.main, ...(ob.opt || []).slice(0, 1)].filter(Boolean).join('  ·  '), 'hint', 5000);
  };
  const canUse = !!(ui.prompt || ui.dialogue || ui.terminal || ui.doc);
  return (
    <div className="tc">
      <div className="tc-top">
        {ui.skiphint && <TBtn className="tc-small" icon="skip" label="SKIP" down={() => tap('Tab')} />}
        <TBtn className={'tc-small tc-run' + (runOn ? ' active' : '')} icon="run" label="RUN" down={toggleRun} />
        <TBtn className="tc-small" icon="hint" label="HINT" down={hint} />
        <TBtn className="tc-small" icon="menu" label="MENU" down={() => { if (!ui.menu) tap('Escape'); }} />
      </div>
      <div className="tc-pad">
        <DPad />
        <div className="tc-face">
          <TBtn className="tc-y" label="Y" down={() => openInv('items')} />
          <TBtn className="tc-x" label="X" down={() => openInv('quests')} />
          <TBtn className="tc-a" label="A" lit={canUse} down={() => keyDown('e')} up={() => keyUp('e')} />
          <TBtn className="tc-b" label="B" down={bDown} up={bUp} />
        </div>
      </div>
    </div>
  );
}

// picture of the phone buttons for the How to Play screen
export function PhoneDiagram() {
  const Face = ({ c, l, cap }) => <div className={'pd-btn pd-' + c}><b>{l}</b><small>{cap}</small></div>;
  return (
    <div className="pd">
      <div className="pd-top">{[['run', 'RUN'], ['hint', 'HINT'], ['menu', 'MENU']].map(([k, l]) => <span key={k}><Ico k={k} />{l}</span>)}</div>
      <div className="pd-row">
        <div className="pd-dpad"><div className="pd-cross" /><small>MOVE</small></div>
        <div className="pd-face">
          <Face c="y" l="Y" cap="BAG" />
          <Face c="x" l="X" cap="JOURNAL" />
          <Face c="a" l="A" cap="USE / NEXT" />
          <Face c="b" l="B" cap="RUN / BACK" />
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ controller letter picker
const ROWS = ['1234567890'.split(''), 'ABCDEFGHIJ'.split(''), 'KLMNOPQRST'.split(''), 'UVWXYZ'.split(''), ['SPACE', 'DEL', 'DONE']];

export function PadKeyboard() {
  const [el, setEl] = useState(padKeyboard.target);
  const [pos, setPos] = useState({ r: 1, c: 0 });
  const [, bump] = useState(0);
  useEffect(() => padKeyboard.subscribe((t) => { setEl(t); setPos({ r: 1, c: 0 }); }), []);
  const sfx = (n) => audio.sfx(n);

  const press = (k) => {
    if (!el) return;
    if (k === 'DONE') {
      padKeyboard.close();
      if (el.form) el.form.requestSubmit(); else el.blur();
      return;
    }
    if (k === 'DEL') typeInto(el, (v) => v.slice(0, -1));
    else typeInto(el, (v) => v + (k === 'SPACE' ? ' ' : k));
    sfx('key');
    bump((n) => n + 1);
  };

  useEffect(() => {
    if (!el) { padKeyboard.nav = null; return undefined; }
    padKeyboard.nav = (a) => {
      if (a === 'close') { padKeyboard.close(); sfx('back'); return; }
      if (a === 'delete') { press('DEL'); return; }
      if (a === 'space') { press('SPACE'); return; }
      if (a === 'done') { press('DONE'); return; }
      if (a === 'press') { press(ROWS[pos.r][pos.c]); return; }
      setPos(({ r, c }) => {
        if (a === 'left') c = (c - 1 + ROWS[r].length) % ROWS[r].length;
        if (a === 'right') c = (c + 1) % ROWS[r].length;
        if (a === 'up' || a === 'down') {
          const frac = (c + 0.5) / ROWS[r].length;
          r = (r + (a === 'down' ? 1 : -1) + ROWS.length) % ROWS.length;
          c = Math.min(ROWS[r].length - 1, Math.floor(frac * ROWS[r].length));
        }
        return { r, c };
      });
      sfx('move');
    };
    return () => { padKeyboard.nav = null; };
  });

  if (!el) return null;
  return (
    <div className="padkb">
      <div className="padkb-box">
        <div className="padkb-val">{el.value || ' '}<span className="cursor">█</span></div>
        {ROWS.map((row, r) => (
          <div key={r} className="padkb-row">
            {row.map((k, c) => (
              <button key={k} type="button" className={'padkb-key' + (k.length > 1 ? ' wide' : '') + (pos.r === r && pos.c === c ? ' sel' : '')}
                onClick={() => { setPos({ r, c }); press(k); }}>{k}</button>
            ))}
          </div>
        ))}
        <div className="padkb-hint"><b>A</b> type · <b>B</b> delete · <b>X</b> space · <b>START</b> done · <b>Y</b> close</div>
      </div>
    </div>
  );
}
