import { useEffect, useRef, useState } from 'react';
import Pip from './Pip.jsx';
import { PipPals } from './Friends.jsx';
import PipCloset from './PipCloset.jsx';
import { closetFor } from './pipCloset.js';
import { lockFor } from './gameLock.js';
import { dailyFor } from './dailyMath.js';
import { totalStars, useStars } from './levels.js';
import { gameFact, nearMisses } from './ops.js';
import { fenceSpot, jobProgress, jobQuestions, jobToday } from './islandJobs.js';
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
const SIZE = 9;
const PIP_AT = 4 * SIZE + 4;
// The island grew a ring of new spots round the first 9 x 9 (so it doesn't
// get crowded): rows and columns -1 to 9. The first squares keep their
// numbers (so islands built before stay put, and older app versions still
// show them); new spots are saved as "row,col".
const LO = -1;
const HI = SIZE;
const LAND_R2 = 32.5; // a round island, in spots from the middle
export const spotKey = (r, c) => (r >= 0 && r < SIZE && c >= 0 && c < SIZE ? r * SIZE + c : `${r},${c}`);
const landOf = (r, c) => {
  const u = c - 4;
  const v = r - 4;
  const d = u * u + v * v;
  return d <= 19 ? 'g' : d <= LAND_R2 ? 's' : '~';
};
export const ITEMS = [
  { id: 'wood', name: 'Wood', cost: 1 },
  { id: 'stone', name: 'Stone', cost: 1 },
  { id: 'glass', name: 'Glass', cost: 1 },
  { id: 'roof', name: 'Roof', cost: 1 },
  { id: 'door', name: 'Door', cost: 1 },
  { id: 'window', name: 'Window', cost: 1 },
  { id: 'fence', name: 'Fence', cost: 1 },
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
  const earned = START + totalStars(playerId) * PER_STAR + me.sheets.n * PER_SHEET + quiz * PER_ANSWER + (me.jobBonus || 0);
  return { earned, left: earned - spentOn(me.tiles), sheets: me.sheets.n, stars: totalStars(playerId), quiz, me };
}

// Each piece in the palette: the same drawing as on the island.
function ItemArt({ id }) {
  return (
    <svg viewBox={id === 'tree' ? '-18 -38 36 44' : id === 'roof' ? '-17 -19 34 28' : GROUND_ONLY.has(id) ? '-18 -14 36 24' : '-16 -21 32 30'} aria-hidden="true">
      <Thing x={0} y={0} it={id} j={0} />
    </svg>
  );
}

