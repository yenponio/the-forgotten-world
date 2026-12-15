// Character creation screen: name, body type, hair, eyes, clothes and shoes, with a live animated preview.
import { useEffect, useRef, useState, useCallback } from 'react';
import { humanSprite } from './art.js';
import { audio } from './audio.js';
import {
  BODIES, SKIN_TONES, HAIR_STYLES, HAIR_COLORS, EYE_STYLES, EYE_COLORS, TOPS, BOTTOMS, SHOES, CLOTH_COLORS,
  DEFAULT_CHAR, NAME_MAX, cleanName, validName, randomName, randomChar, toLook,
} from './character.js';

const sfx = (n) => audio.sfx(n);
const DIRS = [
  { id: 'down', name: 'Front' },
  { id: 'left', name: 'Left' },
  { id: 'up', name: 'Back' },
  { id: 'right', name: 'Right' },
];
const TABS = [
  { id: 'body', name: 'Body' },
  { id: 'hair', name: 'Hair' },
  { id: 'eyes', name: 'Eyes' },
  { id: 'top', name: 'Top' },
  { id: 'bottom', name: 'Pants' },
  { id: 'shoes', name: 'Shoes' },
];
const WALK = [1, 0, 2, 0];

// draws the real assembled in-game sprite, animated
function Sprite({ char, dir, anim, scale, className, sparkle }) {
  const ref = useRef(null);
  const key = 'cc:' + JSON.stringify(char);
  useEffect(() => {
    const c = ref.current;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    const look = toLook(char);
    let raf = 0;
    const t0 = performance.now();
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      x.clearRect(0, 0, c.width, c.height);
      const walking = anim === 'walk';
      const frame = walking ? WALK[Math.floor(t * 7) % 4] : 0;
      const blink = !walking && t % 3.2 > 3.05;
      const bob = walking ? (frame === 0 ? 0 : -1) : Math.floor(t * 1.6) % 2 === 0 ? 0 : 1;
      const img = humanSprite(key, look, dir, frame, blink ? 'blink' : 'stand');
      // floor shadow
      x.fillStyle = 'rgba(0,0,0,0.35)';
      x.fillRect(4 * scale, 25 * scale, 10 * scale, scale);
      x.drawImage(img, 0, 0, 18, 26, 0, (1 + bob) * scale, 18 * scale, 26 * scale);
      if (sparkle) {
        for (let i = 0; i < 6; i++) {
          const a = t * 3 + i * 1.05;
          const px = 9 * scale + Math.cos(a) * 9 * scale, py = 13 * scale + Math.sin(a) * 11 * scale;
          x.fillStyle = i % 2 ? '#8f74e0' : '#e6e4f5';
          x.fillRect(Math.round(px), Math.round(py), scale, scale);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [key, dir, anim, scale, sparkle]);
  return <canvas ref={ref} width={18 * scale} height={28 * scale} className={className} />;
}

function Options({ list, value, onPick }) {
  return (
    <div className="cc-opts">
      {list.map((o) => (
        <button key={o.id} className={'cc-opt' + (value === o.id ? ' on' : '')} onClick={() => onPick(o.id)}>{o.name}</button>
      ))}
    </div>
  );
}

function Swatches({ list, value, onPick, label }) {
  const custom = !list.some((o) => o.id.toLowerCase() === (value || '').toLowerCase());
  return (
    <div className="cc-colors">
      <div className="cc-label">{label}</div>
      <div className="cc-swatches">
        {list.map((o) => (
          <button key={o.id} title={o.name} aria-label={o.name} className={'cc-sw' + (value.toLowerCase() === o.id.toLowerCase() ? ' on' : '')} style={{ background: o.id }} onClick={() => onPick(o.id)} />
        ))}
        <label className={'cc-sw cc-custom' + (custom ? ' on' : '')} title="Custom color" style={custom ? { background: value } : undefined}>
          <input type="color" value={value} onChange={(e) => onPick(e.target.value)} />
          <span>+</span>
        </label>
      </div>
      <div className="cc-colname">{(list.find((o) => o.id.toLowerCase() === value.toLowerCase()) || { name: 'Custom ' + value.toUpperCase() }).name}</div>
    </div>
  );
}

export default function CharCreator({ onBack, onStart }) {
  const [char, setChar] = useState({ ...DEFAULT_CHAR });
  const [tab, setTab] = useState('body');
  const [dir, setDir] = useState('down');
  const [anim, setAnim] = useState('idle');
  const [confirmed, setConfirmed] = useState(false);
  const [flash, setFlash] = useState(false);
  const [err, setErr] = useState('');
  const nameRef = useRef(null);

  const set = useCallback((patch) => {
    setChar((c) => ({ ...c, ...patch }));
    setConfirmed(false);
    sfx('move');
  }, []);

  const randomize = () => { setChar((c) => randomChar(c.name)); setConfirmed(false); setErr(''); sfx('select'); };
  const reset = () => { setChar((c) => ({ ...DEFAULT_CHAR, name: c.name })); setConfirmed(false); sfx('back'); };
  const confirm = () => {
    if (!validName(char.name)) { setErr('Your save file needs a name.'); sfx('error'); nameRef.current?.focus(); return; }
    setChar((c) => ({ ...c, name: cleanName(c.name).trim() }));
    setErr('');
    setConfirmed(true);
    setFlash(true);
    setTimeout(() => setFlash(false), 900);
    sfx('fragment');
  };
  const start = () => { if (!confirmed) return; sfx('boot'); onStart({ ...char, name: cleanName(char.name).trim() }); };
  const turn = (d) => { const i = DIRS.findIndex((x) => x.id === dir); setDir(DIRS[(i + d + 4) % 4].id); sfx('move'); };

  useEffect(() => {
    const onKey = (e) => {
      if (e.target && e.target.tagName === 'INPUT') { if (e.key === 'Escape') e.target.blur(); return; }
      if (e.key === 'Escape') { sfx('back'); onBack(); }
      else if (e.key === 'q' || e.key === 'Q') turn(-1);
      else if (e.key === 'e' || e.key === 'E') turn(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const displayName = cleanName(char.name).trim() || '???';

  return (
    <div className="cc">
      <div className="cc-head">
        <h1>NEW SAVE FILE</h1>
        <span className="cc-sub">Who wakes up this time?</span>
      </div>
      <div className="cc-main">
        {/* ---- left: preview */}
        <div className={'cc-left' + (flash ? ' flash' : '')}>
          <div className="cc-nametag">{displayName}</div>
          <div className="cc-stage">
            <button className="cc-turn" onClick={() => turn(-1)} aria-label="Turn left">◀</button>
            <Sprite char={char} dir={dir} anim={anim} scale={8} className="cc-big" sparkle={confirmed} />
            <button className="cc-turn" onClick={() => turn(1)} aria-label="Turn right">▶</button>
          </div>
          <div className="cc-row">
            {DIRS.map((d) => <button key={d.id} className={'cc-mini' + (dir === d.id ? ' on' : '')} onClick={() => { setDir(d.id); sfx('move'); }}>{d.name}</button>)}
          </div>
          <div className="cc-row">
            <button className={'cc-mini' + (anim === 'idle' ? ' on' : '')} onClick={() => { setAnim('idle'); sfx('move'); }}>Idle</button>
            <button className={'cc-mini' + (anim === 'walk' ? ' on' : '')} onClick={() => { setAnim('walk'); sfx('move'); }}>Walk</button>
          </div>
          <div className="cc-views">
            {DIRS.map((d) => <Sprite key={d.id} char={char} dir={d.id} anim={anim} scale={3} className="cc-small" />)}
          </div>
          {confirmed && <div className="cc-ok">FILE CREATED: {displayName.toUpperCase()}</div>}
        </div>

        {/* ---- right: options */}
        <div className="cc-right">
          <div className="cc-namebox">
            <div className="cc-label">Name <small>{cleanName(char.name).length}/{NAME_MAX}</small></div>
            <div className="cc-row">
              <input
                ref={nameRef}
                className="cc-input"
                value={char.name}
                maxLength={NAME_MAX}
                spellCheck={false}
                onChange={(e) => { setChar((c) => ({ ...c, name: cleanName(e.target.value) })); setConfirmed(false); setErr(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
              />
              <button className="cc-mini" onClick={() => { setChar((c) => ({ ...c, name: randomName() })); setConfirmed(false); setErr(''); sfx('select'); }}>Random Name</button>
              <button className="cc-mini" onClick={() => { nameRef.current?.focus(); nameRef.current?.select(); }}>Edit</button>
            </div>
            {err && <div className="cc-err">{err}</div>}
          </div>

          <div className="cc-tabs">
            {TABS.map((t) => <button key={t.id} className={'cc-tab' + (tab === t.id ? ' on' : '')} onClick={() => { setTab(t.id); sfx('move'); }}>{t.name}</button>)}
          </div>

          <div className="cc-panel" key={tab}>
            {tab === 'body' && (<>
              <div className="cc-label">Gender / Body type</div>
              <Options list={BODIES} value={char.body} onPick={(v) => set({ body: v })} />
              <Swatches label="Skin tone" list={SKIN_TONES} value={char.skin} onPick={(v) => set({ skin: v })} />
            </>)}
            {tab === 'hair' && (<>
              <div className="cc-label">Hairstyle</div>
              <Options list={HAIR_STYLES} value={char.hairStyle} onPick={(v) => set({ hairStyle: v })} />
              <Swatches label="Hair color" list={HAIR_COLORS} value={char.hair} onPick={(v) => set({ hair: v })} />
            </>)}
            {tab === 'eyes' && (<>
              <div className="cc-label">Eye style</div>
              <Options list={EYE_STYLES} value={char.eyeStyle} onPick={(v) => set({ eyeStyle: v })} />
              <Swatches label="Eye color" list={EYE_COLORS} value={char.eyeCol} onPick={(v) => set({ eyeCol: v })} />
            </>)}
            {tab === 'top' && (<>
              <div className="cc-label">Shirt / Top</div>
              <Options list={TOPS} value={char.top} onPick={(v) => set({ top: v })} />
              <Swatches label="Shirt color" list={CLOTH_COLORS} value={char.topCol} onPick={(v) => set({ topCol: v })} />
            </>)}
            {tab === 'bottom' && (<>
              <div className="cc-label">Pants / Bottoms</div>
              <Options list={BOTTOMS} value={char.bottom} onPick={(v) => set({ bottom: v })} />
              <Swatches label="Pants color" list={CLOTH_COLORS} value={char.bottomCol} onPick={(v) => set({ bottomCol: v })} />
            </>)}
            {tab === 'shoes' && (<>
              <div className="cc-label">Shoes</div>
              <Options list={SHOES} value={char.shoes} onPick={(v) => set({ shoes: v })} />
              <Swatches label="Shoe color" list={CLOTH_COLORS} value={char.shoeCol} onPick={(v) => set({ shoeCol: v })} />
            </>)}
          </div>
        </div>
      </div>

      <div className="cc-bottom">
        <button className="mbtn" onClick={randomize}>Randomize</button>
        <button className="mbtn" onClick={reset}>Reset Appearance</button>
        <button className="mbtn" onClick={() => { sfx('back'); onBack(); }}>Back <small className="k-kb">ESC</small></button>
        <button className="mbtn cc-confirm" onClick={confirm}>{confirmed ? 'Confirmed ✓' : 'Confirm Character'}</button>
        <button className="mbtn cc-start" disabled={!confirmed} onClick={start} title={confirmed ? '' : 'Confirm your character first'}>Start Game</button>
      </div>
    </div>
  );
}
