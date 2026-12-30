import { useState } from 'react';
import Pip from './Pip.jsx';
import { PipPals } from './Friends.jsx';
import { dailyFor } from './dailyMath.js';
import { totalStars, useStars } from './levels.js';
import { gameFact, nearMisses } from './ops.js';
import { playCorrectChime, playIncorrectBuzz, playStickerPick, speak } from './sound.js';

// Pip's Island (one of the games): answer math questions right here to earn
// blocks, then build. Blocks also come from stars in the game levels and
// Daily Math sheets, and 10 to start. Taking a thing off gives its blocks
// back. Saved per player (and synced with the family account):
//   { [playerId]: { tiles: { [index]: item }, sheets: { ids: [...], n }, quiz: n } }
const KEY = 'mathpop-pip-island-v1';
// The first days it shared a spot with Math Island's shells: move it out.
const OLD_KEY = 'mathpop-island-v1';
const START = 10;
const PER_STAR = 3;
const PER_SHEET = 10;
const PER_ANSWER = 2;
const MAP = ['~~~sss~~~', '~ssgggss~', '~sgggggs~', 'sgggggggs', 'sgggggggs', 'sgggggggs', '~sgggggs~', '~ssgggss~', '~~~sss~~~'].join('');
const SIZE = 9;
const PIP_AT = 4 * SIZE + 4;
export const ITEMS = [
  { id: 'wood', name: 'Wood', cost: 1 },
  { id: 'stone', name: 'Stone', cost: 1 },
  { id: 'glass', name: 'Glass', cost: 1 },
  { id: 'roof', name: 'Roof', cost: 1 },
  { id: 'path', name: 'Path', cost: 1 },
  { id: 'flowers', name: 'Flowers', cost: 1 },
  { id: 'tree', name: 'Tree', cost: 2 },
  { id: 'pond', name: 'Pond', cost: 2 },
];
const COST = Object.fromEntries(ITEMS.map((x) => [x.id, x.cost]));

function readJson(k) {
  try {
    return JSON.parse(localStorage.getItem(k)) || {};
  } catch {
    return {};
  }
}
function readAll() {
  const all = readJson(KEY);
  const old = readJson(OLD_KEY);
  let moved = false;
  for (const [id, v] of Object.entries(old)) {
    if (!v || typeof v !== 'object' || !('tiles' in v || 'sheets' in v)) continue;
    if (!all[id]) all[id] = { tiles: v.tiles || {}, sheets: v.sheets || { ids: [], n: 0 } };
    const { tiles, sheets, ...rest } = v; // eslint-disable-line no-unused-vars
    old[id] = rest;
    moved = true;
  }
  if (moved) {
    writeAll(all);
    try {
      localStorage.setItem(OLD_KEY, JSON.stringify(old));
    } catch {
      /* ignore */
    }
  }
  return all;
}
function writeAll(all) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* full: keep going */
  }
}
// The player's island, with any Daily Math sheets not yet paid for added
// (the sheet log keeps only the latest 150, so paid sheets are remembered
// by id).
function load(playerId, grade) {
  const all = readAll();
  const me = { tiles: {}, sheets: { ids: [], n: 0 }, ...(all[playerId] || {}) };
  const paid = new Set(me.sheets.ids);
  const fresh = (dailyFor(playerId, grade).log || []).filter((x) => x.id && !paid.has(x.id));
  if (fresh.length) {
    me.sheets = { ids: [...me.sheets.ids, ...fresh.map((x) => x.id)].slice(-300), n: me.sheets.n + fresh.length };
    all[playerId] = me;
    writeAll(all);
  }
  return me;
}
const spentOn = (tiles) => Object.values(tiles).reduce((n, v) => n + (typeof v === 'string' ? v.split(',').reduce((m, it) => m + (COST[it] || 0), 0) : 0), 0);
export function islandBlocks(playerId, grade) {
  const me = load(playerId, grade);
  const quiz = me.quiz || 0;
  const earned = START + totalStars(playerId) * PER_STAR + me.sheets.n * PER_SHEET + quiz * PER_ANSWER;
  return { earned, left: earned - spentOn(me.tiles), sheets: me.sheets.n, stars: totalStars(playerId), quiz, me };
}

