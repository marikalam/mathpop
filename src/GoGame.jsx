import { useEffect, useRef, useState } from 'react';
import Pip from './Pip.jsx';
import { playCorrectChime, playIncorrectBuzz, playStickerPick, playStickerStick, speak } from './sound.js';
import { PuzzleTop, useSkill } from './puzzleKit.jsx';
import { HowTo, ModeHeader, howtoSeen } from './BoardHelp.jsx';
import { HelpBar } from './BoardGames.jsx';

// Go against Pip. You are black and go first; put a stone where the lines
// cross. A group of stones with no empty point next to it is captured.
// You can't play a stone that would have no space at once (unless it
// captures), or remake the board from one move ago. When you both pass,
// each side counts its stones plus the empty spaces only it surrounds.
// Small board (7×7) at the first levels, then 9×9 with Pip getting a few
// points for going second. Pip gets a little smarter with each win.

const nbrs = (n, i) => {
  const r = Math.floor(i / n);
  const c = i % n;
  const out = [];
  if (r > 0) out.push(i - n);
  if (r < n - 1) out.push(i + n);
  if (c > 0) out.push(i - 1);
  if (c < n - 1) out.push(i + 1);
  return out;
};
// The group a stone belongs to, and its empty neighbours (liberties).
export function groupAt(b, n, i) {
  const me = b[i];
  const stones = [i];
  const seen = new Set(stones);
  const libs = new Set();
  for (let k = 0; k < stones.length; k++) {
    for (const j of nbrs(n, stones[k])) {
      if (!b[j]) libs.add(j);
      else if (b[j] === me && !seen.has(j)) {
        seen.add(j);
        stones.push(j);
      }
    }
  }
  return { stones, libs };
}
const other = (s) => (s === 'b' ? 'w' : 'b');
// Plays a stone; null if it isn't allowed. { board, caps: [captured] }.
export function goPlay(b, n, i, side, prev) {
  if (b[i]) return null;
  const nb = b.slice();
  nb[i] = side;
  const caps = [];
  for (const j of nbrs(n, i)) {
    if (nb[j] === other(side)) {
      const g = groupAt(nb, n, j);
      if (!g.libs.size) for (const s of g.stones) if (nb[s]) {
        nb[s] = null;
        caps.push(s);
      }
    }
  }
  if (!groupAt(nb, n, i).libs.size) return null; // no space: not allowed
  if (prev && caps.length && nb.join() === prev.join()) return null; // ko
  return { board: nb, caps };
}
// Stones on the board plus empty areas only one side surrounds.
export function goCount(b, n) {
  const score = { b: 0, w: 0 };
  const seen = new Set();
  b.forEach((x, i) => {
    if (x) score[x]++;
    else if (!seen.has(i)) {
      const area = [i];
      seen.add(i);
      const touch = new Set();
      for (let k = 0; k < area.length; k++) {
        for (const j of nbrs(n, area[k])) {
          if (b[j]) touch.add(b[j]);
          else if (!seen.has(j)) {
            seen.add(j);
            area.push(j);
          }
        }
      }
      if (touch.size === 1) score[[...touch][0]] += area.length;
    }
  });
  return score;
}
// Pip's (or the hint's) idea of a move: a number, and why.
function judge(b, n, i, side, prev) {
  const res = goPlay(b, n, i, side, prev);
  if (!res) return null;
  const nb = res.board;
  const foe = other(side);
  const near = nbrs(n, i);
  // Filling your own eye wastes a move and can lose the group.
  if (near.every((j) => b[j] === side) && !res.caps.length) {
    const safe = near.every((j) => groupAt(b, n, j).libs.size > 1);
    if (safe) return null;
  }
  let v = 0;
  let why = 'grow';
  if (res.caps.length) {
    v += 30 + res.caps.length * 12;
    why = 'capture';
  }
  // Saving our group that had only one space left.
  for (const j of near) {
    if (b[j] === side && groupAt(b, n, j).libs.size === 1) {
      const after = groupAt(nb, n, i).libs.size;
      if (after >= 2) {
        v += 20 + groupAt(b, n, j).stones.length * 6;
        if (why === 'grow') why = 'save';
      }
    }
  }
  // Leaving the foe one space left (atari).
  for (const j of near) {
    if (nb[j] === foe) {
      const g = groupAt(nb, n, j);
      if (g.libs.size === 1) {
        v += 8 + g.stones.length * 3;
        if (why === 'grow') why = 'atari';
      } else if (g.libs.size === 2) v += 2;
    }
  }
  const mine = groupAt(nb, n, i);
  if (mine.libs.size === 1 && !res.caps.length) v -= 25 + mine.stones.length * 6; // walking into a capture
  else v += Math.min(mine.libs.size, 4);
  // Early on: the 3rd/4th lines; edges are weak.
  const r = Math.floor(i / n);
  const c = i % n;
  const edge = Math.min(r, c, n - 1 - r, n - 1 - c);
  v += edge === 0 ? -3 : edge === 1 ? 0 : 1.5;
  // Claiming space: how the count changes.
  const before = goCount(b, n);
  const after = goCount(nb, n);
  v += (after[side] - before[side]) * 0.6 - (after[foe] - before[foe]) * 0.6;
  // Next to stones (own or foe) matters more than empty corners late on.
  if (near.some((j) => b[j])) v += 1;
  return { i, v, why, res };
}
export function bestMove(b, n, side, prev, noise = 0) {
  let best = null;
  for (let i = 0; i < b.length; i++) {
    if (b[i]) continue;
    const m = judge(b, n, i, side, prev);
    if (!m) continue;
    const v = m.v + (noise ? (Math.random() - 0.5) * noise : 0);
    if (!best || v > best.score) best = { ...m, score: v };
  }
  return best;
}
const WHY = {
  capture: (k) => `Put it here: you capture ${k} of Pip’s ${k === 1 ? 'stone' : 'stones'}!`,
  save: () => 'Your stones have only one space left. Put one here to give them more room!',
  atari: () => 'Put it here: Pip’s stones will have only one space left. Next you can capture them!',
  grow: () => 'Put it here to claim more space for your side.',
};

