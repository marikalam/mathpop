import { mergeCloudDaily } from './cloud.js';
import { applyDailyRemote, dailyPayload } from './dailyMath.js';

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
        const payload = dailyPayload(p.id, p.grade);
        const key = JSON.stringify(payload);
        const merged = await mergeCloudDaily(p.id, payload);
        if (!merged) continue; // offline or not set up: everything stays here, sent next time
        applyDailyRemote(p.id, p.grade, merged);
        lastSent[p.id] = key;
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
    const changed = players.some((p) => lastSent[p.id] !== JSON.stringify(dailyPayload(p.id, p.grade)));
    if (!changed) return;
    clearTimeout(timer);
    timer = setTimeout(sync, 1200);
  };
  const onVisible = () => document.visibilityState === 'visible' && sync();
  sync();
  const every = setInterval(sync, 120000);
  window.addEventListener('mathpop-daily-changed', onChange);
  window.addEventListener('online', sync);
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    clearInterval(every);
    clearTimeout(timer);
    window.removeEventListener('mathpop-daily-changed', onChange);
    window.removeEventListener('online', sync);
    document.removeEventListener('visibilitychange', onVisible);
  };
}