// The round island (seen a little from above): a round beach and a green
// hill in a ring of sea. Each land square is a spot to build on, and what's
// built is round and bubbly: wood, stone and glass are puffy round layers
// that stack up to MAX_UP (a red roof is a dome on top), trees are round,
// ponds and paths lie on the ground. A square's stack is saved as
// "wood,wood,roof" (one item, as before, still works).
export const MAX_UP = 6;
const GROUND_ONLY = new Set(['tree', 'flowers', 'pond', 'path', 'fence']);
export const stackOf = (v) => (typeof v === 'string' && v ? v.split(',').filter((x) => COST[x]) : []);
const VW = 430;
const CX = VW / 2;
const CY = 160;
const DX = 17; // half a spot, across
const DY = 8.5; // half a spot, down
const LAYER = 12; // how tall one layer is
const spotAt = (r, c) => {
  const u = c - (SIZE - 1) / 2;
  const v = r - (SIZE - 1) / 2;
  return { x: CX + (u - v) * DX, y: CY + (u + v) * DY };
};
// Each block's three faces: top (lit), left, right (in shade), and lines.
const PUFF = {
  wood: ['#f2bd80', '#d9944f', '#a86a34', '#8a5427'],
  stone: ['#e1e6ee', '#b9c2cf', '#8b95a6', '#6f7a8c'],
  glass: ['#e9fcff', '#b7ecf5', '#7fcfe0', '#ffffff'],
  roof: ['#ff8a7a', '#ef5b4c', '#b8392d', '#8f2a21'],
  door: ['#fff4dc', '#f6dfb2', '#dcb982', '#b48a4f'], // a cream wall with a door in it
  window: ['#fff4dc', '#f6dfb2', '#dcb982', '#b48a4f'], // the same wall, with windows
};
// One layer of a building: a soft-cornered block that looks like what it
// is (wood planks, stone bricks, a glass window), and a pointed red roof.
// No dark spots or holes: crowded islands full of those looked like bumps.
function Puff({ x, y, k, j }) {
  const [top, left, right, line] = PUFF[k];
  const yy = y - j * LAYER; // the bottom of this layer
  const T = yy - LAYER; // its top
  const W = 13; // half a block across (a little less than a spot)
  const H = 6.5; // half a block, front to back
  if (k === 'roof') {
    const ax = x;
    const ay = yy - 17;
    return (
      <g strokeLinejoin="round">
        <path d={`M${x - W - 2} ${yy}L${x} ${yy + H + 1}L${ax} ${ay}Z`} fill={left} stroke={left} strokeWidth="1.5" />
        <path d={`M${x} ${yy + H + 1}L${x + W + 2} ${yy}L${ax} ${ay}Z`} fill={right} stroke={right} strokeWidth="1.5" />
        <path d={`M${x - W + 3} ${yy - 1}L${ax - 1} ${ay + 4}`} stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".45" />
        <path d={`M${x} ${yy + H + 1}L${ax} ${ay}`} stroke={line} strokeWidth=".8" opacity=".5" />
      </g>
    );
  }
  const topD = `M${x} ${T - H}L${x + W} ${T}L${x} ${T + H}L${x - W} ${T}Z`;
  const leftD = `M${x - W} ${T}L${x} ${T + H}L${x} ${yy + H}L${x - W} ${yy}Z`;
  const rightD = `M${x} ${T + H}L${x + W} ${T}L${x + W} ${yy}L${x} ${yy + H}Z`;
  const glass = k === 'glass';
  return (
    <g strokeLinejoin="round" opacity={glass ? 0.92 : 1}>
      <path d={leftD} fill={left} stroke={left} strokeWidth="1.2" />
      <path d={rightD} fill={right} stroke={right} strokeWidth="1.2" />
      <path d={topD} fill={top} stroke={top} strokeWidth="1.2" />
      {k === 'wood' && (
        <g stroke={line} strokeWidth=".7" opacity=".55">
          <path d={`M${x - W} ${T + 4}L${x} ${T + H + 4}L${x + W} ${T + 4}M${x - W} ${T + 8}L${x} ${T + H + 8}L${x + W} ${T + 8}`} fill="none" />
        </g>
      )}
      {k === 'stone' && (
        <g stroke={line} strokeWidth=".7" opacity=".55" fill="none">
          <path d={`M${x - W} ${T + 6}L${x} ${T + H + 6}L${x + W} ${T + 6}M${x - 7} ${T + 3.5}v6M${x + 6} ${T + 9.5}v5M${x - 4} ${T + 12}v-5`} />
        </g>
      )}
      {glass && (
        <g stroke="#fff" fill="none" strokeLinecap="round">
          <path d={`M${x - W + 3} ${T + 7}l4 -3`} strokeWidth="1.6" />
          <path d={`M${x + 4} ${T + H + 6}l4 -3`} strokeWidth="1.3" opacity=".8" />
          <path d={`M${x} ${T + H}V${yy + H}`} strokeWidth=".8" opacity=".9" />
        </g>
      )}
      {k === 'door' &&
        (() => {
          // An arched red door with a gold knob, on the front-left side.
          const at = (f, up = 0) => [x - W + f * W, yy + f * H - up];
          const hd = LAYER * 0.88;
          const [ax, ay] = at(0.24);
          const [bx, by] = at(0.76);
          const [tx, ty] = at(0.51, hd + 2.6);
          const [kx, ky] = at(0.66, hd * 0.42);
          return (
            <g>
              <path d={`M${ax} ${ay}L${ax} ${ay - hd}Q${tx} ${ty} ${bx} ${by - hd}L${bx} ${by}Z`} fill="#c2452d" stroke="#8a2a18" strokeWidth=".8" />
              <path d={`M${(ax + bx) / 2} ${(ay + by) / 2}V${(ay + by) / 2 - hd - 1}`} stroke="#8a2a18" strokeWidth=".5" opacity=".6" />
              <circle cx={kx} cy={ky} r="1" fill="#ffd43b" />
            </g>
          );
        })()}
      {k === 'window' &&
        (() => {
          // A blue window with white panes on each side of the block.
          const pane = (sx, sy) => {
            // sx: -1 front-left side, 1 front-right side
            const at = (f, up) => (sx < 0 ? [x - W + f * W, yy + f * H - up] : [x + f * W, yy + H - f * H - up]);
            const lo = LAYER * 0.22;
            const hi = LAYER * 0.78;
            const q = [at(0.28, lo), at(0.72, lo), at(0.72, hi), at(0.28, hi)];
            const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            const [m1, m2, m3, m4] = [mid(q[0], q[1]), mid(q[1], q[2]), mid(q[2], q[3]), mid(q[3], q[0])];
            return (
              <g key={sx}>
                <path d={`M${q.map((pt) => pt.join(' ')).join('L')}Z`} fill={sy} stroke="#fff" strokeWidth="1.1" strokeLinejoin="round" />
                <path d={`M${m1[0]} ${m1[1]}L${m3[0]} ${m3[1]}M${m2[0]} ${m2[1]}L${m4[0]} ${m4[1]}`} stroke="#fff" strokeWidth=".8" />
              </g>
            );
          };
          return (
            <g>
              {pane(-1, '#7fd3f0')}
              {pane(1, '#58b6db')}
            </g>
          );
        })()}
      {/* A soft light edge where the top meets the front. */}
      <path d={`M${x - W} ${T}L${x} ${T + H}L${x + W} ${T}`} fill="none" stroke="#fff" strokeWidth=".9" opacity=".5" />
    </g>
  );
}
// A soft shadow on the ground, cast to the right (the sun is up on the left).
const Shade = ({ x, y, w = 14 }) => <ellipse cx={x + 4} cy={y + 2.5} rx={w} ry={w * 0.42} fill="#1d5a2a" opacity=".22" />;
// A white picket fence. Fences side by side join up: `links` lists the
// neighbouring spots (as [row step, column step]) that have a fence too.
function Picket({ x, y, links }) {
  const ends = (links && links.length ? links : [[0, -1], [0, 1]]).map(([dr, dc]) => [x + ((dc - dr) * DX) / 2, y + ((dc + dr) * DY) / 2]);
  const post = (px, py, k) => <path key={k} d={`M${px - 1.6} ${py}V${py - 9}l1.6 -2.2l1.6 2.2V${py}Z`} fill="#fffdf7" stroke="#b9ab8f" strokeWidth=".6" strokeLinejoin="round" />;
  return (
    <g>
      {ends.map(([ex, ey], k) => (
        <g key={k} strokeLinecap="round">
          {[-3.2, -7].map((dy) => (
            <g key={dy}>
              <line x1={x} y1={y + dy} x2={ex} y2={ey + dy} stroke="#b9ab8f" strokeWidth="2.4" />
              <line x1={x} y1={y + dy} x2={ex} y2={ey + dy} stroke="#fffdf7" strokeWidth="1.4" />
            </g>
          ))}
        </g>
      ))}
      {ends.map(([ex, ey], k) => post((x + ex) / 2, (y + ey) / 2 + 0.5, `m${k}`))}
      {post(x, y + 0.5, 'c')}
    </g>
  );
}
function Thing({ x, y, it, j, links }) {
  if (it === 'fence') return <Picket x={x} y={y} links={links} />;
  if (it === 'tree')
    return (
      <g>
        <Shade x={x + 3} y={y} w={11} />
        <rect x={x - 2.5} y={y - 20} width="5" height="21" rx="2.5" fill="#8a5a32" />
        <rect x={x} y={y - 20} width="2.5" height="21" rx="1.2" fill="#6e4524" />
        <circle cx={x + 7} cy={y - 18} r="7.5" fill="#2f8f48" />
        <circle cx={x} cy={y - 26} r="11.5" fill="#3fae5c" />
        <circle cx={x + 4} cy={y - 23} r="8" fill="#349c51" />
        <circle cx={x - 7} cy={y - 18} r="7.5" fill="#4cc06a" />
        <ellipse cx={x - 4} cy={y - 32} rx="4.5" ry="2.8" fill="#fff" opacity=".4" />
      </g>
    );
  if (it === 'flowers')
    return (
      <g>
        {[
          [-7, 0, '#f472b6'],
          [6, 1, '#facc15'],
          [0, 4, '#a78bfa'],
        ].map(([dx, dy, col]) => (
          <g key={dx}>
            <path d={`M${x + dx} ${y + dy}v-6`} stroke="#3f8f2f" strokeWidth="1.4" />
            <circle cx={x + dx} cy={y + dy - 7} r="3" fill={col} />
            <circle cx={x + dx} cy={y + dy - 7} r="1.1" fill="#fff7cc" />
          </g>
        ))}
      </g>
    );
  if (it === 'pond')
    return (
      <g>
        <ellipse cx={x} cy={y + 1} rx="16" ry="8" fill="#5c8f3a" />
        <ellipse cx={x} cy={y} rx="15" ry="7" fill="#2f86c4" />
        <ellipse cx={x + 1} cy={y + 1} rx="12" ry="5" fill="#4fb3ea" />
        <ellipse cx={x - 4} cy={y - 2} rx="5" ry="1.6" fill="#fff" opacity=".55" className="isl-wave" />
      </g>
    );
  if (it === 'path')
    return (
      <g fill="#efe4cc" stroke="#d3c4a3" strokeWidth="0.8">
        <ellipse cx={x - 6} cy={y} rx="5" ry="2.6" />
        <ellipse cx={x + 5} cy={y - 2} rx="4.5" ry="2.4" />
        <ellipse cx={x + 1} cy={y + 3} rx="4" ry="2.2" />
      </g>
    );
  return (
    <>
      {j === 0 && <Shade x={x} y={y} w={15} />}
      <Puff x={x} y={y} k={it} j={j} />
    </>
  );
}
// A wavy oval (a natural shoreline): points round an oval nudged in and
// out, joined with smooth curves. The same seed draws the same shape.
function shore(cx, cy, rx, ry, wob, seed) {
  const n = 14;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + wob * (Math.sin(a * 2 + seed) * 0.7 + 0.5 * Math.sin(a * 3 + seed * 1.7) + 0.3 * Math.sin(a * 5 + seed * 2.3));
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });
  const p = (i) => pts[(i + n) % n];
  let d = `M${p(0)[0].toFixed(1)} ${p(0)[1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return `${d}Z`;
}
// Pinch to zoom the island (1x to 3x) and drag it about when zoomed, on the
// build screen. A drag isn't a tap, so nothing is built by moving around.
function useZoom(on) {
  const box = useRef(null);
  const pan = useRef(null);
  const svg = useRef(null);
  const z = useRef({ s: 1, x: 0, y: 0 });
  const [zoomed, setZoomed] = useState(false);
  const g = useRef({ pts: new Map(), start: null, moved: false, raf: 0 });
  const MAX = 4;
  // The transform goes straight on the drawing (no redraw while fingers
  // move), once a frame, so pinching and dragging stay smooth.
  const paint = () => {
    if (g.current.raf) return;
    g.current.raf = requestAnimationFrame(() => {
      g.current.raf = 0;
      const { s, x, y } = z.current;
      if (svg.current) svg.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s})`;
    });
  };
  const clamp = (n) => {
    const el = pan.current;
    if (!el) return n;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const s = Math.min(MAX, Math.max(1, n.s));
    return { s, x: Math.min(0, Math.max(w * (1 - s), n.x)), y: Math.min(0, Math.max(h * (1 - s), n.y)) };
  };
  const set = (n) => {
    z.current = clamp(n);
    paint();
  };
  const local = (e) => {
    const r = pan.current.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const begin = () => {
    const p = [...g.current.pts.values()];
    if (!p.length) return;
    const mid = p.length > 1 ? [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2] : p[0];
    const dist = p.length > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0;
    g.current.start = { mid, dist, z: { ...z.current } };
  };
  const end = (e) => {
    g.current.pts.delete(e.pointerId);
    if (g.current.pts.size) begin();
    else setZoomed(z.current.s > 1.02);
  };
  if (!on) return { box, pan, svg, handlers: {}, zoomed: false, reset: () => {} };
  const handlers = {
    onPointerDown: (e) => {
      if (!pan.current) return;
      g.current.pts.set(e.pointerId, local(e));
      if (g.current.pts.size === 1) g.current.moved = false;
      begin();
    },
    onPointerMove: (e) => {
      if (!g.current.pts.has(e.pointerId)) return;
      g.current.pts.set(e.pointerId, local(e));
      const st = g.current.start;
      const p = [...g.current.pts.values()];
      if (p.length > 1 && st.dist) {
        const mid = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2];
        const s = Math.min(MAX, Math.max(1, (st.z.s * Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1])) / st.dist));
        // Keep the spot under the fingers where it was.
        const ix = (st.mid[0] - st.z.x) / st.z.s;
        const iy = (st.mid[1] - st.z.y) / st.z.s;
        set({ s, x: mid[0] - ix * s, y: mid[1] - iy * s });
        g.current.moved = true;
      } else if (p.length === 1 && st.z.s > 1) {
        const dx = p[0][0] - st.mid[0];
        const dy = p[0][1] - st.mid[1];
        if (Math.abs(dx) + Math.abs(dy) > 6) g.current.moved = true;
        if (g.current.moved) set({ s: st.z.s, x: st.z.x + dx, y: st.z.y + dy });
      }
    },
    onPointerUp: end,
    onPointerCancel: end,
    onClickCapture: (e) => {
      if (g.current.moved) {
        e.stopPropagation();
        e.preventDefault();
        g.current.moved = false;
      }
    },
  };
  return {
    box,
    pan,
    svg,
    handlers,
    zoomed,
    reset: () => {
      z.current = { s: 1, x: 0, y: 0 };
      if (svg.current) {
        svg.current.style.transition = 'transform .25s ease';
        paint();
        setTimeout(() => svg.current && (svg.current.style.transition = ''), 300);
      }
      setZoomed(false);
    },
  };
}

