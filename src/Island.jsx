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
const spentOn = (tiles) => Object.values(tiles).reduce((n, it) => n + (COST[it] || 0), 0);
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

// The island's map: water, sand, grass, what's built and Pip in the
// middle (in their outfit when given). With no onTile it's only to look at
// (a friend's island).
export function IslandMap({ tiles = {}, wear, onTile, onPip, small = false }) {
  return (
    <div className={`isl-map${small ? ' isl-map-sm' : ''}${onTile ? '' : ' isl-map-view'}`} style={{ '--n': SIZE }}>
      {MAP.split('').map((c, i) => {
        if (i === PIP_AT)
          return (
            <button key={i} type="button" className="isl-tile isl-g isl-pip" aria-label="Pip" onClick={onPip} disabled={!onPip}>
              <Pip size={small ? 26 : 34} mood="wave" wear={wear || {}} />
            </button>
          );
        if (c === '~') return <span key={i} className="isl-tile isl-water" aria-hidden="true" />;
        const it = COST[tiles[i]] ? tiles[i] : null;
        const name = it ? ITEMS.find((x) => x.id === it)?.name : c === 's' ? 'Sand' : 'Grass';
        return onTile ? (
          <button key={i} type="button" className={`isl-tile isl-${c}`} aria-label={name} onClick={() => onTile(i)}>
            {it && <ItemArt id={it} />}
          </button>
        ) : (
          <span key={i} className={`isl-tile isl-${c}`} aria-label={name}>
            {it && <ItemArt id={it} />}
          </span>
        );
      })}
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
    const had = me.tiles[i];
    if (pick === 'erase' || had === pick) {
      if (!had) return;
      delete me.tiles[i];
      playStickerPick();
    } else {
      const need = COST[pick] - (had ? COST[had] : 0);
      if (need > b.left) {
        playIncorrectBuzz();
        speak('You need more blocks! Answer a math question to earn more.');
        return;
      }
      me.tiles[i] = pick;
      playStickerPick();
    }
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
          <small>Take off</small>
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
          So far: {b.quiz} right {b.quiz === 1 ? 'answer' : 'answers'}, {b.stars} {b.stars === 1 ? 'star' : 'stars'} and {b.sheets} {b.sheets === 1 ? 'sheet' : 'sheets'}, plus {START} to start. Taking a thing off gives its blocks back.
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
