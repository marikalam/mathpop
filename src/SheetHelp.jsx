// Picture help for a Daily Math question: the question drawn as something to
// count (never the answer), the way Singapore math shows it. Small adding
// and taking away: dots in ten frames; times: groups; dividing: sharing into
// groups; bigger numbers: base-ten blocks (hundreds, tens, ones).

import { useState } from 'react';
import { playCorrectChime, playStickerPick, speak } from './sound.js';

const num = (s) => Number(String(s).replace(/,/g, ''));

// What the question is: { kind, a, b, c }.
export function parseQ(text) {
  let m;
  if ((m = text.match(/^(\d+), \?$/))) return { kind: 'next', a: num(m[1]) };
  if ((m = text.match(/^\?, (\d+)$/))) return { kind: 'before', a: num(m[1]) };
  if ((m = text.match(/^(\d+) \+ \? = (\d+)$/))) return { kind: 'missing', a: num(m[1]), c: num(m[2]) };
  if ((m = text.match(/^\? × (\d+) = (\d+)$/))) return { kind: 'factor', b: num(m[1]), c: num(m[2]) };
  if ((m = text.match(/^(\d+) \+ (\d+)$/))) return { kind: 'add', a: num(m[1]), b: num(m[2]) };
  if ((m = text.match(/^(\d+) − (\d+)$/))) return { kind: 'sub', a: num(m[1]), b: num(m[2]) };
  if ((m = text.match(/^(\d+) × (\d+)$/))) return { kind: 'mul', a: num(m[1]), b: num(m[2]) };
  if ((m = text.match(/^(\d+) ÷ (\d+)$/))) return { kind: 'div', a: num(m[1]), b: num(m[2]) };
  return null;
}

// Whether a question has picture help.
export const hasHelp = (text) => Boolean(parseQ(text));