const NOISE = [40, 22, 12, 6, 2.5, 0.5];

export default function GoGame({ onEnd, playerId }) {
  const [level, record] = useSkill(playerId, 'go');
  // Set at the start: the level goes up at the end of a win.
  const [{ n, komi }] = useState(() => (level <= 2 ? { n: 7, komi: 0 } : { n: 9, komi: 3.5 }));
  const [b, setB] = useState(() => Array(n * n).fill(null));
  const [prev, setPrev] = useState(null);
  const [past, setPast] = useState([]);
  const [caps, setCaps] = useState({ b: 0, w: 0 });
  const [phase, setPhase] = useState('you');
  const [last, setLast] = useState(null);
  const [hint, setHint] = useState(null);
  const [note, setNote] = useState(null);
  const [result, setResult] = useState(null);
  const [howto, setHowto] = useState(() => !howtoSeen('go'));
  const timers = useRef([]);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (howtoSeen('go')) speak('You’re black. Put a stone where the lines cross. Surround Pip’s stones to capture them!');
  }, []);

  function finish(board) {
    setPhase('over');
    const s = goCount(board, n);
    const me = s.b;
    const pip = s.w + komi;
    const extra = komi ? ` (Pip gets ${komi} for going second)` : '';
    if (me > pip) {
      playStickerStick();
      const { lv } = record(1);
      setResult(`You win, ${me} to ${pip}${extra}! Pip plays a little harder now: level ${lv}.`);
      speak(`You win, ${me} to ${pip}!`);
      later(() => onEnd(3), 3200);
    } else if (me < pip) {
      const { lv } = record(-1);
      setResult(`Pip wins, ${pip} to ${me}${extra}.${lv < level ? ' Pip will go a bit easier next game.' : ''}`);
      speak(`Pip wins, ${pip} to ${me}. Try again!`);
      later(() => onEnd(0), 3200);
    } else {
      record(0);
      setResult(`A tie, ${me} to ${pip}!`);
      later(() => onEnd(1), 3200);
    }
  }
  // Pip's move; youPassed: Pip passes too unless it has something worth doing.
  function pipTurn(board, before, youPassed) {
    setPhase('pip');
    later(() => {
      const m = bestMove(board, n, 'w', before, NOISE[Math.min(5, level - 1)]);
      const worth = m && (m.v > (youPassed ? 4 : -2));
      if (!worth) {
        if (youPassed) {
          setNote('Pip passes too. Let’s count!');
          speak('Pip passes too. Let’s count!');
          finish(board);
        } else {
          setNote('Pip passes. Play on, or tap Pass to finish and count.');
          speak('Pip passes.');
          setPhase('you');
        }
        return;
      }
      playStickerPick();
      setPrev(board);
      setB(m.res.board);
      setLast(m.i);
      if (m.res.caps.length) {
        setCaps((c) => ({ ...c, w: c.w + m.res.caps.length }));
        setNote(`Pip captured ${m.res.caps.length}! Keep your stones joined up, with spaces around them.`);
      } else setNote(null);
      setPhase('you');
    }, 650);
  }
  function tap(i) {
    if (phase !== 'you' || b[i]) return;
    const res = goPlay(b, n, i, 'b', prev);
    if (!res) {
      playIncorrectBuzz();
      setNote('You can’t play there: that stone would have no space (or it remakes the last board). Try another spot.');
      return;
    }
    playCorrectChime();
    setPast((list) => [...list, { b, prev, caps }]);
    setHint(null);
    setPrev(b);
    setB(res.board);
    setLast(i);
    if (res.caps.length) {
      setCaps((c) => ({ ...c, b: c.b + res.caps.length }));
      speak(res.caps.length === 1 ? 'You captured 1!' : `You captured ${res.caps.length}!`);
    }
    setNote(null);
    pipTurn(res.board, b, false);
  }
  function pass() {
    if (phase !== 'you') return;
    setHint(null);
    pipTurn(b, prev, true);
  }
  function help() {
    if (phase !== 'you') return;
    const m = bestMove(b, n, 'b', prev, 0);
    if (!m) {
      setNote('No good moves left. Tap Pass to finish and count!');
      return;
    }
    setHint(m.i);
    const say = WHY[m.why](m.res.caps.length);
    setNote(say);
    speak(say);
  }
  function takeBack() {
    if (phase !== 'you' || !past.length) return;
    const p = past[past.length - 1];
    playStickerPick();
    setB(p.b);
    setPrev(p.prev);
    setCaps(p.caps);
    setPast(past.slice(0, -1));
    setLast(null);
    setHint(null);
    setNote('Taken back! Try another spot.');
  }
  const live = goCount(b, n);
  const pts = (k) => ((k + 0.5) / n) * 100;
  return (
    <div className="game game-pz">
      <ModeHeader mode="go" game="go" />
      <PuzzleTop level={level} score={`${live.b} vs ${live.w + komi}`} label="points" />
      <p className="game-ask bg-turn">
        {phase === 'over' ? (
          result
        ) : phase === 'pip' ? (
          <>
            <Pip size={26} /> Pip is thinking…
          </>
        ) : (
          note || 'Your turn: tap where the lines cross'
        )}
      </p>
      <div className="go-board" style={{ '--n': n }}>
        <svg className="go-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {Array.from({ length: n }, (_, k) => (
            <g key={k}>
              <line x1={pts(0)} x2={pts(n - 1)} y1={pts(k)} y2={pts(k)} />
              <line y1={pts(0)} y2={pts(n - 1)} x1={pts(k)} x2={pts(k)} />
            </g>
          ))}
        </svg>
        <div className="go-pts">
          {b.map((x, i) => (
            <button key={i} type="button" className={`go-pt${hint === i ? ' go-hint' : ''}`} onClick={() => tap(i)} aria-label={x ? (x === 'b' ? 'black stone' : 'white stone') : `empty, row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}`}>
              {x && <i className={`go-stone go-${x}${last === i ? ' go-last' : ''}`} />}
            </button>
          ))}
        </div>
      </div>
      <p className="go-caps">
        You captured <b>{caps.b}</b> · Pip captured <b>{caps.w}</b>
      </p>
      <HelpBar
        onHelp={help}
        onBack={takeBack}
        canBack={phase === 'you' && past.length > 0}
        canHelp={phase === 'you'}
        onHowTo={() => setHowto(true)}
        extra={
          <button type="button" className="bakery-btn go-pass" onClick={pass} disabled={phase !== 'you'}>
            Pass
          </button>
        }
      />
      {howto && <HowTo game="go" onDone={() => setHowto(false)} />}
    </div>
  );
}
