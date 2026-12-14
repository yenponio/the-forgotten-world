import { useEffect, useMemo, useRef, useState } from 'react';
import { drawOutlined, CANVAS_W, CANVAS_H } from './game/character.js';
import { sfx } from './game/sfx.js';

function Portrait({ look }) {
  const ref = useRef(null);
  useEffect(() => {
    const pc = Object.assign(document.createElement('canvas'), { width: CANVAS_W, height: CANVAS_H });
    const po = Object.assign(document.createElement('canvas'), { width: CANVAS_W, height: CANVAS_H });
    drawOutlined(pc, po, look, 'down', 0, 0);
    const c = ref.current.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 20, 16);
    // head-and-shoulders crop
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.drawImage(po, 1 + ox, 1 + oy);
    c.drawImage(pc, 1, 1);
  }, [look]);
  return <canvas ref={ref} width={20} height={20} className="portrait px" />;
}

// Works out what a villager says, based on their quests.
export function buildConversation(npc, quests, storyIdx = 0) {
  const c = baseConversation(npc, quests);
  const chapters = npc.story || [];
  if (storyIdx < chapters.length && !c.choices.some((x) => x.id === 'accept' || x.id === 'complete')) {
    c.choices = [
      { id: 'story', label: `Tell me a story (${storyIdx + 1}/${chapters.length})` },
      { id: 'close', label: 'Goodbye' },
    ];
  }
  return c;
}

function baseConversation(npc, quests) {
  const byId = Object.fromEntries(quests.map((q) => [q.id, q]));
  const ids = Object.keys(npc.quests || {});
  const met = ids.some((id) => ['active', 'done'].includes(byId[id]?.status));
  const current = ids.find((id) => byId[id] && !['done', 'locked'].includes(byId[id].status));
  if (!current) {
    const lines = met ? [npc.chatter[Math.floor(Math.random() * npc.chatter.length)]] : [...npc.intro];
    return { lines, choices: [] };
  }
  const q = byId[current], text = npc.quests[current];
  if (q.status === 'available') {
    return {
      lines: [...(met ? [] : npc.intro), ...text.offer],
      quest: q,
      choices: [{ id: 'accept', label: `Accept: ${q.title}` }, { id: 'close', label: 'Not right now' }],
    };
  }
  if (q.progress >= q.goal) {
    return { lines: text.thanks, quest: q, choices: [{ id: 'complete', label: `Hand it over (+${q.reward}g)` }] };
  }
  return { lines: [...text.waiting, `(${q.title}: ${q.progress}/${q.goal})`], quest: q, choices: [] };
}

export default function Dialogue({ npc, quests, storyIdx = 0, onChoice, onStory, onClose }) {
  const base = useMemo(() => buildConversation(npc, quests, storyIdx), [npc]); // eslint-disable-line react-hooks/exhaustive-deps
  const [story, setStory] = useState(null);
  const convo = story ? { lines: story, choices: [] } : base;
  const [idx, setIdx] = useState(0);
  const [shown, setShown] = useState(0);
  const line = convo.lines[idx] || '';
  const typing = shown < line.length;
  const last = idx >= convo.lines.length - 1;

  useEffect(() => { setShown(0); }, [idx]);
  useEffect(() => {
    if (!typing) return;
    const id = setTimeout(() => {
      setShown((n) => n + 2);
      if (shown % 6 === 0) sfx.tick();
    }, 22);
    return () => clearTimeout(id);
  }, [shown, typing]);

  const advance = () => {
    if (typing) { setShown(line.length); return; }
    if (!last) { setIdx((i) => i + 1); sfx.click(); return; }
    if (!convo.choices.length) onClose();
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!(last && !typing && convo.choices.length)) advance(); }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  return (
    <div className="dialogue-wrap" onClick={(e) => e.stopPropagation()}>
      <div className="dialogue panel" onClick={advance}>
        <div className="dialogue-text">
          <div className="dialogue-name">{npc.name}</div>
          <p>{line.slice(0, shown)}{!typing && !last && <span className="more"> ▼</span>}</p>
          {last && !typing && convo.choices.length > 0 && (
            <div className="choices">
              {convo.choices.map((c) => (
                <button
                  key={c.id}
                  onClick={(e) => {
                    e.stopPropagation(); sfx.click();
                    if (c.id === 'close') onClose();
                    else if (c.id === 'story') { setStory(npc.story[storyIdx]); setIdx(0); setShown(0); onStory?.(npc.id); }
                    else onChoice(c.id, convo.quest);
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="portrait-box">
          <Portrait look={npc.look} />
          <div className="portrait-name">{npc.name}</div>
        </div>
      </div>
    </div>
  );
}
