import { useEffect, useRef, useState } from 'react';
import { OPTIONS, LABELS, DEFAULT_LOOK, randomLook, drawOutlined, CANVAS_W, CANVAS_H } from './game/character.js';
import { sfx } from './game/sfx.js';

const DIRS = ['down', 'right', 'up', 'left'];

function Preview({ look }) {
  const ref = useRef(null);
  useEffect(() => {
    const pc = Object.assign(document.createElement('canvas'), { width: CANVAS_W, height: CANVAS_H });
    const po = Object.assign(document.createElement('canvas'), { width: CANVAS_W, height: CANVAS_H });
    let raf, t0 = performance.now();
    const loop = (now) => {
      const t = (now - t0) / 1000;
      const dir = DIRS[Math.floor(t / 1.6) % 4];
      const frame = [0, 1, 0, 2][Math.floor(t * 6) % 4];
      drawOutlined(pc, po, look, dir, frame, frame ? 1 : 0);
      const c = ref.current?.getContext('2d');
      if (c) {
        c.imageSmoothingEnabled = false;
        c.clearRect(0, 0, 28, 32);
        c.fillStyle = 'rgba(0,0,0,0.2)';
        c.fillRect(9, 28, 10, 2);
        for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.drawImage(po, 5 + ox, 4 + oy);
        c.drawImage(pc, 5, 4);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [look]);
  return <canvas ref={ref} width={28} height={32} className="preview px" />;
}

export default function CharacterCreator({ onDone, onBack }) {
  const [name, setName] = useState('');
  const [look, setLook] = useState(DEFAULT_LOOK);

  const step = (k, d) => {
    sfx.click();
    const n = OPTIONS[k].length;
    setLook((l) => ({ ...l, [k]: (l[k] + d + n) % n }));
  };

  return (
    <div className="panel modal creator">
      <h2>Create Your Character</h2>
      <div className="creator-body">
        <div className="preview-box">
          <Preview look={look} />
          <div className="preview-name">{name || 'Your Name'}</div>
        </div>
        <div className="options">
          <div className="opt-row">
            <span className="opt-label">Body</span>
            {OPTIONS.body.map((o, i) => (
              <button
                key={o.id}
                className={'gender' + (look.body === i ? ' active' : '')}
                onClick={(e) => { e.currentTarget.blur(); sfx.click(); setLook((l) => ({ ...l, body: i })); }}
              >
                {o.name}
              </button>
            ))}
          </div>
          <label className="opt-row">
            <span className="opt-label">Name</span>
            <input
              className="name-input"
              value={name}
              maxLength={16}
              placeholder="Type a name..."
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </label>
          {Object.keys(OPTIONS).filter((k) => k !== 'body').map((k) => {
            const opt = OPTIONS[k][look[k]];
            return (
              <div key={k} className="opt-row">
                <span className="opt-label">{LABELS[k]}</span>
                <button className="arrow" onClick={(e) => { e.currentTarget.blur(); step(k, -1); }}>&lt;</button>
                <span className="opt-value">
                  {opt.c && <span className="swatch" style={{ background: opt.c }} />}
                  {opt.name}
                  <span className="small"> {look[k] + 1}/{OPTIONS[k].length}</span>
                </span>
                <button className="arrow" onClick={(e) => { e.currentTarget.blur(); step(k, 1); }}>&gt;</button>
              </div>
            );
          })}
        </div>
      </div>
      <div className="row creator-actions">
        <button onClick={onBack}>Back</button>
        <button onClick={() => { sfx.click(); setLook((l) => randomLook(l.body)); }}>Randomize</button>
        <button className="big" onClick={() => { sfx.coin(); onDone(name.trim() || 'Farmer', look); }}>Start Adventure!</button>
      </div>
    </div>
  );
}
