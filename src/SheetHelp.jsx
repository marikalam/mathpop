// Picture help for a Daily Math question: the question drawn as something to
// count (never the answer), the way Singapore math shows it. Small adding
// and taking away: dots in ten frames; times: groups; dividing: sharing into
// groups; bigger numbers: base-ten blocks (hundreds, tens, ones).

import { useState } from 'react';
import { playStickerPick, speak } from './sound.js';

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
// Base-ten blocks for a number up to 999: squares (100), rods (10), cubes (1).
function Blocks({ n, tone = 'a' }) {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const o = n % 10;
  return (
    <div className={`sh-blocks sh-tone-${tone}`}>
      <b className="sh-blocks-n">{n}</b>
      <div className="sh-blocks-row">
        {Array.from({ length: h }, (_, k) => (
          <span key={`h${k}`} className="sh-hundred" />
        ))}
        {Array.from({ length: t }, (_, k) => (
          <span key={`t${k}`} className="sh-ten" />
        ))}
        <span className="sh-ones">
          {Array.from({ length: o }, (_, k) => (
            <span key={`o${k}`} className="sh-one" />
          ))}
        </span>
      </div>
      <small>
        {h ? `${h} hundred${h === 1 ? '' : 's'}, ` : ''}
        {t} ten{t === 1 ? '' : 's'}, {o} one{o === 1 ? '' : 's'}
      </small>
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

// The picture and what Pip says (the "say" is read out when Help is tapped).
export function helpFor(text) {
  const p = parseQ(text);
  if (!p) return null;
  const { kind, a, b, c } = p;
  if (kind === 'next') return { say: `Count up: ${a}, then what comes next?`, pic: <Strip cells={[a - 1 >= 0 ? a - 1 : '', a, '?']} /> };
  if (kind === 'before') return { say: `Count back: what comes just before ${a}?`, pic: <Strip cells={['?', a, a + 1]} /> };
  if (kind === 'missing' && c <= 20)
    return { say: `${a} is in the frame. Tap the empty boxes to fill it up to ${c}. How many did you add?`, pic: <BuildFrames kind="missing" a={a} c={c} /> };
  if (kind === 'add' && a + b <= 20)
    return { say: `${a} is in the frame. Think in groups: tap the empty boxes to add ${b} more. Fill up the ten first!`, pic: <BuildFrames kind="add" a={a} b={b} /> };
  if (kind === 'sub' && a <= 20)
    return { say: `Start with ${a}. Tap ${b} dots to take them away. How many are left?`, pic: <BuildFrames kind="sub" a={a} b={b} /> };
  if (kind === 'add' && a + b <= 999)
    return {
      say: `Put the blocks together. Add the ${a + b >= 100 ? 'hundreds, then the ' : ''}tens, then the ones. Ten ones make a new ten!`,
      pic: (
        <div className="sh-pair">
          <Blocks n={a} />
          <b className="sh-op">+</b>
          <Blocks n={b} tone="b" />
        </div>
      ),
    };
  if (kind === 'sub' && a <= 999)
    return {
      say: `Start with ${a}. Take away ${b}: first the ones, then the tens. Not enough ones? Trade a ten for 10 ones!`,
      pic: (
        <div className="sh-pair">
          <Blocks n={a} />
          <b className="sh-op">−</b>
          <b className="sh-take">take away {b}</b>
        </div>
      ),
    };
  if (kind === 'mul' && a <= 10 && b <= 10) {
    // a × b: a groups of b. Count by b's.
    // Count by b's, stopping before the answer.
    const by = Array.from({ length: Math.min(a - 1, 3) }, (_, k) => b * (k + 1)).join(', ');
    return { say: `${a} ${a === 1 ? 'group' : 'groups'} of ${b}.${by ? ` Count by ${b}s: ${by}, and keep going!` : ' Count them!'}`, pic: <Groups groups={a} each={b} /> };
  }
  if (kind === 'mul' && b <= 9) {
    // Two- or three-digit × one digit: break the big number into place values.
    const parts = String(a)
      .split('')
      .map((d, k, all) => Number(d) * 10 ** (all.length - 1 - k))
      .filter(Boolean);
    return {
      say: `Break ${a} into ${parts.join(' and ')}. Times each part by ${b}, then add them up.`,
      pic: (
        <div className="sh-area">
          {parts.map((x) => (
            <span key={x} className="sh-area-part" style={{ flex: Math.max(1, Math.log10(x + 1)) }}>
              <b>
                {x} × {b}
              </b>
            </span>
          ))}
        </div>
      ),
    };
  }
  if (kind === 'mul')
    return {
      say: `Break ${b} into ${Math.floor(b / 10) * 10} and ${b % 10}. Times ${a} by each part, then add them up.`,
      pic: (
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
      ),
    };
  if (kind === 'factor' && c <= 90) return { say: `How many groups of ${b} make ${c}? Count the groups.`, pic: <Groups groups={c / b} each={b} empty /> };
  if (kind === 'div' && a <= 100) return { say: `Share ${a} into groups of ${b}. How many groups?`, pic: <Groups groups={a / b} each={b} /> };
  if (kind === 'div') {
    // A first step that doesn't give the answer away.
    const q = a / b;
    let tens = Math.floor(q / 10) * 10;
    if (tens === q) tens = q % 20 === 0 ? q / 2 : tens - 10;
    return {
      say: `How many ${b}s fit in ${a}? Try ${b} times ${tens || 10} first, then count on.`,
      pic: (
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
      ),
    };
  }
  return null;
}
