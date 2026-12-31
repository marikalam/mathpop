import { rand, pick } from './gameKit.jsx';
import { gradeInfo } from './grades.js';

// Daily Math: a mastery ladder of small steps (counting → adding →
// taking away → two and three digits → times tables → dividing → bigger
// multiplying and dividing), in levels. Each day a player does 1 sheet of
// 20 (more if they like) at their step. Two great sheets in a row (18 of 20 right the first
// time, inside the goal time) move them up a step; two rough sheets in a
// row move them back one. Kept
// on this device for each player.

const N = (lo, hi) => rand(lo, hi);
const dots = (n) => '●'.repeat(n);
const add = (a, b) => ({ text: `${a} + ${b}`, answer: a + b });
const sub = (a, b) => ({ text: `${a} − ${b}`, answer: a - b });
const mul = (a, b) => ({ text: `${a} × ${b}`, answer: a * b });
const div = (a, b) => ({ text: `${a * b} ÷ ${b}`, answer: a });
function noCarry(lo, hi, lo2, hi2) {
  for (let t = 0; t < 50; t++) {
    const a = N(lo, hi);
    const b = N(lo2, hi2);
    if ((a % 10) + (b % 10) < 10 && (Math.floor(a / 10) % 10) + (Math.floor(b / 10) % 10) < 10) return add(a, b);
  }
  return add(21, 13);
}
function carry(lo, hi, lo2, hi2) {
  for (let t = 0; t < 50; t++) {
    const a = N(lo, hi);
    const b = N(lo2, hi2);
    if ((a % 10) + (b % 10) >= 10) return add(a, b);
  }
  return add(27, 15);
}
function borrow(lo, hi, lo2, hi2, need) {
  for (let t = 0; t < 50; t++) {
    const a = N(lo, hi);
    const b = N(lo2, Math.min(hi2, a - 1));
    if (a > b && (a % 10 < b % 10) === need) return sub(a, b);
  }
  return need ? sub(52, 27) : sub(58, 23);
}

