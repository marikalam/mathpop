import { loadCloudExtras, mergeCloudExtras } from './cloud.js';
import { starsChanged } from './levels.js';

// Keeps everything else a player does the same on every phone signed in to
// the family account: level stars, game levels and skill, both islands,
// mistakes to practise, best scores, topic levels and the rest. (Daily
// Math, stickers and Pip's Closet have their own syncs.)
//
// Each store below is saved on the phone as one object for all players,
// either { [playerId]: ... } or { 'playerId:thing': ... } (or under a
// group, like { days: { [playerId]: ... } }). The player's piece of each
// store goes to the account with the time it last changed. Coming back:
//  - a store not changed here since the last sync takes the account's copy
//    (so taking something off an island on one phone takes it off all);
//  - a store changed here and on another phone gets both put together
//    (the most stars, every level reached, every island piece).
const STORES = [
  { key: 'mathpop-levels-v1' },
  { key: 'mathpop-pip-island-v1', merge: islandTogether },
  { key: 'mathpop-whats-new-v1' },
  { key: 'mathpop-island-v1' },
  { key: 'mathpop-progress-v3' },
  { key: 'mathpop-topic-levels-v1' },
  { key: 'mathpop-puzzle-levels-v1' },
  { key: 'mathpop-board-skill-v1' },
  { key: 'mathpop-snake-skill-v1' },
  { key: 'mathpop-game-level-v1' },
  { key: 'mathpop-game-ops-v1' },
  { key: 'mathpop-game-lock-v1' },
  { key: 'mathpop-mistakes-v1' },
  { key: 'mathpop-mistakes-fixed-v1' },
  { key: 'mathpop-today-bonus-v1' },
  { key: 'mathpop-rewards-v1' },
  { key: 'mathpop-animals-v1' }, // Balance the Animals: apples (the park) and how hard
  { key: 'mathpop-robo-code-v1' },
  { key: 'mathpop-pi-v1' },
  { key: 'mathpop-path-v1' },
  { key: 'mathpop-madminute-best-v1' },
  { key: 'mathpop-learn-first-v1' },
  { key: 'mathpop-art-v1' },
  { key: 'mathpop-cube-done-v1' },
  { key: 'mathpop-chess-puzzles-v1' },
  { key: 'mathpop-chess-variant-v1' },
  { key: 'mathpop-assigned-v1' },
  { key: 'mathpop-tried-v1' },
  { key: 'mathpop-answer-by-v1' },
  { key: 'mathpop-play-history-v1' },
  { key: 'mathpop-playtime-v1', groups: ['days', 'limits'] },
];
const META_KEY = 'mathpop-family-sync-v1';

// Pip's Island put together: what's built is the copy changed last (its
// tilesAt), with where Pip stands, not every piece from both, so something taken off on one phone
// doesn't come back from another phone's older copy. Blocks earned and
// the rest still keep the most from both.
function islandTogether(local, remote) {
  const v = together(local, remote);
  const a = local?.own;
  const b = remote?.own;
  if (isObj(a) && isObj(b) && isObj(v.own)) {
    const newer = (b.tilesAt || 0) > (a.tilesAt || 0) ? b : a;
    v.own = { ...v.own, tiles: newer.tiles || {}, pipAt: newer.pipAt, tilesAt: Math.max(a.tilesAt || 0, b.tilesAt || 0) || undefined };
    if (v.own.pipAt === undefined) delete v.own.pipAt;
  }
  return v;
}

const read = (k) => {
  try {
    const v = JSON.parse(localStorage.getItem(k));
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* full or private mode: kept in the account all the same */
  }
};
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const empty = (s) => !s || Object.keys(s).length === 0;

// The player's piece of a store: { own, tagged: { thing: v }, groups: { g: v } }
// (only the parts that exist).
export function sliceOf(store, id) {
  const all = read(store.key);
  const out = {};
  if (id in all) out.own = all[id];
  const p = `${id}:`;
  const tagged = {};
  for (const [k, v] of Object.entries(all)) if (k.startsWith(p)) tagged[k.slice(p.length)] = v;
  if (!empty(tagged)) out.tagged = tagged;
  for (const g of store.groups || []) {
    if (isObj(all[g]) && id in all[g]) (out.groups = out.groups || {})[g] = all[g][id];
  }
  return out;
}
export function putSlice(store, id, s) {
  const all = read(store.key);
  if ('own' in s) all[id] = s.own;
  else delete all[id];
  const p = `${id}:`;
  for (const k of Object.keys(all)) if (k.startsWith(p)) delete all[k];
  for (const [k, v] of Object.entries(s.tagged || {})) all[p + k] = v;
  for (const g of store.groups || []) {
    if (s.groups && g in s.groups) all[g] = { ...(isObj(all[g]) ? all[g] : {}), [id]: s.groups[g] };
    else if (isObj(all[g])) delete all[g][id];
  }
  write(store.key, all);
}

