// Saves go to the Python backend; localStorage is a fallback if the server is not running.
const LS = 'f404:';
export const SLOTS = ['auto', '1', '2', '3'];

async function call(path, body) {
  const res = await fetch('/api/404' + path, body === undefined ? undefined : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}
const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(LS + k)); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch { /* storage full */ } };

export const api = {
  async persist() {
    try {
      const p = await call('/persist');
      if (p && Object.keys(p).length) return p;
    } catch { /* offline */ }
    return lsGet('persist') || {};
  },
  async savePersist(p) {
    lsSet('persist', p);
    try { await call('/persist', p); } catch { /* offline */ }
  },
  async slots() {
    try { return await call('/slots'); } catch {
      return SLOTS.map((slot) => ({ slot, meta: lsGet('slot_' + slot)?.meta || null }));
    }
  },
  async load(slot) {
    try { return await call('/save/' + slot); } catch { return lsGet('slot_' + slot); }
  },
  async save(slot, data) {
    lsSet('slot_' + slot, data);
    try { await call('/save/' + slot, data); } catch { /* offline: localStorage has it */ }
  },
  async del(slot) {
    try { localStorage.removeItem(LS + 'slot_' + slot); } catch { /* ignore */ }
    try { await call('/delete/' + slot, {}); } catch { /* offline */ }
  },
};