// The island itself, set in the sea: shallow turquoise water round it, a
// beach with wet sand and foam, a green hill sloping down to the sand,
// palms and rocks on the beach, and a little dock with a boat. When
// building, soft dots show where things go.
function IslandGround({ build, order }) {
  const g = (dx, dy, rx, ry, w, seed) => shore(CX + dx, CY + dy, rx, ry, w, seed);
  return (
    <g>
      <defs>
        <radialGradient id="isl-shallow" cx="50%" cy="45%" r="50%">
          <stop offset="45%" stopColor="#6fdbe0" stopOpacity=".9" />
          <stop offset="75%" stopColor="#56c3e6" stopOpacity=".5" />
          <stop offset="100%" stopColor="#56c3e6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="isl-grass" cx="38%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#9be36b" />
          <stop offset="60%" stopColor="#7ccd52" />
          <stop offset="100%" stopColor="#5fb23e" />
        </radialGradient>
      </defs>
      {/* The sea floor shows through shallow water round the island,
          fading into the deep blue. */}
      <ellipse cx={CX} cy={CY + 18} rx="250" ry="122" fill="url(#isl-shallow)" />
      <path d={g(0, 10, 214, 104, 0.05, 1)} fill="#9fe7dc" opacity=".55" />
      {[0, 1, 2].map((k) => (
        <path key={k} d={g(0, 12, 204 + k * 14, 99 + k * 7, 0.03, 2 + k)} fill="none" stroke="#fff" strokeWidth={1.8 - k * 0.4} opacity={0.45 - k * 0.12} className="isl-ripple" style={{ animationDelay: `${k * -1.1}s` }} />
      ))}
      {/* Beach: wet sand where the waves reach, dry sand above, foam on the edge. */}
      <path d={g(0, 7, 194, 94, 0.045, 1)} fill="#e2bf78" />
      <path d={g(0, 3, 186, 89, 0.045, 1)} fill="#f7e0a0" />
      <path d={g(0, 7, 194, 94, 0.045, 1)} fill="none" stroke="#fff" strokeWidth="2.6" opacity=".85" className="isl-foam" />
      <path d={g(0, 9, 200, 97, 0.045, 1)} fill="none" stroke="#fff" strokeWidth="1.2" opacity=".5" className="isl-foam" style={{ animationDelay: '-1.6s' }} />
      {/* The green hill: a soft grassy slope down to the sand. */}
      <path d={g(0, 7, 160, 77, 0.06, 7)} fill="#e9d08e" opacity=".9" />
      <path d={g(0, 5, 157, 75, 0.06, 7)} fill="#5aa63a" />
      <path d={g(0, 1, 154, 73, 0.06, 7)} fill="url(#isl-grass)" />
      <path d={g(-44, -18, 66, 24, 0.08, 4)} fill="#a6ea78" opacity=".55" />
      {/* Little tufts of grass. */}
      {[[-90, 20], [70, -30], [110, 30], [-40, -50], [20, 52], [-120, -10]].map(([dx, dy]) => (
        <path key={`${dx}${dy}`} d={`M${CX + dx} ${CY + dy}l-2 -5M${CX + dx} ${CY + dy}l0 -6M${CX + dx} ${CY + dy}l2 -5`} stroke="#4e9e34" strokeWidth="1.3" strokeLinecap="round" />
      ))}
      {build &&
        order.map(([r, c]) => {
          const { x, y } = spotAt(r, c);
          return <ellipse key={`${r},${c}`} cx={x} cy={y} rx="3" ry="1.5" fill="#fff" opacity={landOf(r, c) === 'g' ? 0.4 : 0.55} />;
        })}
      {/* Rocks and palms on the beach, a dock and a boat. */}
      <Rock x={CX - 176} y={CY + 30} s={1} />
      <Rock x={CX + 168} y={CY - 8} s={0.8} />
      <Rock x={CX + 60} y={CY + 108} s={0.7} />
      <Palm x={CX - 168} y={CY - 6} flip={false} />
      <Palm x={CX + 178} y={CY + 26} flip />
      <g className="isl-dock">
        <path d={`M${CX + 112} ${CY + 82}l40 20l10 -5l-40 -20z`} fill="#b07a45" stroke="#7d5230" strokeWidth="1" />
        {[0, 1, 2, 3].map((k) => (
          <path key={k} d={`M${CX + 118 + k * 10} ${CY + 82 + k * 5}l10 -5`} stroke="#7d5230" strokeWidth=".8" />
        ))}
        <rect x={CX + 150} y={CY + 99} width="2.4" height="8" fill="#6e4524" />
      </g>
      <g className="isl-boat">
        <path d={`M${CX + 168} ${CY + 112}q14 9 30 0l-4 6q-11 5 -22 0z`} fill="#fff" stroke="#c9d6e6" strokeWidth=".8" />
        <path d={`M${CX + 183} ${CY + 111}v-20l11 18z`} fill="#ffd23f" />
        <path d={`M${CX + 183} ${CY + 111}v-20`} stroke="#8a5a32" strokeWidth="1.2" />
      </g>
    </g>
  );
}
function Palm({ x, y, flip }) {
  // A leaning trunk with rings, full leaves in two greens and coconuts.
  const f = flip ? -1 : 1;
  const tx = x - 5 * f;
  const ty = y - 36;
  const leaf = 'M0 0 Q11 -9 25 0 Q20 -1 15 1 Q8 2 0 3Z';
  return (
    <g>
      <ellipse cx={x + 6 * f} cy={y + 2} rx="14" ry="4" fill="#000" opacity=".12" />
      <path d={`M${x - 3} ${y}Q${x + 4 * f} ${y - 18} ${tx - 1.6} ${ty}L${tx + 1.6} ${ty + 1}Q${x + 7 * f} ${y - 18} ${x + 3} ${y}Z`} fill="#a87445" />
      {[6, 13, 20, 27].map((d) => (
        <path key={d} d={`M${x - 3 + (f * d) / 9} ${y - d}l${5 - d / 10} 1`} stroke="#7a4f2a" strokeWidth="1" strokeLinecap="round" />
      ))}
      <g className="isl-palm-top" style={{ transformOrigin: `${tx}px ${ty}px`, animationDelay: `${(x % 5) * -0.7}s` }}>
        {[[-58, '#2f8f48'], [-18, '#3fae5c'], [22, '#2f8f48']].map(([a, c]) => (
          <g key={a}>
            <path d={leaf} fill={c} transform={`translate(${tx} ${ty}) rotate(${a})`} />
            <path d={leaf} fill={c === '#3fae5c' ? '#2f8f48' : '#3fae5c'} transform={`translate(${tx} ${ty}) scale(-1 1) rotate(${a})`} />
          </g>
        ))}
        <path d={leaf} fill="#4cc26a" transform={`translate(${tx} ${ty}) rotate(-92) scale(.7)`} />
        <circle cx={tx - 2} cy={ty + 3} r="2.6" fill="#6b4226" />
        <circle cx={tx + 2.5} cy={ty + 3.5} r="2.4" fill="#7d5030" />
      </g>
    </g>
  );
}
function Rock({ x, y, s }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="3" cy="3" rx="13" ry="4" fill="#000" opacity=".12" />
      <path d="M-11 2q-2 -9 6 -12q8 -4 13 2q5 5 2 10q-10 4 -21 0z" fill="#9aa3b2" />
      <path d="M-5 -10q8 -4 13 2q-6 -1 -10 4q-3 -4 -3 -6z" fill="#c3cad6" />
    </g>
  );
}

