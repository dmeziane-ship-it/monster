// The latest center state from the server, shared by every view.
const listeners = new Set();

export const store = { day: 1, inventory: {}, monsters: [], ready: false };

export function setState(next) {
  store.day = next.day;
  store.inventory = next.inventory;
  store.monsters = next.monsters;
  store.ready = true;
  listeners.forEach((fn) => fn(store));
}

export const onState = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const monsterById = (id) => store.monsters.find((m) => m.id.toLowerCase() === String(id).toLowerCase());
