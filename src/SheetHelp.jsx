// Picture help for a Daily Math question: the question drawn as something to
// count (never the answer), the way Singapore math shows it. Small adding
// and taking away: dots in ten frames; times: groups; dividing: sharing into
// groups; bigger numbers: base-ten blocks (hundreds, tens, ones).

import { useRef, useState } from 'react';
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

// Base-ten blocks you move by hand, on a Hundreds | Tens | Ones mat.
// Adding: drag each block of both numbers into its column (a ten goes with
// the tens); 10 ones? Bundle them into a ten (and 10 tens into a hundred).
// Taking away: drag the blocks to take away into the bin; not enough ones?
// Tap a ten to break it into 10 ones. Then the child counts what's on the
// mat: the answer is never shown.
const PLACE = { h: 'Hundreds', t: 'Tens', o: 'Ones' };
const SIZE = { h: 100, t: 10, o: 1 };
const split = (n) => ({ h: Math.floor(n / 100), t: Math.floor((n % 100) / 10), o: n % 10 });
let blockId = 0;
const makeBlocks = (n, from, at) =>
  ['h', 't', 'o'].flatMap((type) => Array.from({ length: split(n)[type] }, () => ({ id: ++blockId, type, from, at })));

function Block({ b, onDrop, onTap }) {
  const ref = useRef(null);
  const drag = useRef(null);
  function down(e) {
    e.preventDefault();
    ref.current.setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, moved: false };
    ref.current.classList.add('pv-drag');
  }
  function move(e) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true;
    ref.current.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  function up(e) {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    ref.current.style.transform = '';
    ref.current.classList.remove('pv-drag');
    if (!d.moved) {
      onTap?.(b);
      return;
    }
    // The block is see-through to the pointer while dragged: what's under the finger?
    const zone = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-zone]');
    onDrop(b, zone ? zone.getAttribute('data-zone') : null);
  }
  return (
    <span
      ref={ref}
      className={`pv-b pv-${b.type} pv-from-${b.from}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      role="button"
      aria-label={`${PLACE[b.type].toLowerCase().replace(/s$/, '')} block`}
    />
  );
}

function BlockMat({ kind, a, b }) {
  const [blocks, setBlocks] = useState(() => (kind === 'add' ? [...makeBlocks(a, 'a', 'tray'), ...makeBlocks(b, 'b', 'tray')] : makeBlocks(a, 'a', 'mat')));
  const need = split(b); // taking away: how many of each to take
  const [taken, setTaken] = useState({ h: 0, t: 0, o: 0 });
  const on = (type) => blocks.filter((x) => x.at === 'mat' && x.type === type);
  const inTray = blocks.filter((x) => x.at === 'tray');
  const word = (type, n) => `${n} ${PLACE[type].toLowerCase().replace(/s$/, n === 1 ? '' : 's')}`;
  const left = { h: need.h - taken.h, t: need.t - taken.t, o: need.o - taken.o };
  const subDone = kind === 'sub' && !left.h && !left.t && !left.o;
  const addDone = kind === 'add' && !inTray.length && on('o').length < 10 && on('t').length < 10;

  function drop(blk, zone) {
    if (kind === 'add') {
      if (blk.at !== 'tray' || !zone || zone === 'bin') return;
      if (zone !== blk.type) {
        speak(`That's ${blk.type === 'o' ? 'a one' : blk.type === 't' ? 'a ten' : 'a hundred'}. Put it with the ${PLACE[blk.type].toLowerCase()}!`);
        return;
      }
      playStickerPick();
      const next = blocks.map((x) => (x.id === blk.id ? { ...x, at: 'mat' } : x));
      setBlocks(next);
      const n = next.filter((x) => x.at === 'mat' && x.type === blk.type).length;
      if (!next.some((x) => x.at === 'tray')) {
        const o = next.filter((x) => x.at === 'mat' && x.type === 'o').length;
        const t = next.filter((x) => x.at === 'mat' && x.type === 't').length;
        speak(o >= 10 ? `${o} ones! Ten ones make a ten. Tap Make a ten!` : t >= 10 ? 'Ten tens make a hundred. Tap Make a hundred!' : 'All together! Now count the tens and the ones.');
      } else speak(String(n));
      return;
    }
    // Taking away: blocks go from the mat to the bin.
    if (blk.at !== 'mat' || zone !== 'bin') return;
    if (left[blk.type] <= 0) {
      speak(need[blk.type] ? `You already took away ${word(blk.type, need[blk.type])}.` : `Take away ${b}: you don't need to take any ${PLACE[blk.type].toLowerCase()}.`);
      return;
    }
    playStickerPick();
    setBlocks(blocks.map((x) => (x.id === blk.id ? { ...x, at: 'gone' } : x)));
    const nt = { ...taken, [blk.type]: taken[blk.type] + 1 };
    setTaken(nt);
    const still = need.h - nt.h + need.t - nt.t + need.o - nt.o;
    speak(still ? String(nt[blk.type]) : `You took away ${b}! Now count what's left: the tens and the ones.`);
  }
  // Taking away: tap a ten (or a hundred) to break it up.
  function tap(blk) {
    if (kind === 'add') {
      speak(blk.at === 'tray' ? `Drag me to the ${PLACE[blk.type].toLowerCase()}!` : PLACE[blk.type].replace(/s$/, ''));
      return;
    }
    if (blk.at !== 'mat') return;
    if (blk.type === 'o') {
      speak('One. Drag it to the bin to take it away.');
      return;
    }
    const smaller = blk.type === 'h' ? 't' : 'o';
    playStickerPick();
    setBlocks([...blocks.filter((x) => x.id !== blk.id), ...Array.from({ length: 10 }, () => ({ id: ++blockId, type: smaller, from: 'x', at: 'mat' }))]);
    speak(blk.type === 'h' ? 'One hundred is ten tens!' : 'One ten is ten ones!');
  }
  // Adding: bundle 10 ones into a ten (10 tens into a hundred).
  function bundle(type) {
    const bigger = type === 'o' ? 't' : 'h';
    const ten = on(type).slice(0, 10).map((x) => x.id);
    playStickerPick();
    setBlocks([...blocks.filter((x) => !ten.includes(x.id)), { id: ++blockId, type: bigger, from: 'x', at: 'mat' }]);
    speak(type === 'o' ? 'Ten ones make one ten!' : 'Ten tens make one hundred!');
  }
  const cols = ['h', 't', 'o'].filter((type) => type !== 'h' || a >= 100 || b >= 100 || a + (kind === 'add' ? b : 0) >= 100);
  const needSay = ['h', 't', 'o'].filter((t) => left[t] > 0).map((t) => word(t, left[t]));
  return (
    <div className="pv">
      {kind === 'add' && inTray.length > 0 && (
        <div className="pv-trays">
          {['a', 'b'].map((from) => (
            <div key={from} className={`pv-tray pv-tray-${from}`}>
              <b>{from === 'a' ? a : b}</b>
              <div className="pv-tray-blocks">
                {inTray
                  .filter((x) => x.from === from)
                  .map((x) => (
                    <Block key={x.id} b={x} onDrop={drop} onTap={tap} />
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {kind === 'sub' && (
        <div className={`pv-bin${subDone ? ' pv-bin-done' : ''}`} data-zone="bin">
          {subDone ? 'All taken away!' : `Take away: drag ${needSay.join(' and ')} here`}
        </div>
      )}
      <div className="pv-mat" style={{ gridTemplateColumns: `repeat(${cols.length}, 1fr)` }}>
        {cols.map((type) => (
          <div key={type} className={`pv-col pv-col-${type}`} data-zone={type}>
            <span className="pv-col-name">{PLACE[type]}</span>
            <div className="pv-col-blocks">
              {on(type).map((x) => (
                <Block key={x.id} b={x} onDrop={drop} onTap={tap} />
              ))}
            </div>
            {kind === 'add' && type !== 'h' && on(type).length >= 10 && (
              <button type="button" className="pv-bundle" onClick={() => bundle(type)}>
                Make a {type === 'o' ? 'ten' : 'hundred'}
              </button>
            )}
          </div>
        ))}
      </div>
      <small className="sh-build-how">
        {kind === 'add'
          ? addDone
            ? 'All together! Count the tens and the ones.'
            : inTray.length
              ? 'Drag each block to its place: tens with the tens, ones with the ones.'
              : 'Ten ones make a ten: tap Make a ten!'
          : subDone
            ? "Now count what's left!"
            : left.o > on('o').length || left.t > on('t').length
              ? `Not enough ${left.o > on('o').length ? 'ones' : 'tens'}? Tap a ${left.o > on('o').length ? 'ten' : 'hundred'} to break it up!`
              : 'Drag blocks into the take-away box.'}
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
      say: `Drag the blocks of ${a} and ${b} onto the mat: tens with the tens, ones with the ones. Ten ones? Make a ten! Then count.`,
      pic: <BlockMat key={text} kind="add" a={a} b={b} />,
    };
  if (kind === 'sub' && a > 10 && a <= 999)
    return {
      say: `${a} is on the mat. Drag ${b} away into the take-away box. Not enough ones? Tap a ten to break it into 10 ones!`,
      pic: <BlockMat key={text} kind="sub" a={a} b={b} />,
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