// A spot's key back to its row and column ("r,c", or a number on the first 9 x 9).
const keyToSpot = (k) => {
  if (typeof k === 'string' && k.includes(',')) return k.split(',').map(Number);
  const n = Number(k);
  return Number.isFinite(n) ? [Math.floor(n / SIZE), n % SIZE] : [4, 4];
};
// The spot under a point of the drawing.
const spotUnder = (x, y) => {
  const a = (x - CX) / DX; // u - v
  const b = (y - CY) / DY; // u + v
  return [Math.round((b - a) / 2 + 4), Math.round((a + b) / 2 + 4)];
};

export function IslandMap({ tiles = {}, wear, onTile, onPip, onPipMove, pipAt = PIP_AT, bare = false, pipSize = 54, fence = null }) {
  const zoom = useZoom(Boolean(onTile) && !bare);
  const order = [];
  for (let sum = LO * 2; sum <= HI * 2; sum++)
    for (let r = LO; r <= HI; r++) {
      const c = sum - r;
      if (c >= LO && c <= HI && landOf(r, c) !== '~') order.push([r, c]);
    }
  // Where Pip stands (they can be moved: hold Pip, then drag).
  const [pr, pc] = keyToSpot(pipAt);
  const pipKey = landOf(pr, pc) !== '~' ? spotKey(pr, pc) : PIP_AT;
  const home = spotAt(4, 4);
  const pip = spotAt(...keyToSpot(pipKey));
  // How tall Pip's drawing is (a hat adds room on top, as in Pip.jsx).
  const hat = wear?.hat;
  const pipTall = (pipSize * (132 - (hat ? (hat === 'wizard' || hat === 'unicorn' ? -32 : -24) : 0))) / 120;
  const top = Math.min(CY - 130, home.y - pipTall - 4);
  // Moving Pip: hold Pip for a moment, then drag to an empty spot.
  const [drag, setDrag] = useState(null); // { x, y, r, c, ok }
  const press = useRef({ timer: 0, skipClick: false });
  const toSvg = (cx, cy) => {
    const el = zoom.svg.current;
    const m = el?.getScreenCTM();
    if (!m) return null;
    const pt = new DOMPoint(cx, cy).matrixTransform(m.inverse());
    return { x: pt.x, y: pt.y };
  };
  const canStand = (r, c) => landOf(r, c) !== '~' && !stackOf(tiles[spotKey(r, c)]).length;
  const pipDown = (e) => {
    if (!onPipMove) return;
    e.stopPropagation(); // not a pan or pinch
    const start = [e.clientX, e.clientY];
    let live = null;
    const move = (ev) => {
      if (!live) {
        if (Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) > 10) stop();
        return;
      }
      ev.preventDefault();
      const q = toSvg(ev.clientX, ev.clientY);
      if (!q) return;
      const y = q.y + 18; // Pip stands a little below the finger, so it shows
      // The nearest spot Pip can stand on (empty land), if one is close.
      let best = null;
      for (const [r, c] of order) {
        if (!(canStand(r, c) || spotKey(r, c) === pipKey)) continue;
        const t = spotAt(r, c);
        const d = Math.hypot((t.x - q.x) / DX, (t.y - y) / DY);
        if (d < 1.6 && (!best || d < best.d)) best = { r, c, d };
      }
      const [r, c] = best ? [best.r, best.c] : spotUnder(q.x, y);
      live = { x: q.x, y, r, c, ok: Boolean(best) };
      setDrag(live);
    };
    const up = () => {
      if (live) {
        press.current.skipClick = true;
        if (live.ok && spotKey(live.r, live.c) !== pipKey) {
          playStickerPick();
          onPipMove(spotKey(live.r, live.c));
        } else if (!live.ok) playIncorrectBuzz();
      }
      stop();
    };
    function stop() {
      clearTimeout(press.current.timer);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      live = null;
      setDrag(null);
    }
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    press.current.timer = setTimeout(() => {
      live = { x: pip.x, y: pip.y, r: pr, c: pc, ok: true };
      setDrag(live);
      playStickerPick();
      navigator.vibrate?.(15);
    }, 380);
  };
  const pipClick = () => {
    if (press.current.skipClick) {
      press.current.skipClick = false;
      return;
    }
    onPip?.();
  };
  const at = drag || pip;
  const bottom = CY + 128;
  return (
    <div ref={zoom.box} className={`isl-map isl-round${onTile ? '' : ' isl-map-view'}${bare ? ' isl-bare' : ''}${zoom.zoomed ? ' isl-zoomed' : ''}`} {...zoom.handlers}>
      {zoom.zoomed && (
        <button type="button" className="isl-zoom-reset" onClick={(e) => { e.stopPropagation(); zoom.reset(); }}>
          Zoom out
        </button>
      )}
      <div className="isl-pan" ref={zoom.pan}>
      <svg ref={zoom.svg} style={onTile && !bare ? { transformOrigin: '0 0' } : undefined} viewBox={`0 ${top} ${VW} ${bottom - top}`} role="group" aria-label="Pip's island">
        <IslandGround build={Boolean(onTile) && !bare} order={order} />
        {order.map(([r, c]) => {
          const i = spotKey(r, c);
          const { x, y } = spotAt(r, c);
          const stack = stackOf(tiles[i]);
          const land = landOf(r, c) === 'g' ? 'Grass' : 'Sand';
          const name = stack.length ? stack.map((it) => ITEMS.find((t) => t.id === it)?.name).join(', ') : land;
          const links = stack[0] === 'fence' ? [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([dr, dc]) => stackOf(tiles[spotKey(r + dr, c + dc)])[0] === 'fence') : null;
          const things = stack.map((it, j) => <Thing key={j} x={x} y={y} it={it} j={j} links={links} />);
          if (i === pipKey && !drag)
            return (
          <g key={i} className="isl-col isl-pip3" onClick={pipClick} onPointerDown={pipDown} role={onPip ? 'button' : undefined} aria-label="Pip">
            <ellipse className="isl-pip-shadow" style={{ transformOrigin: `${at.x}px ${at.y + 2}px` }} cx={at.x} cy={at.y + 2} rx={pipSize * 0.3} ry={pipSize * 0.07} fill="rgba(0,0,0,0.16)" />
            {/* Pip's own drawing, placed straight in the picture (iPhones
                draw a foreignObject too big and in the wrong place). */}
            <g className="isl-pip-bob" style={{ transformOrigin: `${at.x}px ${at.y}px` }}>
              <g transform={`translate(${at.x - pipSize / 2} ${at.y - pipTall + (pipSize * 16) / 120})`}>
                <Pip size={pipSize} mood="wave" wear={{ ...(wear || {}), place: undefined }} />
              </g>
            </g>
          </g>
            );
          if (!onTile)
            return (
              <g key={i} aria-label={name}>
                {things}
              </g>
            );
          return (
            <g
              key={i}
              className="isl-col"
              role="button"
              tabIndex={0}
              aria-label={name}
              onClick={() => onTile(i)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onTile(i)}
            >
              <path d={`M${x} ${y - DY}l${DX} ${DY}l${-DX} ${DY}l${-DX} ${-DY}z`} fill="transparent" />
              {things}
              {/* Tall things can be tapped on their body too (not the ground ones). */}
              {stack.length > 0 && !GROUND_ONLY.has(stack[0]) && <rect x={x - 12} y={y - stack.length * LAYER - 4} width="24" height={stack.length * LAYER + 4} fill="transparent" />}
              {stack[0] === 'tree' && <rect x={x - 12} y={y - 36} width="24" height="36" fill="transparent" />}
            </g>
          );
        })}
        {fence && <Fence {...fence} />}
        {drag && (
          <g className="isl-pip-drag" pointerEvents="none">
            {(() => {
              const t = spotAt(drag.r, drag.c);
              return <path d={`M${t.x} ${t.y - DY}l${DX} ${DY}l${-DX} ${DY}l${-DX} ${-DY}z`} fill={drag.ok ? 'rgba(80,220,120,.45)' : 'rgba(255,90,90,.45)'} stroke="#fff" strokeWidth="1.2" />;
            })()}
            <ellipse cx={drag.x} cy={drag.y + 8} rx={pipSize * 0.3} ry={pipSize * 0.07} fill="rgba(0,0,0,0.2)" />
            <g transform={`translate(${drag.x - pipSize / 2} ${drag.y - pipTall + (pipSize * 16) / 120 - 6})`}>
              <Pip size={pipSize} mood="cheer" wear={{ ...(wear || {}), place: undefined }} />
            </g>
          </g>
        )}
      </svg>
      </div>
    </div>
  );
}

