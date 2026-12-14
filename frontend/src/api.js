async function req(path, body) {
  const opts = body === undefined
    ? undefined
    : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
  const res = await fetch('/api' + path, opts);
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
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
  sellResource: (item) => req('/sell_resource', { item }),
  reset: (body) => req('/reset', body || {}),
};
