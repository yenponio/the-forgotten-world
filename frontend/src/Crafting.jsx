import { spriteURL, ICON_COLORS } from './game/sprites.js';

function Icon({ shape, colors, scale = 3 }) {
  return <img className="px" src={spriteURL(shape, colors || ICON_COLORS[shape], scale)} alt="" />;
}

const RES_NAMES = { wood: 'Wood', stone: 'Stone', ore: 'Copper Ore' };

export function Crafting({ recipes, save, onCraft, onPlace }) {
  const res = save.resources || {};
  const owned = save.crafted || {};
  return (
    <div className="crafting">
      <h2>Crafting</h2>
      <div className="recipe-list">
        {recipes.map((r) => {
          const can = Object.entries(r.cost).every(([k, n]) => (res[k] || 0) >= n);
          return (
            <div key={r.id} className="recipe">
              <div className="recipe-icon"><Icon shape={r.id} scale={4} /></div>
              <div className="recipe-text">
                <div className="name">{r.name} {owned[r.id] ? <span className="owned">x{owned[r.id]}</span> : null}</div>
                <div className="small">{r.desc}</div>
                <div className="cost">
                  {Object.entries(r.cost).map(([k, n]) => (
                    <span key={k} className={(res[k] || 0) >= n ? 'ok' : 'missing'} title={RES_NAMES[k]}>
                      <Icon shape={k} scale={2} /> {res[k] || 0}/{n}
                    </span>
                  ))}
                </div>
              </div>
              <div className="recipe-btns">
                <button disabled={!can} onClick={() => onCraft(r.id)}>Craft</button>
                <button disabled={!owned[r.id]} onClick={() => onPlace(r.id)}>Place</button>
              </div>
            </div>
          );
        })}
      </div>
      <p className="small">Place: face an empty grass, sand or path tile and press SPACE.</p>
    </div>
  );
}

function ItemGrid({ items, byId, onClick, size }) {
  const slots = [];
  for (let i = 0; i < size; i++) {
    const it = items[i];
    const f = it && byId[it.fish_id];
    slots.push(
      <button
        key={i}
        className={'inv-slot' + (it ? '' : ' empty')}
        title={f ? `${f.name} · ${it.price}g` : ''}
        onClick={() => it && onClick(it.uid)}
      >
        {f && <Icon shape={f.shape} colors={f.colors} scale={3} />}
        {it?.perfect && <span className="star">★</span>}
      </button>,
    );
  }
  return <div className="inv-grid chest-grid">{slots}</div>;
}

export function ChestView({ obj, save, byId, onMove, onPickup }) {
  return (
    <div className="chest-view">
      <h2>Chest</h2>
      <div className="small">Click an item to move it.</div>
      <h3>Chest ({obj.items.length}/36)</h3>
      <ItemGrid items={obj.items} byId={byId} size={36} onClick={(uid) => onMove(uid, 'bag')} />
      <h3>Backpack ({save.inventory.length})</h3>
      <ItemGrid items={save.inventory} byId={byId} size={Math.max(36, save.inventory.length)} onClick={(uid) => onMove(uid, 'chest')} />
      <div className="row" style={{ marginTop: 10 }}>
        <button disabled={obj.items.length > 0} onClick={onPickup}>Pick up chest</button>
      </div>
    </div>
  );
}

export function ObjectView({ obj, recipes, onPickup }) {
  const r = recipes.find((x) => x.id === obj.kind);
  return (
    <div>
      <h2>{r?.name || obj.kind}</h2>
      <div className="row"><Icon shape={obj.kind} scale={5} /><span className="small">{r?.desc}</span></div>
      <div className="row" style={{ marginTop: 10 }}><button onClick={onPickup}>Pick up</button></div>
    </div>
  );
}
