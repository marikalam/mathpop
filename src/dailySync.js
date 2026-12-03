import { mergeCloudDaily } from './cloud.js';
import { applyDailyRemote, dailyPayload } from './dailyMath.js';

// Also each player's practice and game rounds (the week, the streak) and
// best game scores, kept on every phone of the account.
const LOG_KEY = 'mathpop-round-log-v1';
const BEST_KEY = 'mathpop-games-best-v1';
const readKey = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k)) || {};
  } catch {
    return {};
  }
};
const writeKey = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* private mode */
  }
};
// Rounds saved before syncing get an id and time made from what they are.
function roundsOf(id) {
  const seen = {};
  return (readKey(LOG_KEY)[id] || []).map((r) => {
    if (r.id && r.at) return r;
    const n = (seen[r.day] = (seen[r.day] || 0) + 1);
    const [y, m, d] = String(r.day).split('-').map(Number);
    return { ...r, id: `old-${r.day}-${n}-${r.mode}-${r.correct}`, at: new Date(y || 2026, (m || 1) - 1, d || 1, 12).getTime() + n * 1000 };
  });
}
function bestsOf(id) {
  const out = {};
  for (const [k, v] of Object.entries(readKey(BEST_KEY))) if (k.startsWith(`${id}:`) && typeof v === 'number') out[k.slice(id.length + 1)] = v;
  return out;
}
const payloadFor = (p) => ({ ...dailyPayload(p.id, p.grade), rounds: roundsOf(p.id).slice(-300), bests: bestsOf(p.id) });
function applyExtras(id, merged) {
  let changed = false;
  if (Array.isArray(merged.rounds)) {
    const byId = new Map(roundsOf(id).map((r) => [r.id, r]));
    for (const r of merged.rounds) if (!byId.has(r.id)) byId.set(r.id, r);
    const list = [...byId.values()].sort((a, b) => a.at - b.at).slice(-200);
    const all = readKey(LOG_KEY);
    if (JSON.stringify(all[id] || []) !== JSON.stringify(list)) {
      all[id] = list;
      writeKey(LOG_KEY, all);
      changed = true;
    }
  }
  if (merged.bests && typeof merged.bests === 'object') {
    const all = readKey(BEST_KEY);
    for (const [k, v] of Object.entries(merged.bests)) {
      const key = `${id}:${k}`;
      if (typeof v === 'number' && v > (all[key] || 0)) {
        all[key] = v;
        changed = true;
      }
    }
    if (changed) writeKey(BEST_KEY, all);
  }
  if (changed) window.dispatchEvent(new Event('mathpop-today-changed'));
}

// Keeps Daily Math the same on every phone signed in to the family
// account, even after playing offline: each phone sends all its sheets
// (each has its own id) and the server keeps them all together, so a sheet
// on one phone and a sheet on another make 2 sheets everywhere. Runs on
// sign-in, after every sheet or settings change, when the internet comes
// back, when the app comes back to the front, and every 2 minutes.
export function startDailySync(players) {
  let busy = false;
  let again = false;
  const lastSent = {};
  async function sync() {
    if (busy) {
      again = true;
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    busy = true;
    try {
      for (const p of players) {
        const payload = payloadFor(p);
        const merged = await mergeCloudDaily(p.id, payload);
        if (!merged) continue; // offline or not set up: everything stays here, sent next time
        applyDailyRemote(p.id, p.grade, merged);
        applyExtras(p.id, merged);
        lastSent[p.id] = JSON.stringify(payloadFor(p));
      }
    } finally {
      busy = false;
      if (again) {
        again = false;
        setTimeout(sync, 500);
      }
    }
  }
  let timer = null;
  // A change here (a sheet, a setting): send it soon. Changes that came
  // from the account itself (already sent) don't send again.
  const onChange = () => {
    const changed = players.some((p) => lastSent[p.id] !== JSON.stringify(payloadFor(p)));
    if (!changed) return;
    clearTimeout(timer);
    timer = setTimeout(sync, 1200);
  };
  const onVisible = () => document.visibilityState === 'visible' && sync();
  sync();
  const every = setInterval(sync, 120000);
  window.addEventListener('mathpop-daily-changed', onChange);
  window.addEventListener('mathpop-today-changed', onChange);
  window.addEventListener('online', sync);
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    clearInterval(every);
    clearTimeout(timer);
    window.removeEventListener('mathpop-daily-changed', onChange);
    window.removeEventListener('mathpop-today-changed', onChange);
    window.removeEventListener('online', sync);
    document.removeEventListener('visibilitychange', onVisible);
  };
}
