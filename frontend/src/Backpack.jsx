import { useState } from 'react';
import { spriteURL, ICON_COLORS } from './game/sprites.js';
import { sfx } from './game/sfx.js';
import { NPC_BY_ID } from './game/npcs.js';

const SLOTS = 36;
const TOOLS = [
  { key: 'rod', name: 'Fishing Rod', desc: 'Hold SPACE facing water to cast.' },
  { key: 'axe', name: 'Axe', desc: 'Chop trees and stumps for wood.' },
  { key: 'pick', name: 'Pickaxe', desc: 'Break rocks for stone and copper ore.' },
];
const RES = [
  { key: 'wood', name: 'Wood', price: 2, desc: 'Sturdy wood from trees.' },
  { key: 'stone', name: 'Stone', price: 1, desc: 'A common building material.' },
  { key: 'ore', name: 'Copper Ore', price: 8, desc: 'Shiny ore from rocks with orange specks.' },
];
const ROD_NAMES = ['Bamboo Rod', 'Fiberglass Rod', 'Iridium Rod'];

function Icon({ shape, colors, scale = 3, silhouette }) {
  return <img className="px" src={spriteURL(shape, colors || ICON_COLORS[shape], scale, silhouette)} alt="" />;
}

function buildSlots(save, byId) {
  const slots = TOOLS.map((t) => ({
    id: 'tool:' + t.key, icon: t.key, name: t.key === 'rod' ? ROD_NAMES[save.rod || 0] : t.name, desc: t.desc, tool: true,
  }));
  const res = save.resources || {};
  for (const r of RES) if (res[r.key]) slots.push({ id: 'res:' + r.key, icon: r.key, name: r.name, desc: r.desc, count: res[r.key], price: r.price });
  const stacks = new Map();
  for (const it of save.inventory) {
    const f = byId[it.fish_id];
    if (!f) continue;
    if (!stacks.has(f.id)) stacks.set(f.id, { id: 'item:' + f.id, fish: f, name: f.name, desc: f.desc, items: [] });
    stacks.get(f.id).items.push(it);
  }
  for (const s of stacks.values()) {
    s.count = s.items.length;
    s.value = s.items.reduce((a, i) => a + i.price, 0);
    s.best = Math.max(...s.items.map((i) => i.size));
    s.perfect = s.items.filter((i) => i.perfect).length;
    slots.push(s);
  }
  return slots;
}

function Items({ save, byId, onEat }) {
  const slots = buildSlots(save, byId);
  const [sel, setSel] = useState(null);
  const selected = slots.find((s) => s.id === sel) || null;
  const grid = Array.from({ length: Math.max(SLOTS, Math.ceil(slots.length / 12) * 12) }, (_, i) => slots[i] || null);
  const edible = selected?.fish && !selected.fish.trash && (!selected.fish.forage || selected.fish.edible);
  return (
    <>
      <div className="inv-grid">
        {grid.map((s, i) => (
          <button
            key={i}
            className={'inv-slot' + (s && s.id === sel ? ' sel' : '') + (s ? '' : ' empty')}
            onClick={(e) => { e.currentTarget.blur(); if (s) { sfx.click(); setSel(s.id); } }}
            title={s?.name || ''}
          >
            {s && (s.fish ? <Icon shape={s.fish.shape} colors={s.fish.colors} scale={2} /> : <Icon shape={s.icon} scale={3} />)}
            {s?.count > 1 && <span className="count">{s.count}</span>}
            {s?.perfect > 0 && <span className="star">★</span>}
          </button>
        ))}
      </div>
      <div className="inv-detail">
        {selected ? (
          <>
            <div className="inv-detail-icon">
              {selected.fish ? <Icon shape={selected.fish.shape} colors={selected.fish.colors} scale={5} /> : <Icon shape={selected.icon} scale={5} />}
            </div>
            <div className="inv-detail-text">
              <div className="name">{selected.name}{selected.count > 1 ? ` x${selected.count}` : ''}</div>
              <div className="small">{selected.desc}</div>
              {selected.fish && !selected.fish.forage && !selected.fish.trash && (
                <div className="small">Biggest: {selected.best}cm{selected.perfect ? ` · ${selected.perfect} perfect ★` : ''}</div>
              )}
              {selected.value != null && <div className="small">Worth {selected.value}g in total (ship it in the bin by your cabin)</div>}
              {selected.price != null && <div className="small">Worth {selected.price}g each</div>}
              {edible && (
                <button className="mini" onClick={(e) => { e.currentTarget.blur(); onEat(selected.items[0].uid); }}>
                  Eat one
                </button>
              )}
            </div>
          </>
        ) : <div className="small">Click an item to see details.</div>}
      </div>
    </>
  );
}

function Quests({ quests }) {
  const visible = quests.filter((q) => q.status === 'active' || q.status === 'done');
  const avail = quests.filter((q) => q.status === 'available');
  return (
    <div className="quest-list">
      {visible.length === 0 && <p>No quests yet. Talk to villagers with a <b>!</b> above their heads.</p>}
      {visible.map((q) => (
        <div key={q.id} className={'quest ' + q.status}>
          <div className="quest-title">{q.status === 'done' ? '✔ ' : ''}{q.title}</div>
          <div className="small">From {NPC_BY_ID[q.giver]?.name} · Reward {q.reward}g</div>
          <div>{q.desc}</div>
          {q.status === 'active' && (
            <div className="quest-bar"><div style={{ width: `${(q.progress / q.goal) * 100}%` }} /><span>{q.progress}/{q.goal}</span></div>
          )}
        </div>
      ))}
      {avail.length > 0 && <p className="small">{avail.length} villager(s) still have quests for you.</p>}
    </div>
  );
}

function Fish({ save, catalog, fmtTime }) {
  const fish = catalog.filter((f) => !f.trash && !f.forage);
  const caught = fish.filter((f) => save.collection[f.id]).length;
  const hrs = ([a, b]) => `${fmtTime(a * 60)}-${fmtTime((b % 24) * 60)}`;
  return (
    <>
      <p>Caught {caught} of {fish.length} fish.</p>
      <div className="grid">
        {fish.map((f) => {
          const c = save.collection[f.id];
          return (
            <div key={f.id} className="slot" title={c ? f.desc : ''}>
              <Icon shape={f.shape} colors={f.colors} scale={3} silhouette={!c} />
              <div className="name">{c ? f.name : '???'}{f.legendary ? ' ♛' : ''}</div>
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

export default function Backpack({ tab, setTab, save, byId, catalog, quests, onEat, fmtTime }) {
  const tabs = [['items', 'Items'], ['quests', 'Quests'], ['fish', 'Fish Journal']];
  return (
    <div className="backpack">
      <div className="tabs">
        {tabs.map(([k, label]) => (
          <button key={k} className={'tab' + (tab === k ? ' active' : '')} onClick={(e) => { e.currentTarget.blur(); sfx.click(); setTab(k); }}>
            {label}
          </button>
        ))}
        <div className="tab-gold">{save.gold}g</div>
      </div>
      {tab === 'items' && <Items save={save} byId={byId} onEat={onEat} />}
      {tab === 'quests' && <Quests quests={quests} />}
      {tab === 'fish' && <Fish save={save} catalog={catalog} fmtTime={fmtTime} />}
    </div>
  );
}