// A fence job's fence: a piece along each side of each square round the
// garden, with posts. count shows a number on each piece (perimeter), area
// a yellow numbered square in each spot inside.
function Fence({ r0, c0, rows, cols, count, area }) {
  const pt = (r, c) => spotAt(r, c);
  const sides = [];
  for (let k = 0; k < cols; k++) sides.push([pt(r0 - 0.5, c0 - 0.5 + k), pt(r0 - 0.5, c0 + 0.5 + k)]);
  for (let k = 0; k < rows; k++) sides.push([pt(r0 - 0.5 + k, c0 + cols - 0.5), pt(r0 + 0.5 + k, c0 + cols - 0.5)]);
  for (let k = cols - 1; k >= 0; k--) sides.push([pt(r0 + rows - 0.5, c0 + 0.5 + k), pt(r0 + rows - 0.5, c0 - 0.5 + k)]);
  for (let k = rows - 1; k >= 0; k--) sides.push([pt(r0 + 0.5 + k, c0 - 0.5), pt(r0 - 0.5 + k, c0 - 0.5)]);
  const squares = [];
  for (let r = r0; r < r0 + rows; r++) for (let c = c0; c < c0 + cols; c++) squares.push(pt(r, c));
  return (
    <g className="isl-fence" pointerEvents="none">
      {squares.map((q, k) => (
        <path key={k} d={`M${q.x} ${q.y - DY + 1.5}l${DX - 2} ${DY - 1.5}l${-DX + 2} ${DY - 1.5}l${-DX + 2} ${-DY + 1.5}z`} fill={area ? 'rgba(255,236,140,.8)' : 'rgba(255,255,255,.2)'} stroke={area ? '#e0a800' : 'none'} strokeWidth=".8" />
      ))}
      {area &&
        squares.map((q, k) => (
          <text key={k} x={q.x} y={q.y + 3} textAnchor="middle" fontFamily="Fredoka, sans-serif" fontWeight="700" fontSize="8" fill="#7a5200">
            {k + 1}
          </text>
        ))}
      {sides.map(([a, b], k) => (
        <g key={k}>
          {[-4, -8].map((dy) => (
            <line key={dy} x1={a.x} y1={a.y + dy} x2={b.x} y2={b.y + dy} stroke="#a0632c" strokeWidth="2.2" strokeLinecap="round" />
          ))}
          <rect x={a.x - 1.6} y={a.y - 11} width="3.2" height="11" rx="1" fill="#7a4520" />
        </g>
      ))}
      {count &&
        sides.map(([a, b], k) => {
          const x = (a.x + b.x) / 2;
          const y = (a.y + b.y) / 2 - 16;
          return (
            <g key={k} className="isl-fence-n" style={{ animationDelay: `${k * 0.25}s` }}>
              <circle cx={x} cy={y} r="6" fill="#ffd23f" stroke="#fff" strokeWidth="1.2" />
              <text x={x} y={y + 2.6} textAnchor="middle" fontFamily="Fredoka, sans-serif" fontWeight="700" fontSize="7.5" fill="#5b3416">
                {k + 1}
              </text>
            </g>
          );
        })}
    </g>
  );
}

