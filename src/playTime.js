import { useEffect, useState } from 'react';

// Play time limits (set by a grown-up in Players & grades, behind the
// parental gate): minutes a day for each player. Time counts while the app
// is open and on screen, and starts again each day. A grown-up can add
// extra minutes for today. Kept on this device.
const KEY = 'mathpop-playtime-v1';
export const LIMITS = [0, 10, 15, 20, 30, 45, 60];
// The session timer (a grown-up starts it: play for N minutes, then the app
// shows their message, like "Time for your worksheet!", until a grown-up
// starts another). For this device; counts while the app is on screen.
export const SESSION_MINUTES = [5, 10, 15, 20, 30, 45, 60];
export const SESSION_NOTES = ['Time for your worksheet!', 'Time for a break!', 'Time to read a book!'];

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}
function write(all) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* private mode */
  }
  listeners.forEach((f) => f());
}
const listeners = new Set();

function day(all, id) {
  const d = (all.days || {})[id];
  return d && d.day === today() ? d : { day: today(), sec: 0, extra: 0 };
}
export const limitFor = (id) => (read().limits || {})[id] || 0;
export function setLimit(id, minutes) {
  const all = read();
  all.limits = { ...(all.limits || {}), [id]: minutes };
  write(all);
}
export const usedSeconds = (id) => day(read(), id).sec;
// { on, total, used, note, minutes } (on: a timer is running or has run out).
// The session timer is gone: players play as long as they like once today's
// math sheet is done (gameLock.js). Old saved timers are ignored.
export const session = () => ({ on: false, total: 0, used: 0, note: SESSION_NOTES[0], minutes: 5 });
// Kept so old callers don't break; there's no timer to start any more.
export function startSession() {}
// Time's up on an earn timer.
export const earning = () => {
  const s = session();
  return s.on && s.earn && s.used >= s.total;
};
// A sheet was finished: the same timer again. Gives the minutes earned (0 if none).
export function earnMore() {
  if (!earning()) return 0;
  const s = session();
  const m = s.earnMinutes || s.minutes;
  const all = read();
  all.session = { ...s, on: true, total: m * 60, used: 0 };
  write(all);
  return m;
}
export function endSession() {
  const all = read();
  all.session = { ...session(), on: false };
  write(all);
}
export const sessionLeft = () => {
  const s = session();
  return s.on ? Math.max(0, s.total - s.used) : Infinity;
};
// There's no daily limit any more: players can play as long as they like,
// a math sheet for each stretch of game time. (Old saved limits are ignored.)
export function dailyLeft() {
  return Infinity;
}
// Whichever runs out first: the daily limit or the session timer.
export const secondsLeft = (id) => Math.min(dailyLeft(id), sessionLeft());
export function addMinutes(id, minutes) {
  const all = read();
  const d = day(all, id);
  all.days = { ...(all.days || {}), [id]: { ...d, extra: d.extra + minutes } };
  write(all);
}
// How long each player had MathPop open, day by day (for the History
// page): { [playerId]: { 'YYYY-MM-DD': seconds } }, the last 60 days, kept
// with the family account (familySync). Saved every 15 seconds.
const HIST_KEY = 'mathpop-play-history-v1';
const isoDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const pending = {};
function readHist() {
  try {
    const v = JSON.parse(localStorage.getItem(HIST_KEY));
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}
function logPlay(id, sec) {
  pending[id] = (pending[id] || 0) + sec;
  if (pending[id] < 15) return;
  const all = readHist();
  const mine = { ...(all[id] || {}) };
  const d = isoDay();
  mine[d] = (mine[d] || 0) + pending[id];
  pending[id] = 0;
  const cut = new Date();
  cut.setDate(cut.getDate() - 60);
  for (const k of Object.keys(mine)) if (k < isoDay(cut)) delete mine[k];
  all[id] = mine;
  try {
    localStorage.setItem(HIST_KEY, JSON.stringify(all));
  } catch {
    /* private mode */
  }
}
// Seconds played on each of the last n days, oldest first: [{ day: Date, sec }].
export function playHistory(id, n = 14) {
  const mine = readHist()[id] || {};
  const out = [];
  for (let k = n - 1; k >= 0; k--) {
    const d = new Date();
    d.setDate(d.getDate() - k);
    out.push({ day: d, sec: (mine[isoDay(d)] || 0) + (k === 0 ? pending[id] || 0 : 0) });
  }
  return out;
}
function tick(id, sec) {
  if (id) logPlay(id, sec);
  const all = read();
  const s = all.session;
  const timing = s && s.on && s.used < s.total;
  void id;
  if (!timing) return;
  if (timing) all.session = { ...s, used: Math.min(s.total, s.used + sec) };
  write(all);
}

// Counts the player's time while the app is visible; gives seconds left.
export function usePlayClock(id) {
  const [, setN] = useState(0);
  useEffect(() => {
    const f = () => setN((n) => n + 1);
    listeners.add(f);
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') tick(id, 1);
    }, 1000);
    return () => {
      listeners.delete(f);
      clearInterval(t);
    };
  }, [id]);
  return secondsLeft(id);
}
// Re-renders when any limit or time changes (for the settings card).
export function usePlayTimes() {
  const [, setN] = useState(0);
  useEffect(() => {
    const f = () => setN((n) => n + 1);
    listeners.add(f);
    return () => listeners.delete(f);
  }, []);
}
export const clockText = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
export const minutesText = (sec) => {
  const m = Math.ceil(sec / 60);
  return `${m} ${m === 1 ? 'minute' : 'minutes'}`;
};

// Game time earned by math sheets ("Sheets first"): each finished sheet
// gives the player minutesPerSheet() minutes of games (5 unless a grown-up
// changes it), added to what's left. It counts down only while a game is
// being played, and starts again at 0 each day (today's sheet comes first).
// For each player on this device: { [id]: { day, left } } (seconds).
export const minutesPerSheet = () => read().perSheet || 5;
export const PER_SHEET = [5, 10, 15, 20, 30];
export function setMinutesPerSheet(m) {
  const all = read();
  all.perSheet = m;
  write(all);
}
export function gameTimeLeft(id) {
  const g = (read().earned || {})[id];
  return g && g.day === today() ? Math.max(0, g.left) : 0;
}
export function earnGameTime(id) {
  const all = read();
  const m = minutesPerSheet();
  all.earned = { ...(all.earned || {}), [id]: { day: today(), left: gameTimeLeft(id) + m * 60 } };
  write(all);
  return m;
}
function gameTick(id) {
  const left = gameTimeLeft(id);
  if (left <= 0) return;
  const all = read();
  all.earned = { ...(all.earned || {}), [id]: { day: today(), left: left - 1 } };
  write(all);
}
// Seconds of game time left; counts down each second while `running`
// (a game on screen, the app visible).
export function useGameClock(id, running) {
  const [, setN] = useState(0);
  useEffect(() => {
    const f = () => setN((n) => n + 1);
    listeners.add(f);
    const t = running
      ? setInterval(() => {
          if (document.visibilityState === 'visible') gameTick(id);
        }, 1000)
      : null;
    return () => {
      listeners.delete(f);
      if (t) clearInterval(t);
    };
  }, [id, running]);
  return gameTimeLeft(id);
}