// Think in groups, by hand: the first number is already in the ten frames;
// the child taps to draw in the second (adding), taps dots to cross them out
// (taking away), or fills up to the total (missing number). Pip counts each
// tap; when it's done, the child counts the whole group. The answer is
// never shown.
function BuildFrames({ kind, a, b, c }) {
  const total = kind === 'add' ? a + b : kind === 'sub' ? a : c;
  const cells = Math.ceil(Math.max(total, 1) / 10) * 10;
  const goal = kind === 'missing' ? c - a : b;
  const [n, setN] = useState(0); // taps so far
  const done = n >= goal;
  function tap(i) {
    if (kind === 'sub' ? i >= a : i < a) return; // only the cells that are in play
    if (done) {
      speak(kind === 'sub' ? 'All taken away! How many are left?' : 'All done! Now count them all.');
      return;
    }
    playStickerPick();
    const next = n + 1;
    setN(next);
    if (next < goal) speak(String(next));
    else if (kind === 'add') speak(`${next}! That's ${b} more. Now count them all!`);
    else if (kind === 'sub') speak(`${next}! You took away ${b}. How many are left?`);
    else speak(`${next}! Now it makes ${c}. How many did you add?`);
  }
  // What each cell shows: the first number, the taps, crossed out, or empty.
  const mark = (i) => {
    if (kind === 'sub') return i >= a ? null : i >= a - n ? 'x' : 'a';
    if (i < a) return 'a';
    return i < a + n ? 'b' : kind === 'missing' && i < c ? 'o' : null;
  };
  const frames = [];
  for (let f = 0; f < cells; f += 10) frames.push(f);
  return (
    <div className="sh-build">
      <div className="sh-frames">
        {frames.map((f) => (
          <div key={f} className="sh-frame">
            {Array.from({ length: 10 }, (_, j) => {
              const i = f + j;
              const m = mark(i);
              const live = kind === 'sub' ? i < a : i >= a && (kind === 'add' || i < c);
              return (
                <button key={j} type="button" className={`sh-cell${live && !done ? ' sh-live' : ''}`} onClick={() => tap(i)} aria-label={m ? 'dot' : 'empty'}>
                  {m && <i className={`sh-dot sh-${m}`} />}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <b className="sh-build-eq">
        {kind === 'add' ? `${a} + ${b}` : kind === 'sub' ? `${a} − ${b}` : `${a} + ? = ${c}`}
      </b>
      <small className="sh-build-how">
        {done
          ? kind === 'sub'
            ? 'Now count the dots that are left!'
            : kind === 'add'
              ? 'Now count them all!'
              : 'Count the orange dots you added!'
          : kind === 'sub'
            ? `Tap ${b} dots to take them away (${n} of ${b})`
            : kind === 'add'
              ? `Tap the empty boxes to add ${b} dots (${n} of ${b})`
              : `Tap the empty boxes until it makes ${c} (${n} added)`}
      </small>
    </div>
  );
}

// Connecting cubes (like the snap-together math cubes): every ten is a
// stick of 10 cubes in its own color, and the ones are loose cubes being
// snapped into the next stick. All by tapping, one tap per move:
// adding: tap a cube of the second number to snap it on (10 make a new
// ten, in a new color), or tap one of its tens to bring the whole ten;
// taking away: tap cubes (or tens) to take them away, and when there
// aren't enough ones, tap a ten to break it into 10 ones. Hundreds are
// squares of 10 tens. Then the child counts: the answer is never shown.
const CUBE_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#a16207', '#64748b'];
const colorOf = (k) => CUBE_COLORS[k % CUBE_COLORS.length];
const split = (n) => ({ th: Math.floor(n / 1000), h: Math.floor((n % 1000) / 100), t: Math.floor((n % 100) / 10), o: n % 10 });

function Stick({ n = 10, color, onTap, label, dim, slots = 10, tag }) {
  return (
    <button type="button" className={`ck-stick${dim ? ' ck-dim' : ''}`} onClick={onTap} aria-label={label} disabled={!onTap}>
      {tag !== undefined && <b className="ck-tag">{tag}</b>}
      {Array.from({ length: slots }, (_, k) => (
        <i key={k} className={k < n ? 'ck-cube' : 'ck-slot'} style={k < n ? { '--c': color } : undefined} />
      ))}
    </button>
  );
}
// A hundred: ten tens side by side (in the tens' own colors, so ten tens
// visibly become one hundred), as big as the tens when there's room. `u`:
// one cube's width in px (its height follows).
function Flat({ onTap, label, dim, tag, u = 18 }) {
  return (
    <button type="button" className={`ck-flat${dim ? ' ck-dim' : ''}`} onClick={onTap} aria-label={label} disabled={!onTap} style={{ '--u': `${u}px` }}>
      {tag !== undefined && <b className="ck-tag">{tag}</b>}
      {CUBE_COLORS.map((c) => (
        <span key={c} className="ck-flat-col">
          {Array.from({ length: 10 }, (_, k) => (
            <i key={k} style={{ '--c': c }} />
          ))}
        </span>
      ))}
    </button>
  );
}
// How big the thousands and hundreds can be on a mat (about 300px across)
// holding th thousands, h hundreds, t tens and the ones' stick: full size
// when there's room (a lone hundred or thousand fills the box), smaller
// when more pieces share it. th: a thousand's width; h: a hundred's cube
// width (px).
function flatUnit(th, h, t, ones = 1) {
  const hcols = h > 3 ? Math.ceil(h / 2) : h;
  const size = (room) => {
    // A thousand is drawn 2.4 hundreds wide; a hundred is 10 cubes + 15px.
    const per = (room - (th + hcols) * 8) / (th * 2.4 + hcols);
    return { u: Math.floor((per - 15) / 10), per };
  };
  // Side by side with the tens if the hundreds can stay a good size; else
  // the thousands and hundreds get a row to themselves (the tens go under).
  let { u, per } = size(290 - (t + ones) * 23);
  if (u < 7 && t + ones > 0) ({ u, per } = size(290));
  return { th: Math.max(40, Math.min(260, Math.floor(per * 2.4))), h: Math.max(3, Math.min(26, u)) };
}
// A thousand: a big cube of ten layers, each a hundred in one of the ten
// colors (ten hundreds stacked make a thousand), with the little cubes'
// lines. `u`: its width in px.
function Block({ label, dim, tag, u = 200 }) {
  const F = 100; // the front face, in drawing units
  const D = 38; // how far back the cube goes
  const lines = [];
  for (let k = 1; k < 10; k++) {
    const x = (F * k) / 10;
    const back = (D * k) / 10;
    lines.push(`M${x} ${D}V${D + F}`); // front, up and down
    lines.push(`M${x} ${D}l${D} ${-D}`); // top, going back
    lines.push(`M${back} ${D - back}h${F}`); // top, across
    lines.push(`M${F + back} ${D - back}v${F}`); // side, up and down
  }
  return (
    <span className={`ck-block${dim ? ' ck-dim' : ''}`} aria-label={label} role="img" style={{ width: u }}>
      {tag !== undefined && <b className="ck-tag">{tag}</b>}
      <svg viewBox={`-1 -1 ${F + D + 2} ${F + D + 2}`} width="100%" aria-hidden="true">
        <path d={`M0 ${D}L${D} 0H${F + D}L${F} ${D}Z`} fill={CUBE_COLORS[9]} />
        <path d={`M0 ${D}L${D} 0H${F + D}L${F} ${D}Z`} fill="rgba(255,255,255,0.35)" />
        {CUBE_COLORS.map((c, k) => {
          const y = D + F - ((k + 1) * F) / 10;
          return (
            <g key={c}>
              <rect x="0" y={y} width={F} height={F / 10} fill={c} />
              <path d={`M${F} ${y + F / 10}V${y}l${D} ${-D}v${F / 10}Z`} fill={c} />
              <path d={`M${F} ${y + F / 10}V${y}l${D} ${-D}v${F / 10}Z`} fill="rgba(0,0,0,0.22)" />
            </g>
          );
        })}
        <path d={lines.join('')} stroke="rgba(255,255,255,0.5)" strokeWidth="0.5" fill="none" />
        {CUBE_COLORS.map((c, k) => (
          <path key={k} d={`M0 ${D + (F * k) / 10}h${F}l${D} ${-D}`} stroke="rgba(0,0,0,0.25)" strokeWidth="0.6" fill="none" />
        ))}
        <path d={`M0 ${D}L${D} 0H${F + D}V${F}L${F} ${F + D}H0Z M0 ${D}H${F}V${F + D} M${F} ${D}L${F + D} 0`} stroke="#334155" strokeWidth="1" fill="none" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

// The place values, biggest first: th(ousands), h(undreds), t(ens), o(nes).
const PV = ['th', 'h', 't', 'o'];
const PV_ONE = { th: 'thousand', h: 'hundred', t: 'ten', o: 'one' };
const plural = (n, k) => `${n} ${PV_ONE[k]}${n === 1 ? '' : 's'}`;
const zero = () => ({ th: 0, h: 0, t: 0, o: 0 });

function CubeMat({ kind, a, b }) {
  const A = split(a);
  const B = split(b);
  // Here: thousands, hundreds, tens and loose ones on the mat. Adding: B's
  // are waiting to be brought over. Taking away: how many of each are taken.
  const [mat, setMat] = useState({ ...A });
  const [wait, setWait] = useState(kind === 'add' ? { ...B } : zero());
  const [took, setTook] = useState(zero());
  const need = kind === 'sub' ? Object.fromEntries(PV.map((k) => [k, B[k] - took[k]])) : null;
  const done = kind === 'add' ? PV.every((k) => !wait[k]) : PV.every((k) => !need[k]);

  // Adding, one tap anywhere on the grey cubes: the next thousand, hundred
  // or ten, or the loose ones (as many as fill the stick to 10 first: make a
  // ten; the rest on the next tap). Ten of anything join into the next one up.
  function bringNext() {
    if (done) return;
    const type = PV.find((k) => k !== 'o' && wait[k]) || 'o';
    const count = type === 'o' ? (mat.o > 0 ? Math.min(wait.o, 10 - mat.o) : wait.o) : 1;
    playStickerPick();
    const m = { ...mat };
    const w = { ...wait, [type]: wait[type] - count };
    const before = m.o;
    m[type] += count;
    let said = type === 'o' ? `${count} ${count === 1 ? 'one' : 'ones'}.` : '';
    if (m.o === 10) {
      said = `${before} and ${count} more make ten! A new ten!`;
      m.o = 0;
      m.t += 1;
      playCorrectChime();
    }
    if (m.t === 10) {
      m.t = 0;
      m.h += 1;
      playCorrectChime();
      said = 'Ten tens make a hundred!';
    }
    if (m.h === 10) {
      m.h = 0;
      m.th += 1;
      playCorrectChime();
      said = 'Ten hundreds make a thousand!';
    }
    if (!said) said = type === 'th' || type === 'h' ? plural(m[type], type) : String(m.th * 1000 + m.h * 100 + m.t * 10);
    setMat(m);
    setWait(w);
    if (PV.every((k) => !w[k])) said += ' All together! Now count them.';
    speak(said);
  }
  // Taking away, one tap anywhere on the cubes: ones first, then tens,
  // hundreds and thousands. Not enough of one? The next one up breaks into 10.
  function takeNext() {
    if (done) return;
    const m = { ...mat };
    const t = { ...took };
    playStickerPick();
    const i = [...PV].reverse().findIndex((k) => need[k] > 0);
    const type = [...PV].reverse()[i];
    if (m[type] < need[type]) {
      // Break the nearest bigger piece there is.
      const up = PV.indexOf(type);
      let j = up - 1;
      while (j >= 0 && !m[PV[j]]) j -= 1;
      if (j < 0) return;
      m[PV[j]] -= 1;
      m[PV[j + 1]] += 10;
      setMat(m);
      return speak(`Not enough ${PV_ONE[type]}s! The ${PV_ONE[PV[j]]} breaks into 10 ${PV_ONE[PV[j + 1]]}s.`);
    }
    m[type] -= need[type];
    t[type] += need[type];
    setMat(m);
    setTook(t);
    const more = PV.slice(0, PV.indexOf(type)).some((k) => need[k] > 0);
    speak(`Take away ${plural(need[type], type)}.${more ? ' Tap again for the next ones.' : " Now count what's left."}`);
  }
  // The mat: thousands, hundreds, the tens (each its own color), and the
  // stick being built from the loose ones (the next color, with empty spots
  // to 10).
  const nextColor = colorOf(mat.h * 10 + mat.t);
  // The ones' stick (with empty spots to 10), while there are ones or
  // more are still to come.
  const onesStick = mat.o > 0 || (kind === 'add' && !done);
  const fit = flatUnit(mat.th, mat.h, mat.t, onesStick ? 1 : 0);
  const waitFit = flatUnit(wait.th, wait.h, wait.t, 1);
  return (
    <div className="ck">
      {kind === 'add' && !done && (
        <div className="ck-wait ck-tapzone" role="button" tabIndex={0} onClick={bringNext} aria-label={`Bring ${b}'s cubes over`}>
          <b>{b}</b>
          <div className="ck-row">
            {Array.from({ length: wait.th }, (_, k) => (
              <Block key={`th${k}`} dim label="A thousand" u={waitFit.th} />
            ))}
            {Array.from({ length: wait.h }, (_, k) => (
              <Flat key={`h${k}`} dim label="A hundred" u={waitFit.h} />
            ))}
            {Array.from({ length: wait.t }, (_, k) => (
              <Stick key={`t${k}`} color="#cbd5e1" dim label="A ten" />
            ))}
            <span className="ck-loose">
              {Array.from({ length: wait.o }, (_, k) => (
                <i key={`o${k}`} className="ck-cube ck-one" style={{ '--c': '#cbd5e1' }} />
              ))}
            </span>
          </div>
          <small>Tap here to bring them over</small>
        </div>
      )}
      <div className={`ck-mat${kind === 'sub' && !done ? ' ck-tapzone' : ''}`} onClick={kind === 'sub' ? takeNext : undefined} role={kind === 'sub' ? 'button' : undefined}>
        <div className="ck-row">
          {Array.from({ length: mat.th }, (_, k) => (
            <Block key={`th${k}`} label="A thousand" tag={(k + 1) * 1000} u={fit.th} />
          ))}
          {mat.h > 0 && (
            <span className="ck-hgroup" style={{ '--cols': mat.h > 3 ? Math.ceil(mat.h / 2) : mat.h }}>
              {Array.from({ length: mat.h }, (_, k) => (
                <Flat key={`h${k}`} label="A hundred" tag={mat.h <= 3 || k === mat.h - 1 ? mat.th * 1000 + (k + 1) * 100 : undefined} u={fit.h} />
              ))}
            </span>
          )}
          {(mat.t > 0 || onesStick) && (
            <span className="ck-tgroup">
              {Array.from({ length: mat.t }, (_, k) => {
                const v = mat.th * 1000 + mat.h * 100 + (k + 1) * 10;
                return <Stick key={`t${k}`} color={colorOf(mat.h * 10 + k)} label="A ten" tag={v < 100 || k === mat.t - 1 ? v : undefined} />;
              })}
              {onesStick && <Stick n={mat.o} color={nextColor} label={kind === 'sub' ? 'Take away a one' : 'The ones'} />}
            </span>
          )}
        </div>
      </div>
      {kind === 'sub' && (
        <div className={`ck-took${done ? ' ck-took-done' : ''}`}>
          {done
            ? 'All taken away!'
            : `Tap to take away ${PV.filter((k) => need[k]).map((k) => plural(need[k], k)).join(', ')}`}
        </div>
      )}
      <small className="sh-build-how">
        {kind === 'add'
          ? done
            ? 'All together! Count what you have.'
            : 'Tap the grey cubes to bring them over. 10 cubes make a ten!'
          : done
            ? "Now count what's left!"
            : need.o > mat.o
              ? 'Not enough ones? Tap the cubes to break a ten into 10 ones!'
              : 'Tap the cubes to take them away.'}
      </small>
    </div>
  );
}

// Groups: `groups` boxes of `each` dots.
function Groups({ groups, each, empty = false }) {
  return (
    <div className="sh-groups">
      {Array.from({ length: groups }, (_, g) => (
        <span key={g} className={`sh-group${empty ? ' sh-group-empty' : ''}`} style={{ '--cols': Math.min(each, 5) }}>
          {Array.from({ length: each }, (_, k) => (
            <i key={k} className={`sh-dot ${g % 2 ? 'sh-b' : 'sh-a'}`} />
          ))}
        </span>
      ))}
    </div>
  );
}
function Strip({ cells }) {
  return (
    <div className="sh-strip">
      {cells.map((c, k) => (
        <span key={k} className={c === '?' ? 'sh-ask' : ''}>
          {c}
        </span>
      ))}
    </div>
  );
}

// A Singapore math tip for adding and taking away: a number bond picture
// and a few short steps, the last one ending in "?" (never the answer).
// Taking away: a number just under a ten (19, 28) is "take away the ten,
// then add back"; otherwise split it into tens and ones, and when there
// aren't enough ones, take them from a ten. Adding: make a ten, add the
// tens then the ones, or add the ten and take back.
export function tipFor(kind, a, b) {
  if (kind === 'mul') return timesTip(a, b);
  if (kind === 'div') return divideTip(a, b);
  if (kind !== 'add' && kind !== 'sub') return null;
  const T = Math.floor(b / 10) * 10;
  const O = b % 10;
  const up = 10 - O;
  // Taking ones from a number, from a ten if there aren't enough:
  // 33 − 6: 33 = 23 + 10, 10 − 6 = 4, 23 + 4 = ?
  const fromTen = (x, o) => [`${x} = ${x - 10} + 10`, `10 − ${o} = ${10 - o}`, `${x - 10} + ${10 - o} = ?`];
  // Adding ones across a ten: 37 + 5: 37 + 3 = 40, 40 + 2 = ?
  const makeTen = (x, o) => {
    const need = 10 - (x % 10);
    return [`${x} + ${need} = ${x + need}`, `${x + need} + ${o - need} = ?`];
  };
  if (kind === 'sub') {
    if (b >= 10 && O >= 8 && a - (T + 10) >= 0) {
      const R = T + 10;
      return {
        title: `${b} is close to ${R}`,
        bond: [b, `${R}`, `−${up}`],
        steps: [`${a} − ${R} = ${a - R}`, `${a - R} + ${up} = ?`],
        say: `${b} is close to ${R}. Take away ${R}: ${a} minus ${R} is ${a - R}. That took away ${up} too many, so add ${up} back. What is ${a - R} plus ${up}?`,
      };
    }
    if (b >= 10) {
      const x = a - T;
      const steps = [`${a} − ${T} = ${x}`];
      if (O && x % 10 < O && x >= 10) steps.push(...fromTen(x, O));
      else if (O) steps.push(`${x} − ${O} = ?`);
      else steps[0] = `${a} − ${T} = ?`;
      return {
        title: 'Split it with a number bond',
        bond: O ? [b, `${T}`, `${O}`] : null,
        steps,
        say: O
          ? `Split ${b} into ${T} and ${O}. Take away the tens first: ${a} minus ${T} is ${x}. Then take away ${O}.${x % 10 < O ? ` Not enough ones? Take them from a ten: 10 minus ${O} is ${10 - O}.` : ''}`
          : `Take away the tens: ${a} minus ${T}.`,
      };
    }
    if (a % 10 < b && a >= 10)
      return {
        title: 'Take it from the ten',
        bond: [a, `${a - 10}`, '10'],
        steps: fromTen(a, b),
        say: `Not enough ones, so take ${b} from a ten. ${a} is ${a - 10} and 10. 10 minus ${b} is ${10 - b}. Then add ${a - 10} and ${10 - b}.`,
      };
    return null;
  }
  // Adding.
  if (b >= 10 && O >= 8) {
    const R = T + 10;
    return {
      title: `${b} is close to ${R}`,
      bond: [b, `${R}`, `−${up}`],
      steps: [`${a} + ${R} = ${a + R}`, `${a + R} − ${up} = ?`],
      say: `${b} is close to ${R}. Add ${R}: ${a} plus ${R} is ${a + R}. That's ${up} too many, so take ${up} back. What is ${a + R} minus ${up}?`,
    };
  }
  if (b >= 10) {
    const x = a + T;
    const steps = [`${a} + ${T} = ${x}`];
    if (O && (x % 10) + O >= 10) steps.push(...makeTen(x, O));
    else if (O) steps.push(`${x} + ${O} = ?`);
    else steps[0] = `${a} + ${T} = ?`;
    return {
      title: 'Add the tens, then the ones',
      bond: O ? [b, `${T}`, `${O}`] : null,
      steps,
      say: O ? `Split ${b} into ${T} and ${O}. Add the tens first: ${a} plus ${T} is ${x}. Then add ${O}.` : `Add the tens: ${a} plus ${T}.`,
    };
  }
  if ((a % 10) + b >= 10) {
    const need = 10 - (a % 10);
    return {
      title: 'Make a ten',
      bond: [b, `${need}`, `${b - need}`],
      steps: makeTen(a, b),
      say: `Make a ten! ${a} needs ${need} more to make ${a + need}. Split ${b} into ${need} and ${b - need}. Then what is ${a + need} plus ${b - need}?`,
    };
  }
  return null;
}

// Times, the Singapore way: use a fact you know. × 9 is × 10 take away
// one group; × 5 is half of × 10; × 4 and × 8 are doubling; × 6, × 7 and
// × 3 split into easier parts. Bigger numbers split into tens and ones.
function timesTip(a, b) {
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  if (big >= 11 && small <= 9 && small >= 2) {
    const T = Math.floor(big / 10) * 10;
    const O = big % 10;
    if (!O) return { title: `${T} is ${T / 10} tens`, bond: null, steps: [`${small} × ${T / 10} = ${small * (T / 10)}`, `${small * (T / 10)} tens = ?`], say: `${T} is ${T / 10} tens. ${small} times ${T / 10} is ${small * (T / 10)}. So how much is ${small * (T / 10)} tens?` };
    return {
      title: 'Split it into tens and ones',
      bond: [big, `${T}`, `${O}`],
      steps: [`${T} × ${small} = ${T * small}`, `${O} × ${small} = ${O * small}`, `${T * small} + ${O * small} = ?`],
      say: `Split ${big} into ${T} and ${O}. ${T} times ${small} is ${T * small}. ${O} times ${small} is ${O * small}. Now add them up!`,
    };
  }
  if (big >= 11 && small >= 11) {
    const T = Math.floor(b / 10) * 10;
    const O = b % 10;
    if (!O) return null;
    return {
      title: 'Split it into tens and ones',
      bond: [b, `${T}`, `${O}`],
      steps: [`${a} × ${T} = ${a * T}`, `${a} × ${O} = ${a * O}`, `${a * T} + ${a * O} = ?`],
      say: `Split ${b} into ${T} and ${O}. ${a} times ${T} is ${a * T}. ${a} times ${O} is ${a * O}. Now add them up!`,
    };
  }
  // A fact up to 10 × 10: the times table that has the best trick.
  const order = [2, 9, 5, 4, 8, 6, 7, 3];
  const t = order.find((k) => k === a || k === b);
  if (!t) return null;
  const n = t === a ? b : a;
  if (n <= 1 || n === 10) return null;
  const tips = {
    9: { title: '9 is 10 take away 1', bond: [9, '10', '−1'], steps: [`${n} × 10 = ${n * 10}`, `${n * 10} − ${n} = ?`], say: `9 is one less than 10. ${n} times 10 is ${n * 10}. Take away one group of ${n}. What is ${n * 10} minus ${n}?` },
    5: { title: '5 is half of 10', bond: null, steps: [`${n} × 10 = ${n * 10}`, `half of ${n * 10} = ?`], say: `5 is half of 10. ${n} times 10 is ${n * 10}. What is half of ${n * 10}?` },
    4: { title: 'Times 4: double, then double again', bond: null, steps: [`${n} × 2 = ${n * 2}`, `${n * 2} × 2 = ?`], say: `Times 4 is double, then double again. Double ${n} is ${n * 2}. What is double ${n * 2}?` },
    8: { title: 'Times 8: double three times', bond: null, steps: [`${n} × 2 = ${n * 2}`, `${n * 2} × 2 = ${n * 4}`, `${n * 4} × 2 = ?`], say: `Times 8 is double, double, double. Double ${n} is ${n * 2}. Double again is ${n * 4}. What is double ${n * 4}?` },
    6: { title: '6 is 5 and 1', bond: [6, '5', '1'], steps: [`${n} × 5 = ${n * 5}`, `${n * 5} + ${n} = ?`], say: `6 is 5 and 1. ${n} times 5 is ${n * 5}. Add one more group of ${n}. What is ${n * 5} plus ${n}?` },
    7: { title: '7 is 5 and 2', bond: [7, '5', '2'], steps: [`${n} × 5 = ${n * 5}`, `${n} × 2 = ${n * 2}`, `${n * 5} + ${n * 2} = ?`], say: `7 is 5 and 2. ${n} times 5 is ${n * 5}. ${n} times 2 is ${n * 2}. Now add them up!` },
    3: { title: '3 is 2 and 1', bond: [3, '2', '1'], steps: [`${n} × 2 = ${n * 2}`, `${n * 2} + ${n} = ?`], say: `3 is 2 and 1. Double ${n} is ${n * 2}. Add one more ${n}. What is ${n * 2} plus ${n}?` },
    2: { title: 'Times 2 is double', bond: null, steps: [`${n} + ${n} = ?`], say: `Times 2 means double. What is ${n} plus ${n}?` },
  };
  return tips[t];
}

// Dividing, the Singapore way: think of the times fact (? × 4 = 24),
// halve for ÷ 2 and ÷ 4, and split a big number into friendly parts.
function divideTip(a, b) {
  if (!b || a % b) return null;
  const q = a / b;
  if (q > 10 && b >= 2 && b <= 9) {
    const k = Math.floor(a / (10 * b));
    const big = k * 10 * b;
    const rest = a - big;
    if (!rest) return { title: 'Think in tens', bond: null, steps: [`${b} × 10 = ${b * 10}`, `How many ${b * 10}s make ${a}?`, `${a} ÷ ${b} = ? tens`], say: `${b} times 10 is ${b * 10}. How many ${b * 10}s make ${a}? That many tens is the answer.` };
    return {
      title: 'Split it into friendly parts',
      bond: [a, `${big}`, `${rest}`],
      steps: [`${big} ÷ ${b} = ${big / b}`, `${rest} ÷ ${b} = ?`, `${big / b} + ? = the answer`],
      say: `Split ${a} into ${big} and ${rest}, two numbers that ${b} goes into. ${big} divided by ${b} is ${big / b}. What is ${rest} divided by ${b}? Then add the two answers.`,
    };
  }
  if (b === 2) return { title: 'Divide by 2 is half', bond: null, steps: [`half of ${a} = ?`, `? + ? = ${a}`], say: `Dividing by 2 means half. What number plus itself makes ${a}?` };
  if (b === 4 && a % 2 === 0) return { title: 'Divide by 4: half, then half again', bond: null, steps: [`${a} ÷ 2 = ${a / 2}`, `${a / 2} ÷ 2 = ?`], say: `Dividing by 4 is half, then half again. Half of ${a} is ${a / 2}. What is half of ${a / 2}?` };
  const count = Array.from({ length: Math.min(3, q - 1) }, (_, i) => b * (i + 1));
  return {
    title: 'Think of the times fact',
    bond: null,
    steps: [`? × ${b} = ${a}`, count.length ? `${count.join(', ')}, … ${a}` : `Count by ${b}s to ${a}`],
    say: `Think: what times ${b} makes ${a}? Count by ${b}s: ${count.join(', ')}, and keep going to ${a}. How many ${b}s did you count?`,
  };
}

function TipCard({ tip }) {
  return (
    <button type="button" className="sh-tip" onClick={() => speak(tip.say)} aria-label={`Singapore math tip: ${tip.say}`}>
      <span className="sh-tip-head">Singapore math tip · {tip.title}</span>
      <span className="sh-tip-body">
        {tip.bond && (
          <svg viewBox="0 0 120 92" className="sh-tip-bond" aria-hidden="true">
            <path d="M60 28 L28 64 M60 28 L92 64" stroke="#173a66" strokeWidth="3" />
            <circle cx="60" cy="24" r="20" fill="#ffd23f" stroke="#173a66" strokeWidth="3" />
            <circle cx="28" cy="68" r="20" fill="#fff" stroke="#173a66" strokeWidth="3" />
            <circle cx="92" cy="68" r="20" fill="#fff" stroke="#173a66" strokeWidth="3" />
            <text x="60" y="31" textAnchor="middle" className="sh-tip-n">{tip.bond[0]}</text>
            <text x="28" y="75" textAnchor="middle" className="sh-tip-n">{tip.bond[1]}</text>
            <text x="92" y="75" textAnchor="middle" className="sh-tip-n">{tip.bond[2]}</text>
          </svg>
        )}
        <span className="sh-tip-steps">
          {tip.steps.map((st) => (
            <span key={st} className={st.endsWith('?') ? 'sh-tip-last' : ''}>
              {st}
            </span>
          ))}
        </span>
      </span>
      <span className="sh-tip-hear">Tap to hear it</span>
    </button>
  );
}
// The yellow "Singapore math tip" card is turned off (only the hands-on
// picture shows); TipCard and tipFor are kept in case it comes back.
const withTip = (kind, a, b, pic) => pic;
void TipCard;

// The picture and what Pip says (the "say" is read out when Help is tapped).
export function helpFor(text) {
  const p = parseQ(text);
  if (!p) return null;
  const { kind, a, b, c } = p;
  if (kind === 'next') return { say: `Count up: ${a}, then what comes next?`, pic: <Strip cells={[a - 1 >= 0 ? a - 1 : '', a, '?']} /> };
  if (kind === 'before') return { say: `Count back: what comes just before ${a}?`, pic: <Strip cells={['?', a, a + 1]} /> };
  if (kind === 'missing' && c <= 20)
    return { say: `${a} is in the frame. Tap the empty boxes to fill it up to ${c}. How many did you add?`, pic: <BuildFrames kind="missing" a={a} c={c} /> };
  if (kind === 'add' && a + b > 10 && a + b <= 1999)
    return {
      say: `${a} is on the mat. Tap ${b}'s cubes to snap them on. Ten cubes make a ten! Then count the tens and the ones.`,
      pic: withTip('add', a, b, <CubeMat key={text} kind="add" a={a} b={b} />),
    };
  if (kind === 'sub' && a > 10 && a <= 1999)
    return {
      say: `${a} is on the mat. Tap cubes to take ${b} away. Not enough ones? Tap a ten to break it into 10 ones!`,
      pic: withTip('sub', a, b, <CubeMat key={text} kind="sub" a={a} b={b} />),
    };
  if (kind === 'add' && a + b <= 20)
    return { say: `${a} is in the frame. Think in groups: tap the empty boxes to add ${b} more. Fill up the ten first!`, pic: withTip('add', a, b, <BuildFrames kind="add" a={a} b={b} />) };
  if (kind === 'sub' && a <= 20)
    return { say: `Start with ${a}. Tap ${b} dots to take them away. How many are left?`, pic: withTip('sub', a, b, <BuildFrames kind="sub" a={a} b={b} />) };
  if (kind === 'mul' && a <= 10 && b <= 10) {
    // a × b: a groups of b. Count by b's.
    // Count by b's, stopping before the answer.
    const by = Array.from({ length: Math.min(a - 1, 3) }, (_, k) => b * (k + 1)).join(', ');
    return { say: `${a} ${a === 1 ? 'group' : 'groups'} of ${b}.${by ? ` Count by ${b}s: ${by}, and keep going!` : ' Count them!'}`, pic: withTip('mul', a, b, <Groups groups={a} each={b} />) };
  }
  if (kind === 'mul' && b <= 9) {
    // Two- or three-digit × one digit: break the big number into place values.
    const parts = String(a)
      .split('')
      .map((d, k, all) => Number(d) * 10 ** (all.length - 1 - k))
      .filter(Boolean);
    return {
      say: `Break ${a} into ${parts.join(' and ')}. Times each part by ${b}, then add them up.`,
      pic: withTip('mul', a, b, (
        <div className="sh-area">
          {parts.map((x) => (
            <span key={x} className="sh-area-part" style={{ flex: Math.max(1, Math.log10(x + 1)) }}>
              <b>
                {x} × {b}
              </b>
            </span>
          ))}
        </div>
      )),
    };
  }
  if (kind === 'mul')
    return {
      say: `Break ${b} into ${Math.floor(b / 10) * 10} and ${b % 10}. Times ${a} by each part, then add them up.`,
      pic: withTip('mul', a, b, (
        <div className="sh-area">
          <span className="sh-area-part" style={{ flex: 2 }}>
            <b>
              {a} × {Math.floor(b / 10) * 10}
            </b>
          </span>
          <span className="sh-area-part" style={{ flex: 1 }}>
            <b>
              {a} × {b % 10}
            </b>
          </span>
        </div>
      )),
    };
  if (kind === 'factor' && c <= 90) return { say: `How many groups of ${b} make ${c}? Count the groups.`, pic: withTip('div', c, b, <Groups groups={c / b} each={b} empty />) };
  if (kind === 'div' && a <= 100) return { say: `Share ${a} into groups of ${b}. How many groups?`, pic: withTip('div', a, b, <Groups groups={a / b} each={b} />) };
  if (kind === 'div') {
    // A first step that doesn't give the answer away.
    const q = a / b;
    let tens = Math.floor(q / 10) * 10;
    if (tens === q) tens = q % 20 === 0 ? q / 2 : tens - 10;
    return {
      say: `How many ${b}s fit in ${a}? Try ${b} times ${tens || 10} first, then count on.`,
      pic: withTip('div', a, b, (
        <div className="sh-area">
          <span className="sh-area-part">
            <b>
              {b} × {tens || 10} = {b * (tens || 10)}
            </b>
          </span>
          <span className="sh-area-part">
            <b>then {b} × ?</b>
          </span>
        </div>
      )),
    };
  }
  return null;
}
