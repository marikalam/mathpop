// Levels for the question games (Pop the Bubbles, Number Snake, Fruit
// Slice, Number Run, Garden Guard, Dig Down): one ladder of math from Pre-K counting
// to 4th-grade times and dividing, in worlds (one a grade). A child starts
// at their own grade's first level (the ones before are open too) and
// opens the next by passing (1 star or more). Stars: 1 to pass, 2 and 3
// for higher scores. Stars build Pip's projects (Project.jsx).
// Saved on this device, per player: { [playerId]: { [game]: { [level]: stars } } }.
import { useEffect, useState } from 'react';

export const LEVEL_GAMES = ['bubbles', 'snake', 'fruitSlice', 'numberRun', 'gardenGuard', 'digDown'];

// [grade, how hard (1-3), operations, what it is]
const L = (grade, lv, ops, name) => ({ grade, lv, ops, name });
export const LADDER = [
  L('p', 2, '+-', 'Counting'),
  L('k', 1, '+-', 'Small adding'),
  L('k', 2, '+-', 'Adding and taking away to 10'),
  L('k', 3, '+-', 'Up to 20'),
  L('1', 1, '+-', 'Adding within 20'),
  L('1', 2, '+-', 'Adding and taking away within 20'),
  L('1', 3, '+-', 'Two digits + one digit'),
  L('2', 1, '+-', 'Tens and ones'),
  L('2', 1, 'x/', 'Times 2, 5 and 10'),
  L('2', 2, '+-', 'Two digits, no carrying'),
  L('2', 2, 'x/', 'Times 2, 3, 4, 5 and 10'),
  L('2', 3, '+-', 'Two digits with carrying'),
  L('2', 3, 'mix', '2nd grade mix'),
  L('3', 1, '+-', 'Two digits, carrying'),
  L('3', 1, 'x/', 'Times 2 to 5 and 10'),
  L('3', 2, '+-', 'Three digits + two digits'),
  L('3', 2, 'x/', 'Times tables to 10'),
  L('3', 3, '+-', 'Three digits with carrying'),
  L('3', 3, 'x/', 'Times 6, 7, 8 and 9'),
  L('3', 3, 'mix', '3rd grade mix'),
  L('4', 1, '+-', 'Three-digit adding'),
  L('4', 1, 'x/', 'All the times tables'),
  L('4', 2, '+-', 'Four digits + three digits'),
  L('4', 2, 'x/', 'Times tables to 12'),
  L('4', 3, '+-', 'Big numbers with carrying'),
  L('4', 3, 'x/', 'Big times and dividing'),
  L('4', 3, 'mix', 'Math Legend mix'),
];

// The worlds: one a grade, each with its own colors.
export const WORLDS = {
  p: { name: 'Sunny Meadow', from: '#ffd36b', to: '#ffb347' },
  k: { name: 'Sunny Meadow', from: '#ffd36b', to: '#ffb347' },
  1: { name: 'Whispering Forest', from: '#5fd38d', to: '#2a9d63' },
  2: { name: 'Ocean Deep', from: '#5ab8f5', to: '#2f6fdc' },
  3: { name: 'Outer Space', from: '#9b7bf2', to: '#4b3bb0' },
  4: { name: 'Volcano Peak', from: '#ff8a5c', to: '#d9412b' },
};
export const worldOf = (i) => WORLDS[LADDER[i].grade];

// Scores for 1, 2 and 3 stars. Pop the Bubbles is a minute; the others go
// until the hearts run out. A little less on the hardest levels.
const GOALS = { bubbles: [5, 9, 13] };
export function goals(game, i) {
  const g = GOALS[game] || [5, 10, 15];
  return LADDER[i].lv === 3 && LADDER[i].grade >= '2' ? g.map((n) => Math.max(3, Math.round(n * 0.8))) : g;
}
export function starsFor(game, i, score) {
  return goals(game, i).filter((n) => score >= n).length;
}

const KEY = 'mathpop-levels-v1';
const listeners = new Set();
function readAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}
export function levelStars(playerId, game) {
  return readAll()[playerId]?.[game] || {};
}
// Keeps the best stars for a level; says what changed.
export function saveStars(playerId, game, i, stars) {
  const all = readAll();
  const mine = { ...(all[playerId] || {}) };
  const g = { ...(mine[game] || {}) };
  const before = g[i] || 0;
  if (stars <= before) return { gained: 0, before };
  g[i] = stars;
  mine[game] = g;
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...all, [playerId]: mine }));
  } catch {
    /* private mode */
  }
  listeners.forEach((f) => f());
  return { gained: stars - before, before };
}
// Stars came from another phone (familySync.js): redraw.
export function starsChanged() {
  listeners.forEach((f) => f());
}
// All the player's stars, every game.
export function totalStars(playerId) {
  const mine = readAll()[playerId] || {};
  return Object.values(mine).reduce((t, g) => t + Object.values(g).reduce((a, b) => a + b, 0), 0);
}
export function useStars() {
  const [, bump] = useState(0);
  useEffect(() => {
    const f = () => bump((n) => n + 1);
    listeners.add(f);
    return () => listeners.delete(f);
  }, []);
}

// Where a child starts: the first level of their grade.
export const startLevel = (grade) => Math.max(0, LADDER.findIndex((l) => l.grade === grade));
// The furthest open level: their start, or the one after the furthest passed.
export function openUpTo(playerId, game, grade) {
  const s = levelStars(playerId, game);
  const passed = Object.keys(s).filter((k) => s[k] > 0).map(Number);
  return Math.min(LADDER.length - 1, Math.max(startLevel(grade), passed.length ? Math.max(...passed) + 1 : 0));
}