// Tracing (the first level, for 2 to 4 year olds): a few big things to
// trace with a finger on each sheet, no clock.
export const TRACE_COUNT = 5;
const tr = (id) => ({ text: `Trace ${id}`, trace: String(id), answer: null });
const TRACE_STEPS = [
  ['Trace lines', () => tr(pick(['line-h', 'line-v', 'line-d', 'zigzag'])), 60, TRACE_COUNT],
  ['Trace a circle and waves', () => tr(pick(['circle', 'wave', 'circle', 'zigzag'])), 60, TRACE_COUNT],
  ['Trace shapes', () => tr(pick(['circle', 'square', 'triangle'])), 60, TRACE_COUNT],
  ['Trace 1, 2 and 3', () => tr(pick([1, 2, 3])), 60, TRACE_COUNT],
  ['Trace 4, 5 and 6', () => tr(pick([4, 5, 6])), 60, TRACE_COUNT],
  ['Trace 7, 8, 9 and 0', () => tr(pick([7, 8, 9, 0])), 60, TRACE_COUNT],
];
export const TRACE = TRACE_STEPS.length;
export const isTraceStep = (step) => step < TRACE;
// [name, make(), seconds per question for the goal time, questions a sheet]
export const STEPS = [
  ...TRACE_STEPS,
  ['Count the dots to 5', () => { const n = N(1, 5); return { text: dots(n), answer: n }; }, 6, 5],
  ['Count the dots to 10', () => { const n = N(4, 10); return { text: dots(n), answer: n }; }, 7, 5],
  ['What comes next? To 10', () => { const n = N(1, 9); return { text: `${n}, ?`, answer: n + 1 }; }, 6, 10],
  ['What comes next? To 30', () => { const n = N(9, 29); return { text: `${n}, ?`, answer: n + 1 }; }, 6, 10],
  ['What comes before? To 20', () => { const n = N(2, 20); return { text: `?, ${n}`, answer: n - 1 }; }, 6, 10],
  ['Adding 1', () => add(N(1, 9), 1), 5, 10],
  ['Adding 2', () => add(N(1, 8), 2), 5, 10],
  ['Adding 3', () => add(N(1, 7), 3), 5, 10],
  ['Adding 1, 2 and 3', () => add(N(1, 9), N(1, 3)), 5, 10],
  ['Adding 4 and 5', () => add(N(1, 5), N(4, 5)), 5, 10],
  ['Making 10', () => { const a = N(1, 9); return { text: `${a} + ? = 10`, answer: 10 - a }; }, 5, 10],
  ['Adding 6 and 7', () => add(N(1, 4), N(6, 7)), 5, 10],
  ['Adding 8 and 9', () => add(N(1, 9), N(8, 9)), 5, 10],
  ['Adding within 20', () => add(N(2, 9), N(2, 9)), 4, 10],
  ['Adding within 20, faster', () => add(N(3, 9), N(3, 9)), 3, 10],
  ['Taking away 1 and 2', () => sub(N(3, 10), N(1, 2)), 5, 10],
  ['Taking away 3, 4 and 5', () => sub(N(6, 10), N(3, 5)), 5, 10],
  ['Taking away from 10', () => sub(10, N(1, 9)), 4, 10],
  ['Taking away within 20', () => { const a = N(11, 18); return sub(a, N(a - 9, 9)); }, 5, 10],
  ['Adding and taking away within 20', () => (Math.random() < 0.5 ? add(N(3, 9), N(3, 9)) : (() => { const a = N(11, 18); return sub(a, N(a - 9, 9)); })()), 4, 10],
  ['Tens and ones', () => { const t = N(1, 9) * 10; return add(t, N(1, 9)); }, 4, 10],
  ['Two digits + one digit', () => noCarry(11, 85, 1, 9), 5, 10],
  ['Two digits + one digit, carrying', () => carry(15, 89, 2, 9), 6, 10],
  ['Two digits + two digits', () => noCarry(11, 76, 11, 23), 6, 10],
  ['Two digits + two digits, carrying', () => carry(15, 79, 15, 29), 8, 10],
  ['Two digits − one digit', () => borrow(12, 99, 1, 9, Math.random() < 0.5), 6, 10],
  ['Two digits − two digits', () => borrow(35, 99, 11, 30, false), 6, 10],
  ['Two digits − two digits, borrowing', () => borrow(31, 98, 12, 29, true), 9, 10],
  ['Three-digit adding', () => carry(120, 699, 110, 299), 10, 10],
  ['Three-digit taking away', () => borrow(300, 999, 110, 299, Math.random() < 0.6), 12, 10],
  ['Times 2 and 10', () => mul(pick([2, 10]), N(1, 10)), 4, 10],
  ['Times 5', () => mul(5, N(1, 10)), 4, 10],
  ['Times 3', () => mul(3, N(1, 10)), 4, 10],
  ['Times 4', () => mul(4, N(1, 10)), 4, 10],
  ['Times 2, 3, 4, 5 and 10', () => mul(pick([2, 3, 4, 5, 10]), N(2, 10)), 4, 10],
  ['Times 6', () => mul(6, N(1, 10)), 4, 10],
  ['Times 7', () => mul(7, N(1, 10)), 4, 10],
  ['Times 8', () => mul(8, N(1, 10)), 4, 10],
  ['Times 9', () => mul(9, N(1, 10)), 4, 10],
  ['All the times tables', () => mul(N(2, 9), N(2, 9)), 3, 10],
  ['Dividing by 2, 5 and 10', () => div(N(1, 10), pick([2, 5, 10])), 4, 10],
  ['Dividing by 3 and 4', () => div(N(1, 10), pick([3, 4])), 5, 10],
  ['Dividing by 6, 7, 8 and 9', () => div(N(2, 10), N(6, 9)), 5, 10],
  ['Times and dividing', () => (Math.random() < 0.5 ? mul(N(2, 9), N(2, 9)) : div(N(2, 9), N(2, 9))), 4, 10],
  ['Two digits × one digit', () => mul(N(12, 49), N(2, 9)), 12, 10],
  ['Three digits × one digit', () => mul(N(102, 499), N(2, 9)), 18, 10],
  ['Missing factors', () => { const a = N(2, 9); const b = N(2, 9); return { text: `? × ${b} = ${a * b}`, answer: a }; }, 5, 10],
  ['Two digits ÷ one digit', () => div(N(11, 24), N(3, 6)), 12, 10],
  ['Two digits × two digits', () => mul(N(12, 49), N(11, 19)), 25, 10],
  ['Three digits ÷ one digit', () => div(N(21, 99), N(3, 9)), 20, 10],
];
// The steps in levels (first step of each), like chapters of a workbook.
// Times tables start only after adding and taking away with bigger numbers
// are mastered.
export const LEVELS = [
  [0, 'Tracing'],
  [TRACE, 'Counting'],
  [TRACE + 5, 'Adding'],
  [TRACE + 15, 'Taking away'],
  [TRACE + 20, 'Bigger numbers'],
  [TRACE + 30, 'Times tables'],
  [TRACE + 40, 'Dividing'],
  [TRACE + 44, 'Big multiplying and dividing'],
];
// The games follow the sheets: which grade's games fit the player's Daily
// Math step (tracing and counting: toddler; adding to 10: K; within 20:
// 1st; bigger numbers: 2nd; times tables and dividing: 3rd; then 4th).
export function gradeOfStep(step) {
  if (step < TRACE + 5) return 'p';
  if (step < TRACE + 10) return 'k';
  if (step < TRACE + 20) return '1';
  if (step < TRACE + 30) return '2';
  if (step < TRACE + 44) return '3';
  return '4';
}
// What a sheet step is like in school ("like 1st grade"), now that the
// level follows the sheets instead of a grade picked in Settings.
export function gradeLike(step) {
  const g = gradeOfStep(step);
  return g === 'p' ? 'like preschool' : g === 'k' ? 'like kindergarten' : `like ${gradeInfo(g).label}`;
}
export const levelOf = (step) => {
  let k = 0;
  LEVELS.forEach(([start], i) => {
    if (step >= start) k = i;
  });
  return { n: k + 1, name: LEVELS[k][1], first: LEVELS[k][0], last: (LEVELS[k + 1]?.[0] ?? STEPS.length) - 1 };
};
// Every sheet has 20 questions: 18 at the step, and 2 review questions
// from steps already mastered (from the step before, once past step 5).
export const SHEET_SIZE = 20;
// Harder steps (each question takes a while, like borrowing or three
// digits) get shorter sheets, so a sheet stays a few minutes long:
// 8 to 11 seconds a question: 15 questions; 12 or more: 12.
export const sheetSize = (step) => {
  const secs = STEPS[step]?.[2] || 0;
  return secs >= 12 ? 12 : secs >= 8 ? 15 : SHEET_SIZE;
};
const REVIEW = 2;
// Times tables in every sheet (a grown-up turns it on for a player who
// isn't at the times tables yet): 5 of the 20 questions come from the
// player's own times-table step, which moves up after 2 sheets in a row
// with all of them right. It stops once the player's own step reaches the
// times tables.
export const MUL_FIRST = STEPS.findIndex((x) => x[0] === 'Times 2 and 10');
export const MUL_LAST = STEPS.findIndex((x) => x[0] === 'All the times tables');
export const MUL_COUNT = 5;
export const mulMixing = (d) => !!d.mulOn && d.step < MUL_FIRST;
export const mulStepOf = (d) => Math.min(MUL_LAST, Math.max(MUL_FIRST, d.mulStep ?? MUL_FIRST));
export function setMulOn(id, grade, on) {
  const all = readAll();
  const d = dailyFor(id, grade);
  all[id] = { ...d, mulOn: on, set: { ...(d.set || {}), mulOn: { v: on, at: Date.now() } } };
  writeAll(all);
}
// Picture help in sheets (the Help button): on unless a grown-up turns it off.
// Picture help is always on now (no longer a setting): a Help button draws
// each question to count.
export const helpOn = () => true;
export function setHelpOn(id, grade, on) {
  const all = readAll();
  const d = dailyFor(id, grade);
  all[id] = { ...d, help: on, set: { ...(d.set || {}), help: { v: on, at: Date.now() } } };
  writeAll(all);
}
// Tap & learn (for the littlest, about 2 to 4): sheets where every tap is
// right, each showing a number idea (Montessori counting, number rods and
// cards, Singapore ten frames and number bonds). On by default while a
// player is still at the tracing level; a grown-up can switch it.
export const exploreOn = (d) => (d.explore === undefined ? d.step < TRACE : d.explore);
export function setExploreOn(id, grade, on) {
  const all = readAll();
  const d = dailyFor(id, grade);
  all[id] = { ...d, explore: on, set: { ...(d.set || {}), explore: { v: on, at: Date.now() } } };
  writeAll(all);
}
// A Tap & learn sheet is done: it counts as today's sheet (and unlocks the
// games), all right, and never moves the step.
export function finishExplore(id, grade, { of, secs }) {
  const all = readAll();
  const d = dailyFor(id, grade);
  const sheet = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    at: Date.now(),
    day: today(),
    step: d.step,
    right: of,
    of,
    secs: Math.round(secs * 10) / 10,
    goal: goalSeconds(d.step),
    explore: true,
    after: { step: d.step, passes: d.passes, rough: d.rough, mulStep: d.mulStep ?? null, mulPasses: d.mulPasses || 0 },
  };
  all[id] = { ...d, day: today(), done: d.done + 1, log: [...d.log, sheet].slice(-150) };
  writeAll(all);
}
export const stepName = (i) => STEPS[Math.min(i, STEPS.length - 1)][0];
// Where each grade starts: a little below their grade, so the first sheets
// feel easy.
// Toddlers (ages 2 to 5) start with tracing.
const START = { p: 0, k: TRACE + 5, 1: TRACE + 13, 2: TRACE + 20, 3: TRACE + 30, 4: TRACE + 35 };
// Where a new player's sheets start when a grown-up picks their grade:
// a little easier than the grade (so the first sheets feel good), then the
// mastery ladder moves them up quickly (two great sheets, one step up).
// Toddler: tracing and Tap & learn; K: what comes next; 1st: adding 4 and
// 5; 2nd: adding and taking away within 20; 3rd: three-digit adding;
// 4th: times 2, 3, 4, 5 and 10.
export const EASY_START = { p: 0, k: TRACE + 2, 1: TRACE + 9, 2: TRACE + 19, 3: TRACE + 28, 4: TRACE + 34 };
export function startAtGrade(id, grade) {
  const d = dailyFor(id, grade);
  if (d.log.length) return false;
  setStep(id, grade, EASY_START[grade] ?? EASY_START[2]);
  return true;
}
export const SHEETS_A_DAY = 1;

