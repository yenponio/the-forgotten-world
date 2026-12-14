async function req(path, body) {
  const opts = body === undefined
    ? undefined
    : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
  const res = await fetch('/api' + path, opts);
  if (!res.ok) {
    let msg = `${res.status}`;
    try { msg = (await res.json()).error || msg; } catch { /* not json */ }
    throw new Error(msg);
  }
  return res.json();
}

export const api = {
  state: () => req('/state'),
  fish: () => req('/fish'),
  cast: (body) => req('/cast', body),
  catch: (body) => req('/catch', body),
  sell: (uids) => req('/sell', { uids }),
  sleep: () => req('/sleep', {}),
  gather: (body) => req('/gather', body),
  save: (body) => req('/save', body),
  eat: (uid) => req('/eat', { uid }),
  forage: (id, key) => req('/forage', { id, key }),
  ship: (body) => req('/ship', body),
  buy: (item) => req('/buy', { item }),
  quests: () => req('/quests'),
  quest: (id, action) => req('/quest', { id, action }),
  recipes: () => req('/recipes'),
  craft: (recipe) => req('/craft', { recipe }),
  place: (kind, x, y) => req('/place', { kind, x, y }),
  pickupObj: (id) => req('/pickup_obj', { id }),
  chest: (id, uid, to) => req('/chest', { id, uid, to }),
  story: (id) => req('/story', { id }),
  sellResource: (item) => req('/sell_resource', { item }),
  reset: (body) => req('/reset', body || {}),
};
