// Pip's jobs on Pip's Island: one a day, at the child's own level (the same
// Daily Math step that sets their sheets, through gradeOfStep). A job is
// something to build (a tower, towers, trees, houses with floors) and then
// a question about it, or a fence job: count the fence pieces round a
// garden (perimeter) and, from 3rd grade, the squares inside (area).
// Jobs are a bonus: they never stop anyone building.
import { dailyFor, gradeOfStep } from './dailyMath.js';
import { nearMisses } from './ops.js';

const BLOCKS = new Set(['wood', 'stone', 'glass', 'door', 'window']);
// A well-mixed number from the seed, different for each k.
const mix = (s, k = 0) => {
  let h = (s ^ Math.imul(k + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
};
const pick = (list, seed) => list[mix(seed, 99) % list.length];
// The same job all day for a player, a new one tomorrow.
function seedOf(playerId, day) {
  let h = 7;
  for (const ch of `${playerId}|${day}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}
export const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

// What each grade's jobs look like. n, a, b, k, f are filled in from the seed.
function jobsFor(g, s) {
  const r = (lo, hi, k = 0) => lo + (mix(s, k) % (hi - lo + 1));
  if (g === 'p')
    return [
      { kind: 'tower', n: r(3, 5) },
      { kind: 'plant', item: 'flowers', n: r(3, 5, 1) },
    ];
  if (g === 'k')
    return [
      { kind: 'tower', n: r(5, 6) },
      { kind: 'plant', item: 'tree', n: r(4, 6, 1) },
      { kind: 'towers', a: r(2, 4, 2), b: r(2, 5, 3) },
    ];
  if (g === '1')
    return [
      { kind: 'towers', a: r(4, 6, 1), b: r(3, 6, 2) },
      { kind: 'plant', item: 'flowers', n: 10, take: r(2, 7, 5) },
      { kind: 'towers', a: r(5, 6, 3), b: r(4, 6, 4) },
    ];
  if (g === '2')
    return [
      { kind: 'houses', k: r(2, 3, 1), f: r(2, 3, 2), add: true },
      { kind: 'fence', rows: 2, cols: r(2, 3, 3) },
      { kind: 'houses', k: 3, f: 2, add: true },
    ];
  if (g === '3')
    return [
      { kind: 'houses', k: r(3, 4, 1), f: r(2, 4, 2) },
      { kind: 'fence', rows: r(2, 3, 3), cols: 3, area: true },
      { kind: 'houses', k: r(3, 5, 4), f: r(2, 3, 5) },
    ];
  return [
    { kind: 'houses', k: r(4, 6, 1), f: r(3, 5, 2) },
    { kind: 'fence', rows: 3, cols: 4, area: true },
    { kind: 'fence', rows: r(2, 3, 3), cols: r(3, 4, 4), area: true },
  ];
}

export function jobToday(playerId, grade, day = todayKey()) {
  const g = gradeOfStep(dailyFor(playerId, grade).step);
  const s = seedOf(playerId, day);
  const job = pick(jobsFor(g, s), s);
  return { ...job, g, day, reward: job.kind === 'fence' ? 10 : g === 'p' || g === 'k' ? 8 : 12 };
}

const heights = (tiles) =>
  Object.values(tiles)
    .map((v) => String(v || '').split(','))
    .map((st) => st.filter((x) => BLOCKS.has(x)).length)
    .sort((a, b) => b - a);
const count = (tiles, item) => Object.values(tiles).filter((v) => String(v || '').split(',')[0] === item).length;
const houses = (tiles, f) => Object.values(tiles).filter((v) => {
  const st = String(v || '').split(',');
  return st[st.length - 1] === 'roof' && st.filter((x) => BLOCKS.has(x)).length >= f;
}).length;

// What to build, and how far along the island is: { title, steps: [{label, done}], hint, ready }.
export function jobProgress(job, tiles) {
  if (job.kind === 'tower') {
    const h = heights(tiles)[0] || 0;
    return { title: `Build a tower ${job.n} blocks tall`, steps: [{ label: `${Math.min(h, job.n)} of ${job.n} tall`, done: h >= job.n }], hint: h < job.n ? 'Tap the same spot again to stack a block on top.' : '', ready: h >= job.n };
  }
  if (job.kind === 'towers') {
    const [h1 = 0, h2 = 0] = heights(tiles);
    const big = Math.max(job.a, job.b);
    const small = Math.min(job.a, job.b);
    const ok1 = h1 >= big;
    const ok2 = ok1 && h2 >= small;
    return { title: `Build two towers: ${job.a} tall and ${job.b} tall`, steps: [{ label: `${big} tall`, done: ok1 }, { label: `${small} tall`, done: ok2 }], hint: '', ready: ok1 && ok2 };
  }
  if (job.kind === 'plant') {
    const c = count(tiles, job.item);
    const name = job.item === 'tree' ? 'trees' : 'flowers';
    return { title: `Plant ${job.n} ${name}`, steps: [{ label: `${Math.min(c, job.n)} of ${job.n}`, done: c >= job.n }], hint: c < job.n ? `${job.n - c} more to go` : '', ready: c >= job.n };
  }
  if (job.kind === 'houses') {
    const c = houses(tiles, job.f);
    return {
      title: `Build ${job.k} houses, each ${job.f} floors tall, with a roof`,
      steps: Array.from({ length: job.k }, (_, i) => ({ label: `House ${i + 1}`, done: c > i })),
      hint: c < job.k ? `Stack ${job.f} blocks, then put a roof on top.` : '',
      ready: c >= job.k,
    };
  }
  return { title: 'Pip built a fence round a garden', steps: [], hint: '', ready: true };
}

// The questions once it's built: [{ ask, show, answer, picks }].
export function jobQuestions(job) {
  const q = (ask, show, answer) => ({ ask, show, answer, picks: [answer, ...nearMisses(answer, 3)].filter((n) => n >= 0).sort(() => Math.random() - 0.5) });
  if (job.kind === 'tower') return [q('How many blocks tall is your tower?', `Count the blocks`, job.n)];
  if (job.kind === 'towers') return [q('How many blocks in both towers together?', `${job.a} + ${job.b} = ?`, job.a + job.b)];
  if (job.kind === 'plant') {
    if (job.take) return [q(`Pip picks ${job.take} of your 10 flowers for a friend. How many are left?`, `10 − ${job.take} = ?`, 10 - job.take)];
    return [q(`How many ${job.item === 'tree' ? 'trees' : 'flowers'} did you plant?`, 'Count them', job.n)];
  }
  if (job.kind === 'houses') {
    const sum = Array.from({ length: job.k }, () => job.f).join(' + ');
    return [q(`How many blocks are in the houses (not the roofs)?`, job.add ? `${sum} = ?` : `${job.k} × ${job.f} = ?`, job.k * job.f)];
  }
  const per = 2 * (job.rows + job.cols);
  const out = [q('How many fence pieces go all the way round the garden?', `${job.cols} long, ${job.rows} wide`, per)];
  if (job.area) out.push(q('How many flowers fit inside, one in each square?', `${job.cols} × ${job.rows} = ?`, job.rows * job.cols));
  return out;
}

// Where Pip puts a fence job's garden: on the beach side in front of Pip.
export function fenceSpot(job) {
  if (job.kind !== 'fence') return null;
  return { r0: 8 - job.rows, c0: 8 - job.cols, rows: job.rows, cols: job.cols };
}