const KEY = 'mathpop-daily-math-v1';
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
function readAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}
function writeAll(all) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event('mathpop-daily-changed'));
}
// Saved before the tracing level was added: every step moves up by TRACE
// (a toddler still at the very first counting step starts on tracing).
function migrate(d, grade) {
  if (!d || d.v === 2) return d;
  const step = grade === 'p' && d.step === 0 ? 0 : d.step + TRACE;
  return {
    ...d,
    v: 2,
    step,
    mulStep: d.mulStep === undefined ? undefined : d.mulStep + TRACE,
    log: (d.log || []).map((x) => ({ ...x, step: x.step + TRACE })),
  };
}
// Every sheet has an id and a time (sheets saved before syncing get ones
// made from what they are, so they're the same on every read).
function withIds(log) {
  const seen = {};
  return log.map((x) => {
    if (x.id && x.at) return x;
    const n = (seen[x.day] = (seen[x.day] || 0) + 1);
    const [y, m, dd] = String(x.day).split('-').map(Number);
    const at = new Date(y || 2026, (m || 1) - 1, dd || 1, 12).getTime() + n * 1000;
    return { ...x, id: `old-${x.day}-${n}-${x.step}-${x.right}-${Math.round(x.secs)}`, at };
  });
}
// { step, passes, rough, day, done, log: [{ day, step, right, of, secs, goal }] }
export function dailyFor(id, grade) {
  const d = migrate(readAll()[id], grade);
  const base = d || { v: 2, step: START[grade] ?? TRACE + 13, passes: 0, rough: 0, day: '', done: 0, log: [] };
  const log = withIds(base.log || []);
  const t = today();
  return { ...base, log, done: Math.max(log.filter((x) => x.day === t).length, base.day === t && !log.some((x) => x.at) ? base.done : 0) };
}
export function setStep(id, grade, step) {
  const all = readAll();
  const d = dailyFor(id, grade);
  const to = Math.max(0, Math.min(STEPS.length - 1, step));
  all[id] = { ...d, step: to, passes: 0, rough: 0, set: { ...(d.set || {}), manual: { v: to, at: Date.now() } } };
  writeAll(all);
}
export function makeSheet(step, mulStep = null) {
  const [, make] = STEPS[step];
  // Tracing: a few to trace, not the same one twice in a row.
  if (isTraceStep(step)) {
    const out = [];
    for (let t = 0; out.length < TRACE_COUNT && t < 100; t++) {
      const q = make();
      if (!out.length || out[out.length - 1].trace !== q.trace) out.push(q);
    }
    return out;
  }
  const size = sheetSize(step);
  const review = step >= TRACE + 5 ? REVIEW : 0;
  const out = [];
  const fresh = (q) => !(out.length && out[out.length - 1].text === q.text) && out.filter((x) => x.text === q.text).length < 2;
  for (let t = 0; out.length < size - review && t < 400; t++) {
    const q = make();
    if (fresh(q)) out.push(q);
  }
  // Review: from steps already mastered that take about as long (so the
  // goal time still fits): earlier steps of this level first, else the
  // last few steps before it. None fit: no review on this sheet.
  const lv = levelOf(step);
  const quick = (x) => !isTraceStep(x) && STEPS[x][2] <= STEPS[step][2] + 1;
  let pool = [];
  for (let x = lv.first; x < step; x++) if (quick(x)) pool.push(x);
  if (!pool.length) for (let x = Math.max(0, step - 6); x < step; x++) if (quick(x)) pool.push(x);
  for (let r = 0; r < (pool.length ? review : 0); r++) {
    const from = pool[Math.floor(Math.random() * pool.length)];
    for (let t = 0; t < 40; t++) {
      const q = STEPS[from][1]();
      if (!out.some((x) => x.text === q.text)) {
        out.splice(1 + Math.floor(Math.random() * out.length), 0, { ...q, review: true });
        break;
      }
    }
  }
  while (out.length < size) out.push(make());
  // Times tables mixed in: spread through the sheet, in place of step questions.
  if (mulStep !== null) {
    const spots = [3, 7, 11, 15, 18].filter((at) => at < size).slice(0, MUL_COUNT);
    for (const at of spots) {
      for (let t = 0; t < 40; t++) {
        const q = STEPS[mulStep][1]();
        if (!out.some((x) => x.text === q.text)) {
          out[at] = { ...q, mul: true };
          break;
        }
      }
    }
  }
  return out;
}
// The goal time: 1.5 times each step's seconds per question (kid-friendly).
export const goalSeconds = (step) => (isTraceStep(step) ? STEPS[step][2] * TRACE_COUNT : Math.round(STEPS[step][2] * 1.5) * sheetSize(step));