function ItemArt({ id }) {
  if (id === 'tree')
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <rect x="8.5" y="11" width="3" height="7" rx="1" fill="#8a5a32" />
        <circle cx="10" cy="8" r="7" fill="#2f8a3d" />
        <circle cx="7.5" cy="6" r="2" fill="#4cbf6b" />
      </svg>
    );
  if (id === 'flowers')
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true">
        {[
          [6, 6, '#f472b6'],
          [14, 7, '#facc15'],
          [9, 14, '#f472b6'],
          [15, 15, '#a78bfa'],
        ].map(([x, y, c]) => (
          <g key={`${x}${y}`}>
            <circle cx={x} cy={y} r="2.6" fill={c} />
            <circle cx={x} cy={y} r="1" fill="#fff7cc" />
          </g>
        ))}
      </svg>
    );
  return <i className={`isl-block isl-${id}`} />;
}

// The island in blocks (3D, seen from the corner): water, a sand beach,
// raised grass, and what's built stacked up in blocks: towers and houses
// go up to MAX_UP blocks. Trees, flowers, ponds and paths go on the ground.
// A square's stack is saved as "wood,wood,glass" (one item as before).
export const MAX_UP = 6;
const GROUND_ONLY = new Set(['tree', 'flowers', 'pond', 'path']);
export const stackOf = (v) => (typeof v === 'string' && v ? v.split(',').filter((x) => COST[x]) : []);
const W = 44;
const H = 22;
const Z = 14;
const SHADE = {
  sand: ['#f5dc95', '#dcbd6f', '#c9a85a'],
  grass: ['#7ccd52', '#8a5a32', '#6e4523'],
  water: ['#5cc6f0', '#3aa3dd', '#2b8fd6'],
  wood: ['#d8995a', '#a8703c', '#8a5a32'],
  stone: ['#b8c0cc', '#8c96a6', '#737d8e'],
  glass: ['#d8f6fb', '#9fe3ee', '#7fd0de'],
  roof: ['#ef5b5b', '#c43d3d', '#a82f2f'],
  leaf: ['#4cbf6b', '#2f8a3d', '#24702f'],
  trunk: ['#a8703c', '#8a5a32', '#6e4523'],
  pond: ['#6fd0ff', '#3aa3dd', '#2b8fd6'],
  path: ['#efe4cc', '#d3c4a3', '#c2b28f'],
};
const OX = (SIZE * W) / 2;
const OY = MAX_UP * Z + 26;
const VIEW_H = OY + SIZE * H + 2 * Z + 8;
// One block: its top and two sides (h = how tall, 1 = a full block).
function Cube({ r, c, z, k, h = 1 }) {
  const x = OX + ((c - r) * W) / 2;
  const y = (c + r) * (H / 2) + OY - z * Z;
  const [t, l, rr] = SHADE[k];
  const d = Z * h;
  const top = y + (1 - h) * Z;
  return (
    <>
      <polygon points={`${x},${top} ${x + W / 2},${top + H / 2} ${x},${top + H} ${x - W / 2},${top + H / 2}`} fill={t} stroke="rgba(0,0,0,0.12)" strokeWidth="0.6" />
      <polygon points={`${x - W / 2},${top + H / 2} ${x},${top + H} ${x},${top + H + d} ${x - W / 2},${top + H / 2 + d}`} fill={l} />
      <polygon points={`${x + W / 2},${top + H / 2} ${x},${top + H} ${x},${top + H + d} ${x + W / 2},${top + H / 2 + d}`} fill={rr} />
      {k === 'grass' && (
        <>
          <polygon points={`${x - W / 2},${top + H / 2} ${x},${top + H} ${x},${top + H + 4} ${x - W / 2},${top + H / 2 + 4}`} fill="#5fae3f" />
          <polygon points={`${x + W / 2},${top + H / 2} ${x},${top + H} ${x},${top + H + 4} ${x + W / 2},${top + H / 2 + 4}`} fill="#4e9a36" />
        </>
      )}
      {k === 'glass' && <path d={`M${x - W / 4} ${top + H / 2 + d * 0.3}l6 -3`} stroke="#fff" strokeWidth="2" strokeLinecap="round" />}
    </>
  );
}
function Flowers({ r, c, z }) {
  const x = OX + ((c - r) * W) / 2;
  const y = (c + r) * (H / 2) + OY - z * Z + H / 2;
  return (
    <>
      {[
        [-9, -1, '#f472b6'],
        [7, 0, '#facc15'],
        [0, 5, '#a78bfa'],
        [-2, -5, '#fb7185'],
      ].map(([dx, dy, col]) => (
        <g key={`${dx}${dy}`}>
          <rect x={x + dx - 0.8} y={y + dy} width="1.6" height="5" fill="#3f8f2f" />
          <rect x={x + dx - 3} y={y + dy - 3} width="6" height="6" fill={col} />
          <rect x={x + dx - 1} y={y + dy - 1} width="2" height="2" fill="#fff7cc" />
        </g>
      ))}
    </>
  );
}
export function IslandMap({ tiles = {}, wear, onTile, onPip }) {
  const cols = [];
  for (let sum = 0; sum <= (SIZE - 1) * 2; sum++) {
    for (let r = 0; r < SIZE; r++) {
      const c = sum - r;
      if (c < 0 || c >= SIZE) continue;
      cols.push([r, c]);
    }
  }
  return (
    <div className={`isl-map isl-3d${onTile ? '' : ' isl-map-view'}`}>
      <svg viewBox={`0 0 ${SIZE * W} ${VIEW_H}`} role="group" aria-label="Pip's island">
        {cols.map(([r, c]) => {
          const i = r * SIZE + c;
          const t = MAP[i];
          if (t === '~')
            return (
              <g key={i} aria-hidden="true">
                <Cube r={r} c={c} z={-1} k="water" />
              </g>
            );
          const gl = t === 'g' ? 1 : 0;
          const stack = stackOf(tiles[i]);
          const parts = [<Cube key="s" r={r} c={c} z={-1} k="sand" />];
          if (gl) parts.push(<Cube key="g" r={r} c={c} z={0} k="grass" />);
          if (i === PIP_AT) {
            const x = OX;
            const y = (c + r) * (H / 2) + OY - gl * Z + H / 2;
            return (
              <g key={i} className="isl-col isl-pip3" onClick={onPip} role={onPip ? 'button' : undefined} aria-label="Pip">
                {parts}
                <ellipse cx={x} cy={y + 2} rx="11" ry="3.5" fill="rgba(0,0,0,0.2)" />
                <foreignObject x={x - 20} y={y - 38} width="40" height="42">
                  <Pip size={38} mood="wave" wear={wear || {}} />
                </foreignObject>
              </g>
            );
          }
          stack.forEach((it, j) => {
            const z = gl + j;
            if (it === 'tree') {
              parts.push(<Cube key={`${j}a`} r={r} c={c} z={z} k="trunk" />, <Cube key={`${j}b`} r={r} c={c} z={z + 1} k="trunk" />, <Cube key={`${j}c`} r={r} c={c} z={z + 2} k="leaf" />, <Cube key={`${j}d`} r={r} c={c} z={z + 3} k="leaf" />);
            } else if (it === 'flowers') parts.push(<Flowers key={j} r={r} c={c} z={z} />);
            else if (it === 'pond') parts.push(<Cube key={j} r={r} c={c} z={z - 1} k="pond" />);
            else if (it === 'path') parts.push(<Cube key={j} r={r} c={c} z={z} k="path" h={0.25} />);
            else parts.push(<Cube key={j} r={r} c={c} z={z} k={it} />);
          });
          const name = stack.length ? stack.map((x) => ITEMS.find((y) => y.id === x)?.name).join(', ') : t === 's' ? 'Sand' : 'Grass';
          return onTile ? (
            <g
              key={i}
              className="isl-col"
              role="button"
              tabIndex={0}
              aria-label={name}
              onClick={() => onTile(i)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onTile(i)}
            >
              {parts}
            </g>
          ) : (
            <g key={i} aria-label={name}>
              {parts}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function Island({ playerId, grade = '2' }) {
  useStars();
  const [, redraw] = useState(0);
  const [pick, setPick] = useState('wood');
  const b = islandBlocks(playerId, grade);
  const tiles = b.me.tiles;
  // The math question: answer it right for more blocks.
  const newQ = () => {
    const f = gameFact(grade);
    const picks = [f.answer, ...nearMisses(f.answer, 3)].sort(() => Math.random() - 0.5);
    return { ...f, picks, wrong: [] };
  };
  const [q, setQ] = useState(newQ);
  const [got, setGot] = useState(0);
  function answer(n) {
    if (n !== q.answer) {
      playIncorrectBuzz();
      setQ({ ...q, wrong: [...q.wrong, n] });
      return;
    }
    playCorrectChime();
    const all = readAll();
    all[playerId] = { ...b.me, quiz: (b.me.quiz || 0) + 1 };
    writeAll(all);
    setGot((g) => g + 1);
    setQ(newQ());
  }

  function place(i) {
    const all = readAll();
    const me = { ...b.me, tiles: { ...tiles } };
    const stack = stackOf(me.tiles[i]);
    const top = stack[stack.length - 1];
    if (pick === 'erase') {
      if (!stack.length) return;
      stack.pop();
      playStickerPick();
    } else {
      if (top && GROUND_ONLY.has(top)) {
        playIncorrectBuzz();
        speak(`You can't build on top of ${top === 'flowers' ? 'flowers' : `a ${top}`}. Take it off first.`);
        return;
      }
      if (GROUND_ONLY.has(pick) && stack.length) {
        playIncorrectBuzz();
        speak(`${ITEMS.find((x) => x.id === pick).name} goes on the ground.`);
        return;
      }
      if (stack.length >= MAX_UP) {
        playIncorrectBuzz();
        speak("That's as high as it goes!");
        return;
      }
      if (COST[pick] > b.left) {
        playIncorrectBuzz();
        speak('You need more blocks! Answer a math question to earn more.');
        return;
      }
      stack.push(pick);
      playStickerPick();
    }
    if (stack.length) me.tiles[i] = stack.join(',');
    else delete me.tiles[i];
    all[playerId] = me;
    writeAll(all);
    redraw((n) => n + 1);
  }

  return (
    <div className="isl">
      <PipPals playerId={playerId} />
      <div className="isl-head">
        <span className="isl-count">
          <i className="isl-block isl-wood" aria-hidden="true" /> {b.left} {b.left === 1 ? 'block' : 'blocks'} to build with
        </span>
      </div>
      <div className="isl-quiz">
        <span className="isl-quiz-head">
          <b>Answer for +{PER_ANSWER} blocks</b>
          {got > 0 && <small>+{got * PER_ANSWER} so far</small>}
        </span>
        <span className="isl-quiz-q">{q.text} = ?</span>
        <span className="isl-quiz-picks">
          {q.picks.map((n) => (
            <button key={n} type="button" disabled={q.wrong.includes(n)} onClick={() => answer(n)}>
              {n}
            </button>
          ))}
        </span>
      </div>
      <IslandMap tiles={tiles} onTile={place} onPip={() => speak(Object.keys(tiles).length ? 'I love my island!' : "Let's build something!")} />
      <div className="isl-palette" role="radiogroup" aria-label="What to place">
        {ITEMS.map((x) => (
          <button key={x.id} type="button" role="radio" aria-checked={pick === x.id} className={`isl-pick${pick === x.id ? ' isl-pick-on' : ''}`} onClick={() => setPick(x.id)}>
            <span className="isl-pick-art">
              <ItemArt id={x.id} />
            </span>
            <small>{x.name}</small>
            <small className="isl-cost">{x.cost}</small>
          </button>
        ))}
        <button type="button" role="radio" aria-checked={pick === 'erase'} className={`isl-pick${pick === 'erase' ? ' isl-pick-on' : ''}`} onClick={() => setPick('erase')}>
          <span className="isl-pick-art">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 16l8-8 6 6-5 5H8z" fill="#fda4af" stroke="#be123c" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M3 21h18" stroke="#be123c" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </span>
          <small>Take off top</small>
          <small className="isl-cost">back</small>
        </button>
      </div>
      <div className="isl-earn">
        <b>Earn more blocks</b>
        <span>
          <span>Each right answer above</span>
          <b>+{PER_ANSWER}</b>
        </span>
        <span>
          <span>Each star in a game level</span>
          <b>+{PER_STAR}</b>
        </span>
        <span>
          <span>Each Daily Math sheet</span>
          <b>+{PER_SHEET}</b>
        </span>
        <small>
          So far: {b.quiz} right {b.quiz === 1 ? 'answer' : 'answers'}, {b.stars} {b.stars === 1 ? 'star' : 'stars'} and {b.sheets} {b.sheets === 1 ? 'sheet' : 'sheets'}, plus {START} to start. Tap a block again to stack another on top. Taking one off gives its blocks back.
        </small>
      </div>
    </div>
  );
}

// The small button on the home page, next to Pip's Closet.
export function IslandPill({ playerId, grade, onOpen }) {
  useStars();
  const b = islandBlocks(playerId, grade);
  return (
    <button type="button" className="home-closet home-closet-sm isl-pill" onClick={onOpen}>
      {"Pip's Island"} <span className="home-closet-stars">{b.left}</span>
    </button>
  );
}
