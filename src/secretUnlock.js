import { useEffect, useState } from 'react';

// A grown-up's secret way past the game lock (for example after a TestFlight
// update cleared today's sheets). Hold the lock on "Games are locked" for 2
// seconds, then type the code: every player's games on this device unlock
// until midnight. Only a hash of the code is kept here, so it can't be read
// from the app.
const KEY = 'mathpop-secret-unlock-v1';
const CODE_HASH = '1wzi173';
const EVENT = 'mathpop-secret-unlock';

function hash(s) {
  let x = 5381;
  for (const c of `pop-${s}`) x = ((x * 33) ^ c.charCodeAt(0)) >>> 0;
  return x.toString(36);
}

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function unlockedToday() {
  try {
    return localStorage.getItem(KEY) === today();
  } catch {
    return false;
  }
}

// True (and unlocks for today) when the code is right.
export function trySecretCode(code) {
  if (hash(code) !== CODE_HASH) return false;
  try {
    localStorage.setItem(KEY, today());
  } catch {
    /* storage blocked: nothing to remember */
  }
  window.dispatchEvent(new Event(EVENT));
  return true;
}

export function useSecretUnlock() {
  const [on, setOn] = useState(unlockedToday);
  useEffect(() => {
    const check = () => setOn(unlockedToday());
    window.addEventListener(EVENT, check);
    // Midnight ends it: check again now and then.
    const t = setInterval(check, 60000);
    return () => {
      window.removeEventListener(EVENT, check);
      clearInterval(t);
    };
  }, []);
  return on;
}