// Saves a finished sheet and moves the step. Returns what happened (and
// newLevel when a step up starts a new level): 'up' (mastered: next step), 'great' (one more great sheet to move up),
// 'slow' (right, but over the goal time), 'again' (practice this step
// again) or 'down' (back one step).
export function finishSheet(id, grade, { right, first = right, of, secs, mulRight = 0, mulOf = 0, qs = null }) {
  const all = readAll();
  const d = dailyFor(id, grade);
  const goal = goalSeconds(d.step);
  // Great: 90% right on the first try (18 of 20), inside the goal time.
  // (A second try that's right still counts as right, but not for this.)
  const accurate = first >= Math.ceil(of * 0.9);
  const fast = secs <= goal;
  let { step, passes, rough } = d;
  let result;
  if (accurate && fast) {
    passes += 1;
    rough = 0;
    if (passes >= 2 && step < STEPS.length - 1) {
      step += 1;
      passes = 0;
      result = 'up';
    } else result = 'great';
  } else if (right / of < 0.6) {
    passes = 0;
    rough += 1;
    if (rough >= 2 && step > 0) {
      step -= 1;
      rough = 0;
      result = 'down';
    } else result = 'again';
  } else {
    passes = 0;
    rough = 0;
    result = accurate ? 'slow' : 'again';
  }
  // The times-table track: all right twice in a row moves it up.
  let { mulStep, mulPasses = 0 } = d;
  let mulUp = false;
  if (mulOf > 0) {
    mulStep = mulStepOf(d);
    if (mulRight === mulOf) {
      mulPasses += 1;
      if (mulPasses >= 2 && mulStep < MUL_LAST) {
        mulStep += 1;
        mulPasses = 0;
        mulUp = true;
      }
    } else mulPasses = 0;
  }
  // The sheet, with what it led to (so every phone ends up on the same step)
  // and its questions (for the history: what was right and wrong).
  const sheet = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    at: Date.now(),
    day: today(),
    step: d.step,
    right,
    first,
    of,
    secs: Math.round(secs * 10) / 10,
    goal,
    after: { step, passes, rough, mulStep: mulStep ?? null, mulPasses },
    ...(qs ? { qs } : {}),
  };
  const log = [...d.log, sheet].slice(-150);
  all[id] = { ...d, step, passes, rough, day: today(), done: d.done + 1, log, mulStep, mulPasses };
  writeAll(all);
  return { result, step, goal, newLevel: result === 'up' && levelOf(step).first === step, mulUp, mulStep };
}
// A sheet in the middle (paused when the child gets off the phone): the
// questions, where they are, and the clock, kept with the settings so it
// syncs too and picks up on any phone. Only for today.
export function savedSheet(d) {
  const cur = d.set?.cur?.v;
  return cur && cur.day === today() && cur.step === d.step ? cur : null;
}
export function saveSheetProgress(id, grade, state) {
  const all = readAll();
  const d = dailyFor(id, grade);
  all[id] = { ...d, set: { ...(d.set || {}), cur: { v: state ? { ...state, day: today() } : null, at: Date.now() } } };
  writeAll(all);
}
// ---- Sync (dailySync.js): the same Daily Math on every phone of the account ----
// What this phone sends: its sheets (the newest keep their questions) and
// the grown-up's settings, each with when it was changed.
export function dailyPayload(id, grade) {
  const d = dailyFor(id, grade);
  const sheets = d.log.slice(-150).map((x, k, all) => (k < all.length - 40 && x.qs ? { ...x, qs: undefined } : x));
  const settings = { ...(d.set || {}) };
  // Sheets from before syncing don't say where they led: send where this
  // phone is, as of its last sheet (so other phones start there too).
  if (!d.log.some((x) => x.after) && !settings.legacy) {
    const last = d.log[d.log.length - 1];
    settings.legacy = { v: { step: d.step, passes: d.passes || 0, rough: d.rough || 0, mulStep: d.mulStep ?? null, mulPasses: d.mulPasses || 0 }, at: last ? last.at : 1 };
  }
  return { sheets, settings };
}
// The account's copy (every phone's sheets together): this phone's sheets
// plus the others', and the step, today's sheets and settings from the
// newest. Returns whether anything changed here.
export function applyDailyRemote(id, grade, remote) {
  if (!remote || !Array.isArray(remote.sheets)) return false;
  const d = dailyFor(id, grade);
  const byId = new Map(d.log.map((x) => [x.id, x]));
  for (const x of remote.sheets) {
    const here = byId.get(x.id);
    if (!here || (!here.qs && x.qs)) byId.set(x.id, here ? { ...here, qs: x.qs } : x);
  }
  const log = [...byId.values()].sort((a, b) => a.at - b.at).slice(-150);
  const set = { ...(d.set || {}) };
  for (const [k, v] of Object.entries(remote.settings || {})) if (!set[k] || (v?.at || 0) > (set[k].at || 0)) set[k] = v;
  const next = { ...d, log, set };
  const latest = [...log].reverse().find((x) => x.after);
  if (set.manual && (!latest || set.manual.at > latest.at)) Object.assign(next, { step: set.manual.v, passes: 0, rough: 0 });
  else if (!latest && set.legacy) {
    const a = set.legacy.v;
    Object.assign(next, { step: a.step, passes: a.passes, rough: a.rough, mulPasses: a.mulPasses });
    if (a.mulStep !== null && a.mulStep !== undefined) next.mulStep = a.mulStep;
  } else if (latest) {
    const a = latest.after;
    Object.assign(next, { step: a.step, passes: a.passes, rough: a.rough, mulPasses: a.mulPasses });
    if (a.mulStep !== null && a.mulStep !== undefined) next.mulStep = a.mulStep;
  }
  if (set.mulOn) next.mulOn = set.mulOn.v;
  if (set.help) next.help = set.help.v;
  if (set.explore) next.explore = set.explore.v;
  const t = today();
  next.day = t;
  next.done = log.filter((x) => x.day === t).length;
  const before = JSON.stringify(readAll()[id] || {});
  if (JSON.stringify(next) === before) return false;
  const all = readAll();
  all[id] = next;
  writeAll(all);
  return true;
}
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