// The island on the home page, where Pip lives: Pip stands on it (tap
// Pip to dress them), and tapping the island opens it to build.
export function HomeIsland({ playerId, wear, onOpen, onPip }) {
  const me = readAll()[playerId] || {};
  const tiles = me.tiles || {};
  return (
    <div
      className="home-island"
      role="button"
      tabIndex={0}
      aria-label="Pip's Island: tap to build"
      onClick={(e) => {
        if (e.target.closest('.isl-pip3')) onPip?.();
        else onOpen?.();
      }}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpen?.()}
    >
      <IslandMap tiles={tiles} wear={wear} pipAt={me.pipAt ?? PIP_AT} bare pipSize={100} />
    </div>
  );
}

export default function Island({ playerId, grade = '2', lang = 'en', onBack, plus = true, onNeedPlus }) {
  useStars();
  const sheetsFirst = lockFor(playerId) === 'sheets';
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
      speak('Not quite. Try again!');
      return;
    }
    playCorrectChime();
    const all = readAll();
    all[playerId] = { ...b.me, quiz: (b.me.quiz || 0) + 1 };
    writeAll(all);
    setGot((g) => g + 1);
    const next = newQ();
    setQ(next);
    speak(`${n}. Right! What is ${next.text}?`);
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
      if (pick === 'door' && stack.length) {
        playIncorrectBuzz();
        speak('A door goes at the bottom, on the ground. Then build on top of it!');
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
        speak(sheetsFirst ? 'You need more blocks! Do a math sheet to earn more.' : 'You need more blocks! Answer a math question to earn more.');
        return;
      }
      stack.push(pick);
      playStickerPick();
    }
    if (stack.length) me.tiles[i] = stack.join(',');
    else delete me.tiles[i];
    // When the island was last changed: when two phones' copies are put
    // together, the newer island wins (so erased things stay erased).
    me.tilesAt = Date.now();
    all[playerId] = me;
    writeAll(all);
    redraw((n) => n + 1);
  }

  // Pip's job today, at the child's level: build it, then a question or two.
  const job = jobToday(playerId, grade);
  const jobDone = b.me.job?.day === job.day && b.me.job?.done;
  const prog = jobProgress(job, tiles);
  const [jobOpen, setJobOpen] = useState(true);
  const [jq, setJq] = useState(null); // { list, at, wrong, help }
  const [cheer, setCheer] = useState(false);
  const fence = fenceSpot(job);
  const asking = !jobDone && prog.ready && jobOpen;
  const questions = jq || (asking ? { list: jobQuestions(job), at: 0, wrong: [], help: false } : null);
  if (asking && !jq) setJq(questions);
  function jobAnswer(n) {
    const now = questions.list[questions.at];
    if (n !== now.answer) {
      playIncorrectBuzz();
      const wrong = [...questions.wrong, n];
      setJq({ ...questions, wrong, help: questions.help || wrong.length >= 2 });
      speak(wrong.length >= 2 && fence && questions.at === 0 ? "Not quite. Let's count them together." : 'Not quite. Try again!');
      return;
    }
    playCorrectChime();
    if (questions.at + 1 < questions.list.length) {
      setJq({ ...questions, at: questions.at + 1, wrong: [], help: false });
      speak(`${n}. Right! ${questions.list[questions.at + 1].ask}`);
      return;
    }
    const all = readAll();
    all[playerId] = { ...b.me, job: { day: job.day, done: true }, jobBonus: (b.me.jobBonus || 0) + job.reward };
    writeAll(all);
    setJq(null);
    setCheer(true);
    speak(`${n}. Right! Job done! You earned ${job.reward} blocks. Pip will have a new job tomorrow.`);
    setTimeout(() => setCheer(false), 6000);
  }
  const cur = !jobDone && jobOpen && questions ? questions.list[questions.at] : null;
  // Read out loud, for kids who can't read yet: the job when the island
  // opens, and its first question as soon as the building is done (the next
  // ones are said after each right answer). The speaker buttons say it again.
  const sayJob = () => speak(cur ? `${cur.ask} ${cur.show}` : `Pip's job: ${prog.title}.${prog.hint ? ` ${prog.hint}` : ''}`);
  const firstAsk = cur && questions.at === 0 ? cur.ask : null;
  useEffect(() => {
    if (!jobDone && jobOpen) sayJob();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstAsk]);
  const showFence = fence && !jobDone ? { ...fence, count: Boolean(cur && questions.help && questions.at === 0), area: Boolean(cur && questions.at === 1) } : null;

  // Friends and how to earn blocks: a sheet that slides up over the island.
  const [more, setMore] = useState(false);
  // Tap Pip to dress them: the closet slides up over the island.
  const [dressing, setDressing] = useState(false);
  const wear = closetFor(playerId).wear;

  const blocks = String(Math.max(0, b.left));
  return (
    <div className={`isl isl-full${dressing ? ' isl-dressing' : ''}`}>
      {/* The whole screen is the island; what to place floats on top. */}
      <div className="isl-top">
        {onBack && (
          <button type="button" className="isl-glass isl-back" aria-label="Back" onClick={onBack}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
        <button type="button" className="isl-glass isl-count" onClick={() => setMore(true)}>
          <i className="isl-block isl-wood" aria-hidden="true" /> {blocks}
          <span className="isl-count-word">{b.left === 1 ? 'block' : 'blocks'}</span>
        </button>
        <span className="isl-top-gap" />
        {!jobDone && !jobOpen && (
          <button type="button" className="isl-glass isl-job-btn" onClick={() => setJobOpen(true)} aria-label="Pip's job">
            <span aria-hidden="true">📋</span>
            {prog.ready && <i className="isl-job-dot" />}
          </button>
        )}
        <button type="button" className="isl-glass isl-more-btn" onClick={() => setMore(true)}>
          <span aria-hidden="true">👋</span>
          <span className="isl-more-word">Friends</span>
        </button>
      </div>
      {cheer && (
        <div className="isl-job isl-glass-card isl-job-cheer" role="status">
          <span className="isl-job-pip">
            <Pip size={40} mood="cheer" />
          </span>
          <span className="isl-job-text">
            <b>Job done! 🎉</b>
            <small>+{job.reward} blocks · a new job tomorrow</small>
          </span>
        </div>
      )}
      {!cheer && !jobDone && jobOpen && (
        <div className="isl-job isl-glass-card">
          <div className="isl-job-head">
            <span className="isl-job-pip">
              <Pip size={40} mood={cur ? 'cheer' : 'wave'} />
            </span>
            <span className="isl-job-text">
              <small>{cur ? (job.kind === 'fence' ? `Fence job · +${job.reward} blocks` : 'All built! 🎉') : `Pip's job today · +${job.reward} blocks`}</small>
              <b>{cur ? cur.ask : prog.title}</b>
            </span>
            <button type="button" className="isl-say" aria-label="Say it again" onClick={sayJob}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
            <button type="button" className="isl-job-x" aria-label="Hide the job" onClick={() => setJobOpen(false)}>
              ×
            </button>
          </div>
          {cur ? (
            <>
              <div className="isl-job-show">
                {cur.show}
                {questions.help && fence && questions.at === 0 && <em>Count the yellow numbers on the fence</em>}
                {fence && questions.at === 1 && <em>Count the yellow squares</em>}
              </div>
              <div className="isl-job-picks">
                {cur.picks.map((n) => (
                  <button key={n} type="button" disabled={questions.wrong.includes(n)} onClick={() => jobAnswer(n)}>
                    {n}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="isl-job-steps">
                {prog.steps.map((st, k) => (
                  <span key={k} className={st.done ? 'on' : ''}>
                    {st.done ? '✓ ' : ''}
                    {st.label}
                  </span>
                ))}
              </div>
              {prog.hint && <div className="isl-job-hint">{prog.hint}</div>}
            </>
          )}
        </div>
      )}
      {/* Sheets first: the sheets already earn the play time, so no
          extra questions here. */}
      {!sheetsFirst && (jobDone || !jobOpen) && !cheer && (
        <div className="isl-quiz isl-glass-card">
          <button type="button" className="isl-say" aria-label="Say it" onClick={() => speak(`What is ${q.text}?`)}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
          <span className="isl-quiz-q">
            {q.text} = ?<small>+{PER_ANSWER} blocks</small>
          </span>
          <span className="isl-quiz-picks">
            {q.picks.map((n) => (
              <button key={n} type="button" disabled={q.wrong.includes(n)} onClick={() => answer(n)}>
                {n}
              </button>
            ))}
          </span>
        </div>
      )}
      <div className="isl-stage">
        <IslandMap
          tiles={tiles}
          wear={wear}
          fence={showFence}
          onTile={place}
          pipAt={b.me.pipAt ?? PIP_AT}
          onPipMove={(k) => {
            const all = readAll();
            all[playerId] = { ...b.me, pipAt: k, tilesAt: Date.now() };
            writeAll(all);
            redraw((n) => n + 1);
          }}
          onPip={() => {
            playStickerPick();
            setDressing(true);
          }}
        />
      </div>
      <div className="isl-palette isl-glass-card" role="radiogroup" aria-label="What to place">
        {ITEMS.map((x) => (
          <button key={x.id} type="button" role="radio" aria-checked={pick === x.id} aria-label={`${x.name}, ${x.cost} ${x.cost === 1 ? 'block' : 'blocks'}`} className={`isl-pick${pick === x.id ? ' isl-pick-on' : ''}`} onClick={() => { setPick(x.id); playStickerPick(); }}>
            <span className="isl-pick-art">
              <ItemArt id={x.id} />
            </span>
            <small>{x.name}</small>
            <i className="isl-cost">{x.cost}</i>
          </button>
        ))}
        <button type="button" role="radio" aria-checked={pick === 'erase'} aria-label="Take off the top piece" className={`isl-pick${pick === 'erase' ? ' isl-pick-on' : ''}`} onClick={() => { setPick('erase'); playStickerPick(); }}>
          <span className="isl-pick-art">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 16l8-8 6 6-5 5H8z" fill="#fda4af" stroke="#be123c" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M3 21h18" stroke="#be123c" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </span>
          <small>Take off</small>
        </button>
      </div>
      {dressing && (
        <div className="isl-dress-layer">
          <PipCloset key={playerId} playerId={playerId} lang={lang} island plus={plus} onNeedPlus={onNeedPlus} onDone={() => { playStickerPick(); setDressing(false); }} />
        </div>
      )}
      {more && (
        <div className="isl-sheet-back" onClick={() => setMore(false)}>
          <div className="isl-sheet" role="dialog" aria-label="Friends and blocks" onClick={(e) => e.stopPropagation()}>
            <span className="isl-sheet-grip" aria-hidden="true" />
            <PipPals playerId={playerId} plus={plus} onNeedPlus={onNeedPlus} />
            <div className="isl-earn">
              <b>Earn more blocks</b>
              <span className="isl-earn-chips">
                {!sheetsFirst && (
                  <span>
                    ✅ Right answer <b>+{PER_ANSWER}</b>
                  </span>
                )}
                <span>
                  ⭐ Game star <b>+{PER_STAR}</b>
                </span>
                <span>
                  📄 Daily sheet <b>+{PER_SHEET}</b>
                </span>
              </span>
              <small>Tap a spot again to stack on top. Pinch the island to zoom in, and drag to move around.</small>
            </div>
            <button type="button" className="isl-sheet-done" onClick={() => setMore(false)}>
              Back to building
            </button>
          </div>
        </div>
      )}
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