// Both copies together: numbers keep the bigger, objects keep every key,
// lists keep every item (as long as the longer one was, newest last).
export function together(a, b) {
  if (a === undefined) return b;
  if (b === undefined) return a;
  if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
  if (Array.isArray(a) && Array.isArray(b)) {
    const seen = new Set();
    const out = [];
    for (const x of [...b, ...a]) {
      const k = JSON.stringify(x);
      if (!seen.has(k)) {
        seen.add(k);
        out.push(x);
      }
    }
    const atOf = (x) => (isObj(x) && typeof x.at === 'number' ? x.at : null);
    if (out.every((x) => atOf(x) !== null)) out.sort((x, y) => atOf(x) - atOf(y));
    return out.slice(-Math.max(a.length, b.length));
  }
  if (isObj(a) && isObj(b)) {
    const out = { ...b };
    for (const [k, v] of Object.entries(a)) out[k] = together(v, b[k]);
    return out;
  }
  return a;
}

function meta() {
  return read(META_KEY);
}

let syncing = null;
async function syncOnce(ids) {
  const remote = await loadCloudExtras();
  if (!remote) return; // signed out or offline: everything stays here for next time
  const m = meta();
  let changedHere = false;
  for (const id of ids) {
    const mine = (m[id] = m[id] || {});
    const theirs = isObj(remote[id]) ? remote[id] : {};
    const send = {};
    for (const store of STORES) {
      const local = sliceOf(store, id);
      const text = JSON.stringify(local);
      const was = mine[store.key];
      const r = isObj(theirs[store.key]) ? theirs[store.key] : null;
      const dirty = was ? was.text !== text : !empty(local);
      if (!dirty) {
        if (r && r.at > (was?.at || 0) && JSON.stringify(r.v) !== text) {
          putSlice(store, id, r.v || {});
          changedHere = true;
        }
        if (r) mine[store.key] = { text: JSON.stringify(sliceOf(store, id)), at: Math.max(r.at, was?.at || 0) };
        continue;
      }
      // Changed on another phone too since this one last synced: put both together.
      const newerThere = r && isObj(r.v) && r.at > (was?.at || 0);
      const v = newerThere ? (store.merge || together)(local, r.v) : local;
      const vText = JSON.stringify(v);
      if (vText !== text) {
        putSlice(store, id, v);
        changedHere = true;
      }
      const at = Math.max(Date.now(), (r?.at || 0) + 1);
      mine[store.key] = { text: JSON.stringify(sliceOf(store, id)), at };
      send[store.key] = { v, at };
    }
    if (!empty(send)) {
      const ok = await mergeCloudExtras(id, send);
      if (!ok) for (const k of Object.keys(send)) mine[k] = { ...mine[k], text: '' }; // try again next time
    }
  }
  write(META_KEY, m);
  if (changedHere) {
    starsChanged();
    window.dispatchEvent(new Event('mathpop-today-changed'));
    window.dispatchEvent(new Event('mathpop-family-synced'));
  }
}

export function syncFamilyNow(ids) {
  if (syncing) return syncing;
  syncing = syncOnce(ids).finally(() => {
    syncing = null;
  });
  return syncing;
}

// Runs on sign-in, every 30 seconds while the app is open (only sending
// what changed), when the app comes back to the front and when the
// internet comes back.
export function startFamilySync(profileIds) {
  const ids = [...new Set(profileIds)];
  const go = () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    syncFamilyNow(ids).catch(() => {});
  };
  const onVisible = () => document.visibilityState === 'visible' && go();
  const onHidden = () => document.visibilityState === 'hidden' && go();
  go();
  const every = setInterval(go, 30000);
  window.addEventListener('online', go);
  window.addEventListener('mathpop-sync-soon', go);
  document.addEventListener('visibilitychange', onVisible);
  document.addEventListener('visibilitychange', onHidden);
  return () => {
    clearInterval(every);
    window.removeEventListener('online', go);
    window.removeEventListener('mathpop-sync-soon', go);
    document.removeEventListener('visibilitychange', onVisible);
    document.removeEventListener('visibilitychange', onHidden);
  };
}
