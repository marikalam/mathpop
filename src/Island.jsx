import { useRef, useState } from 'react';
import Pip from './Pip.jsx';
import { PipPals } from './Friends.jsx';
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
  const earned = START + totalStars(playerId) * PER_STAR + me.sheets.n * PER_SHEET + quiz * PER_ANSWER + (me.jobBonus || 0);
  return { earned, left: earned - spentOn(me.tiles), sheets: me.sheets.n, stars: totalStars(playerId), quiz, me };
}

// Each piece in the palette: the same drawing as on the island.
function ItemArt({ id }) {
  return (
    <svg viewBox={id === 'tree' ? '-18 -38 36 44' : id === 'roof' ? '-17 -19 34 22' : GROUND_ONLY.has(id) ? '-18 -14 36 24' : '-15 -16 30 20'} aria-hidden="true">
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
const GROUND_ONLY = new Set(['tree', 'flowers', 'pond', 'path']);
export const stackOf = (v) => (typeof v === 'string' && v ? v.split(',').filter((x) => COST[x]) : []);
const VW = 340;
const CX = VW / 2;
const CY = 140;
const DX = 17; // half a spot, across
const DY = 8.5; // half a spot, down
const LAYER = 12; // how tall one layer is
const spotAt = (r, c) => {
  const u = c - (SIZE - 1) / 2;
  const v = r - (SIZE - 1) / 2;
  return { x: CX + (u - v) * DX, y: CY + (u + v) * DY };
};
const PUFF = {
  wood: ['#e0a466', '#a8703c'],
  stone: ['#c3cbd8', '#8c96a6'],
  glass: ['#d6f6fc', '#7fd0de'],
  roof: ['#f26b5e', '#b83c32'],
};
// One layer of a building: a soft-cornered block that looks like what it
// is (wood planks, stone bricks, a glass window), and a pointed red roof.
// No dark spots or holes: crowded islands full of those looked like bumps.
function Puff({ x, y, k, j }) {
  const [hi, lo] = PUFF[k];
  const yy = y - j * LAYER;
  const L = x - 12;
  const T = yy - LAYER;
  if (k === 'roof')
    return (
      <g>
        <path d={`M${x - 15} ${yy}L${x - 2} ${yy - 15}Q${x} ${yy - 17} ${x + 2} ${yy - 15}L${x + 15} ${yy}Z`} fill={hi} stroke={lo} strokeWidth="1.2" strokeLinejoin="round" />
        <path d={`M${x - 9} ${yy - 5}H${x + 9}`} stroke={lo} strokeWidth="1.2" opacity=".5" />
        <path d={`M${x - 6} ${yy - 9}L${x - 1} ${yy - 14}`} stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".55" />
      </g>
    );
  return (
    <g>
      <rect x={L} y={T} width="24" height={LAYER + 1} rx="3" fill={hi} stroke={lo} strokeWidth="1.2" opacity={k === 'glass' ? 0.9 : 1} />
      <rect x={L + 1} y={T + 1} width="22" height="3" rx="1.5" fill="#fff" opacity=".35" />
      {k === 'wood' && <path d={`M${L + 2} ${T + 6.5}H${L + 22}M${L + 2} ${T + 10}H${L + 22}`} stroke={lo} strokeWidth="0.8" opacity=".55" />}
      {k === 'stone' && <path d={`M${L + 1} ${T + 7}H${L + 23}M${x - 3} ${T + 1}V${T + 7}M${x + 5} ${T + 7}V${T + 13}M${x - 8} ${T + 7}V${T + 13}`} stroke={lo} strokeWidth="0.8" opacity=".6" />}
      {k === 'glass' && (
        <>
          <path d={`M${x} ${T + 1}V${T + LAYER}M${L + 1} ${T + 7}H${L + 23}`} stroke="#fff" strokeWidth="1.2" opacity=".9" />
          <path d={`M${L + 4} ${T + 10}l5 -6`} stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
    </g>
  );
}
function Thing({ x, y, it, j }) {
  if (it === 'tree')
    return (
      <g>
        <rect x={x - 2.5} y={y - 20} width="5" height="20" rx="2.5" fill="#8a5a32" />
        <circle cx={x} cy={y - 26} r="11" fill="#3fae5c" />
        <circle cx={x - 7} cy={y - 18} r="7" fill="#46b864" />
        <circle cx={x + 7} cy={y - 19} r="7" fill="#37a352" />
        <ellipse cx={x - 4} cy={y - 31} rx="4" ry="2.5" fill="#fff" opacity=".45" />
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
        <ellipse cx={x} cy={y} rx="15" ry="7" fill="#3aa3dd" />
        <ellipse cx={x} cy={y - 1} rx="13" ry="5.5" fill="#6fd0ff" className="isl-wave" />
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
  return <Puff x={x} y={y} k={it} j={j} />;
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

export function IslandMap({ tiles = {}, wear, onTile, onPip, bare = false, pipSize = 54, fence = null }) {
  const zoom = useZoom(Boolean(onTile) && !bare);
  const order = [];
  for (let sum = 0; sum <= (SIZE - 1) * 2; sum++)
    for (let r = 0; r < SIZE; r++) {
      const c = sum - r;
      if (c >= 0 && c < SIZE && MAP[r * SIZE + c] !== '~') order.push([r, c]);
    }
  const pip = spotAt(Math.floor(PIP_AT / SIZE), PIP_AT % SIZE);
  // How tall Pip's drawing is (a hat adds room on top, as in Pip.jsx).
  const hat = wear?.hat;
  const pipTall = (pipSize * (132 - (hat ? (hat === 'wizard' || hat === 'unicorn' ? -32 : -24) : 0))) / 120;
  const top = Math.min(CY - 118, pip.y - pipTall - 4);
  const bottom = CY + 100;
  return (
    <div ref={zoom.box} className={`isl-map isl-round${onTile ? '' : ' isl-map-view'}${bare ? ' isl-bare' : ''}${zoom.zoomed ? ' isl-zoomed' : ''}`} {...zoom.handlers}>
      {zoom.zoomed && (
        <button type="button" className="isl-zoom-reset" onClick={(e) => { e.stopPropagation(); zoom.reset(); }}>
          Zoom out
        </button>
      )}
      <div className="isl-pan" ref={zoom.pan}>
      <svg ref={zoom.svg} style={onTile && !bare ? { transformOrigin: '0 0' } : undefined} viewBox={`0 ${top} ${VW} ${bottom - top}`} role="group" aria-label="Pip's island">
        {/* Ripples in the sea, a wavy beach and a soft green hill. */}
        {[0, 1, 2].map((k) => (
          <path key={k} d={shore(CX, CY + 12, 152 + k * 10, 74 + k * 5, 0.025, 2 + k)} fill="none" stroke="#fff" strokeWidth={2.4 - k * 0.6} opacity={0.5 - k * 0.13} className="isl-ripple" style={{ animationDelay: `${k * -1.1}s` }} />
        ))}
        <ellipse cx={CX} cy={CY + 30} rx="140" ry="40" fill="#2b8fd6" opacity=".18" />
        <path d={shore(CX, CY + 12, 150, 73, 0.045, 1)} fill="#d9b25e" />
        <path d={shore(CX, CY + 5, 150, 73, 0.045, 1)} fill="#f5dc95" />
        <path d={shore(CX, CY + 6, 136, 66, 0.04, 1)} fill="none" stroke="#fff3c4" strokeWidth="2" opacity=".7" />
        <path d={shore(CX, CY + 3, 118, 56, 0.06, 7)} fill="#5fae3f" />
        <path d={shore(CX, CY - 2, 118, 56, 0.06, 7)} fill="#7ccd52" />
        <path d={shore(CX - 30, CY - 16, 54, 20, 0.08, 4)} fill="#8fdc62" />
        <path d={shore(CX + 46, CY + 10, 34, 12, 0.08, 9)} fill="#8fdc62" opacity=".7" />
        {order.map(([r, c]) => {
          const i = r * SIZE + c;
          const { x, y } = spotAt(r, c);
          const stack = stackOf(tiles[i]);
          const land = MAP[i] === 'g' ? 'Grass' : 'Sand';
          const name = stack.length ? stack.map((it) => ITEMS.find((t) => t.id === it)?.name).join(', ') : land;
          const things = stack.map((it, j) => <Thing key={j} x={x} y={y} it={it} j={j} />);
          if (i === PIP_AT)
            return (
          <g key={i} className="isl-col isl-pip3" onClick={onPip} role={onPip ? 'button' : undefined} aria-label="Pip">
            <ellipse cx={pip.x} cy={pip.y + 2} rx={pipSize * 0.3} ry={pipSize * 0.07} fill="rgba(0,0,0,0.16)" />
            {/* Pip's own drawing, placed straight in the picture (iPhones
                draw a foreignObject too big and in the wrong place). */}
            <g transform={`translate(${pip.x - pipSize / 2} ${pip.y - pipTall + (pipSize * 16) / 120})`}>
              <Pip size={pipSize} mood="wave" wear={{ ...(wear || {}), place: undefined }} />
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
  const tiles = readAll()[playerId]?.tiles || {};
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
      <IslandMap tiles={tiles} wear={wear} bare pipSize={100} />
    </div>
  );
}

export default function Island({ playerId, grade = '2', onDress, onBack }) {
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
        speak(sheetsFirst ? 'You need more blocks! Do a math sheet to earn more.' : 'You need more blocks! Answer a math question to earn more.');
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
  const showFence = fence && !jobDone ? { ...fence, count: Boolean(cur && questions.help && questions.at === 0), area: Boolean(cur && questions.at === 1) } : null;

  // Friends and how to earn blocks: a sheet that slides up over the island.
  const [more, setMore] = useState(false);

  const blocks = String(Math.max(0, b.left));
  return (
    <div className="isl isl-full">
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
        {onDress && (
          <button type="button" className="isl-glass isl-dress" onClick={onDress}>
            <span aria-hidden="true">🎩</span> Dress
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
        <IslandMap tiles={tiles} fence={showFence} onTile={place} onPip={onDress || (() => speak(Object.keys(tiles).length ? 'I love my island!' : "Let's build something!"))} />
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
      {more && (
        <div className="isl-sheet-back" onClick={() => setMore(false)}>
          <div className="isl-sheet" role="dialog" aria-label="Friends and blocks" onClick={(e) => e.stopPropagation()}>
            <span className="isl-sheet-grip" aria-hidden="true" />
            <PipPals playerId={playerId} />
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
