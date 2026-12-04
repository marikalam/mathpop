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
const split = (n) => ({ h: Math.floor(n / 100), t: Math.floor((n % 100) / 10), o: n % 10 });

function Stick({ n = 10, color, onTap, label, dim, slots = 10 }) {
  return (
    <button type="button" className={`ck-stick${dim ? ' ck-dim' : ''}`} onClick={onTap} aria-label={label} disabled={!onTap}>
      {Array.from({ length: slots }, (_, k) => (
        <i key={k} className={k < n ? 'ck-cube' : 'ck-slot'} style={k < n ? { '--c': color } : undefined} />
      ))}
    </button>
  );
}
function Flat({ onTap, label, dim }) {
  return (
    <button type="button" className={`ck-flat${dim ? ' ck-dim' : ''}`} onClick={onTap} aria-label={label} disabled={!onTap}>
      {CUBE_COLORS.map((c) => (
        <i key={c} style={{ '--c': c }} />
      ))}
    </button>
  );
}

function CubeMat({ kind, a, b }) {
  const A = split(a);
  const B = split(b);
  // Here: hundreds, tens and loose ones on the mat. Adding: B's are waiting
  // to be brought over. Taking away: how many of each are taken.
  const [mat, setMat] = useState({ h: A.h, t: A.t, o: A.o });
  const [wait, setWait] = useState(kind === 'add' ? { h: B.h, t: B.t, o: B.o } : { h: 0, t: 0, o: 0 });
  const [took, setTook] = useState({ h: 0, t: 0, o: 0 });
  const need = kind === 'sub' ? { h: B.h - took.h, t: B.t - took.t, o: B.o - took.o } : null;
  const done = kind === 'add' ? !wait.h && !wait.t && !wait.o : !need.h && !need.t && !need.o;
  const ding = () => {
    playCorrectChime();
  };

  // Adding: bring one cube / one ten / one hundred over.
  function bring(type) {
    playStickerPick();
    const m = { ...mat };
    const w = { ...wait, [type]: wait[type] - 1 };
    m[type] += 1;
    let said = '';
    if (m.o === 10) {
      m.o = 0;
      m.t += 1;
      ding();
      said = 'Ten! The cubes make a new ten.';
    } else if (type === 'o') said = String(m.o);
    if (m.t === 10) {
      m.t = 0;
      m.h += 1;
      ding();
      said = 'Ten tens make a hundred!';
    } else if (type === 't' && !said) said = `${m.t} ${m.t === 1 ? 'ten' : 'tens'}`;
    if (type === 'h') said = `${m.h} ${m.h === 1 ? 'hundred' : 'hundreds'}`;
    setMat(m);
    setWait(w);
    if (!w.h && !w.t && !w.o) said += ' All together! Now count the tens and the ones.';
    speak(said);
  }
  // Taking away: tap a cube, a ten or a hundred.
  function take(type) {
    const m = { ...mat };
    if (type === 'o') {
      if (need.o <= 0) return speak('You took away all the ones you need.');
      m.o -= 1;
      setTook({ ...took, o: took.o + 1 });
      playStickerPick();
      setMat(m);
      return speak(need.o - 1 ? String(took.o + 1) : need.t || need.h ? 'Ones done! Now the tens.' : "All taken away! Now count what's left.");
    }
    if (type === 't') {
      // Not enough loose ones: the ten breaks into 10 ones.
      if (need.o > m.o) {
        m.t -= 1;
        m.o += 10;
        playStickerPick();
        setMat(m);
        return speak('Snap! The ten breaks into 10 ones.');
      }
      if (need.t <= 0) return speak(need.o ? 'Take away the ones first.' : 'You took away all the tens you need.');
      m.t -= 1;
      setTook({ ...took, t: took.t + 1 });
      playStickerPick();
      setMat(m);
      return speak(need.t - 1 ? `${took.t + 1} ${took.t + 1 === 1 ? 'ten' : 'tens'}` : need.h || need.o ? 'Tens done!' : "All taken away! Now count what's left.");
    }
    if (need.t > m.t || (need.o > m.o && !m.t)) {
      m.h -= 1;
      m.t += 10;
      playStickerPick();
      setMat(m);
      return speak('The hundred breaks into 10 tens!');
    }
    if (need.h <= 0) return speak('You took away all the hundreds you need.');
    m.h -= 1;
    setTook({ ...took, h: took.h + 1 });
    playStickerPick();
    setMat(m);
    speak(need.h - 1 ? `${took.h + 1} ${took.h + 1 === 1 ? 'hundred' : 'hundreds'}` : 'Hundreds done!');
  }
  const tap = kind === 'add' ? null : take;
  // The mat: hundreds, the tens (each its own color), and the stick being
  // built from the loose ones (the next color, with empty spots to 10).
  const nextColor = colorOf(mat.h * 10 + mat.t);
  return (
    <div className="ck">
      {kind === 'add' && !done && (
        <div className="ck-wait">
          <b>{b}</b>
          <div className="ck-row">
            {Array.from({ length: wait.h }, (_, k) => (
              <Flat key={`h${k}`} dim onTap={() => bring('h')} label="Bring a hundred" />
            ))}
            {Array.from({ length: wait.t }, (_, k) => (
              <Stick key={`t${k}`} color="#cbd5e1" dim onTap={() => bring('t')} label="Bring a ten" />
            ))}
            <span className="ck-loose">
              {Array.from({ length: wait.o }, (_, k) => (
                <button key={`o${k}`} type="button" className="ck-cube ck-one" style={{ '--c': '#cbd5e1' }} onClick={() => bring('o')} aria-label="Bring a one" />
              ))}
            </span>
          </div>
          <small>Tap to bring them over</small>
        </div>
      )}
      <div className="ck-mat">
        <div className="ck-row">
          {Array.from({ length: mat.h }, (_, k) => (
            <Flat key={`h${k}`} onTap={tap && (() => take('h'))} label="A hundred" />
          ))}
          {Array.from({ length: mat.t }, (_, k) => (
            <Stick key={`t${k}`} color={colorOf(mat.h * 10 + k)} onTap={tap && (() => take('t'))} label="A ten" />
          ))}
          {(mat.o > 0 || kind === 'add') && (
            <Stick
              n={mat.o}
              color={nextColor}
              onTap={kind === 'sub' && mat.o > 0 ? () => take('o') : null}
              label={kind === 'sub' ? 'Take away a one' : 'The ones'}
            />
          )}
        </div>
        <div className="ck-counts">
          {(a >= 100 || b >= 100) && <span>Hundreds</span>}
          <span>Tens</span>
          <span>Ones</span>
        </div>
      </div>
      {kind === 'sub' && (
        <div className={`ck-took${done ? ' ck-took-done' : ''}`}>
          {done
            ? 'All taken away!'
            : `Tap to take away ${[need.h && `${need.h} hundred${need.h > 1 ? 's' : ''}`, need.t && `${need.t} ten${need.t > 1 ? 's' : ''}`, need.o && `${need.o} one${need.o > 1 ? 's' : ''}`].filter(Boolean).join(', ')}`}
        </div>
      )}
      <small className="sh-build-how">
        {kind === 'add'
          ? done
            ? 'All together! Count the tens and the ones.'
            : 'Tap the grey cubes to snap them on. 10 cubes make a ten!'
          : done
            ? "Now count what's left!"
            : need.o > mat.o
              ? 'Not enough ones? Tap a ten to break it into 10 ones!'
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

// The picture and what Pip says (the "say" is read out when Help is tapped).
export function helpFor(text) {
  const p = parseQ(text);
  if (!p) return null;
  const { kind, a, b, c } = p;
  if (kind === 'next') return { say: `Count up: ${a}, then what comes next?`, pic: <Strip cells={[a - 1 >= 0 ? a - 1 : '', a, '?']} /> };
  if (kind === 'before') return { say: `Count back: what comes just before ${a}?`, pic: <Strip cells={['?', a, a + 1]} /> };
  if (kind === 'missing' && c <= 20)
    return { say: `${a} is in the frame. Tap the empty boxes to fill it up to ${c}. How many did you add?`, pic: <BuildFrames kind="missing" a={a} c={c} /> };
  if (kind === 'add' && a + b > 10 && a + b <= 999)
    return {
      say: `${a} is on the mat. Tap ${b}'s cubes to snap them on. Ten cubes make a ten! Then count the tens and the ones.`,
      pic: <CubeMat key={text} kind="add" a={a} b={b} />,
    };
  if (kind === 'sub' && a > 10 && a <= 999)
    return {
      say: `${a} is on the mat. Tap cubes to take ${b} away. Not enough ones? Tap a ten to break it into 10 ones!`,
      pic: <CubeMat key={text} kind="sub" a={a} b={b} />,
    };
  if (kind === 'add' && a + b <= 20)
    return { say: `${a} is in the frame. Think in groups: tap the empty boxes to add ${b} more. Fill up the ten first!`, pic: <BuildFrames kind="add" a={a} b={b} /> };
  if (kind === 'sub' && a <= 20)
    return { say: `Start with ${a}. Tap ${b} dots to take them away. How many are left?`, pic: <BuildFrames kind="sub" a={a} b={b} /> };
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
