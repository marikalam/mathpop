import { useEffect, useRef, useState } from 'react';
import Pip from './Pip.jsx';
import { playCorrectChime, playIncorrectBuzz, playStickerPick, playStickerStick, speak } from './sound.js';
import { PuzzleTop, useSkill } from './puzzleKit.jsx';
import { HowTo, ModeHeader, howtoSeen } from './BoardHelp.jsx';
import { HelpBar } from './BoardGames.jsx';

// Chinese Checkers against Pip, on the star board. Your blue marbles start
// in the bottom point and Pip's red ones in the top point; the first to
// move all its marbles into the other point wins. A move is one step to an
// empty hole next door, or jumps over one marble (anyone's) into the empty
// hole just behind it, as many jumps in a row as you like.
// Small star (6 marbles each) at levels 1-2, then the full star (10 each).

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, -1],
  [-1, 1],
];
// The star with points of size n, in hex coordinates (q, r); r grows down.
export function makeBoard(n) {
  const cells = [];
  for (let q = -2 * n; q <= 2 * n; q++) {
    for (let r = -2 * n; r <= 2 * n; r++) {
      const s = -q - r;
      const down = q <= n && r <= n && s <= n;
      const up = q >= -n && r >= -n && s >= -n;
      if (down || up) cells.push([q, r]);
    }
  }
  const index = new Map(cells.map(([q, r], i) => [`${q},${r}`, i]));
  const at = (q, r) => index.get(`${q},${r}`);
  const nb = cells.map(([q, r]) => DIRS.map(([dq, dr]) => [at(q + dq, r + dr), at(q + 2 * dq, r + 2 * dr)]));
  const you = []; // bottom point: your start, Pip's goal
  const pip = []; // top point: Pip's start, your goal
  cells.forEach(([, r], i) => {
    if (r > n) you.push(i);
    if (r < -n) pip.push(i);
  });
  return { n, cells, nb, you, pip };
}
export function startPos(B) {
  const b = Array(B.cells.length).fill(null);
  B.you.forEach((i) => (b[i] = 'y'));
  B.pip.forEach((i) => (b[i] = 'p'));
  return b;
}
// Every hole a marble can reach: steps, and chains of jumps.
export function movesFrom(B, board, from) {
  const out = new Map();
  const b = board.slice();
  b[from] = null; // the marble is lifted while it hops
  for (const [step] of B.nb[from]) if (step !== undefined && !b[step]) out.set(step, [from, step]);
  const seen = new Set([from]);
  const queue = [[from]];
  while (queue.length) {
    const path = queue.shift();
    const here = path[path.length - 1];
    for (const [over, land] of B.nb[here]) {
      if (over === undefined || land === undefined || !b[over] || b[land] || seen.has(land) || land === from) continue;
      seen.add(land);
      const p = [...path, land];
      if (!out.has(land) || out.get(land).length > p.length) out.set(land, p);
      queue.push(p);
    }
  }
  return out;
}
const hexDist = ([q1, r1], [q2, r2]) => (Math.abs(q1 - q2) + Math.abs(r1 - r2) + Math.abs(q1 + r1 - q2 - r2)) / 2;
// How far a side still has to go: each marble's distance to the far tip.
function farTip(B, side) {
  const n = B.n;
  return side === 'y' ? [n, -2 * n] : [-n, 2 * n];
}
export function distLeft(B, b, side) {
  const tip = farTip(B, side);
  let d = 0;
  b.forEach((x, i) => {
    if (x === side) d += hexDist(B.cells[i], tip);
  });
  return d;
}
export const goalOf = (B, side) => (side === 'y' ? B.pip : B.you);
export const won = (B, b, side) => goalOf(B, side).every((i) => b[i] === side);
const play = (b, from, to) => {
  const nb = b.slice();
  nb[to] = nb[from];
  nb[from] = null;
  return nb;
};
// The best move for a side by how much nearer it gets, with a peek at the
// other side's best answer at the higher levels.
export function bestMove(B, b, side, noise = 0, look = false, last = null) {
  const foe = side === 'y' ? 'p' : 'y';
  const goal = new Set(goalOf(B, side));
  let best = null;
  b.forEach((x, from) => {
    if (x !== side) return;
    for (const [to, path] of movesFrom(B, b, from)) {
      if (last && last[0] === to && last[1] === from) continue; // no going straight back
      if (goal.has(from) && !goal.has(to)) continue; // don't leave the goal
      const nb = play(b, from, to);
      let v = distLeft(B, b, side) - distLeft(B, nb, side);
      if (won(B, nb, side)) v += 1000;
      // Pull the last stragglers along.
      const tip = farTip(B, side);
      v += (hexDist(B.cells[from], tip) - hexDist(B.cells[to], tip)) * 0.15 * (hexDist(B.cells[from], tip) / (2 * B.n));
      if (look) {
        const reply = bestMove(B, nb, foe, 0, false);
        if (reply) v -= reply.gain * 0.35;
      }
      const score = v + (noise ? (Math.random() - 0.5) * noise : 0);
      if (!best || score > best.score) best = { from, to, path, gain: v, score };
    }
  });
  return best;
}

const NOISE = [5, 3, 1.6, 0.8, 0.3, 0];

export default function ChineseCheckers({ onEnd, playerId }) {
  const [level, record] = useSkill(playerId, 'chineseCheckers');
  const [B] = useState(() => makeBoard(level <= 2 ? 3 : 4));
  const [b, setB] = useState(() => startPos(B));
  const [sel, setSel] = useState(null);
  const [phase, setPhase] = useState('you');
  const [past, setPast] = useState([]);
  const [trail, setTrail] = useState([]);
  const [hint, setHint] = useState(null);
  const [note, setNote] = useState(null);
  const [result, setResult] = useState(null);
  const [pipLast, setPipLast] = useState(null);
  const [howto, setHowto] = useState(() => !howtoSeen('chineseCheckers'));
  const timers = useRef([]);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (howtoSeen('chineseCheckers')) speak('You’re blue. Get all your marbles to the top point before Pip gets to the bottom!');
  }, []);

  const total = B.you.length;
  const inGoal = (side) => goalOf(B, side).filter((i) => b[i] === side).length;
  const targets = sel !== null && phase === 'you' ? movesFrom(B, b, sel) : new Map();

  function finish(winner) {
    setPhase('over');
    if (winner === 'y') {
      playStickerStick();
      const { lv } = record(1);
      setResult(`You win! All your marbles made it home. Pip plays a little harder now: level ${lv}.`);
      speak('You win! All your marbles made it!');
      later(() => onEnd(3), 3000);
    } else {
      const { lv } = record(-1);
      setResult(`Pip got all its marbles across first.${lv < level ? ' Pip will go a bit easier next game.' : ''}`);
      speak('Pip wins this time. Try again!');
      later(() => onEnd(0), 3000);
    }
  }
  function pipTurn(board) {
    setPhase('pip');
    later(() => {
      const lv = Math.min(6, level);
      const m = bestMove(B, board, 'p', NOISE[lv - 1], lv >= 4, pipLast);
      if (!m) {
        setPhase('you');
        return;
      }
      playStickerPick();
      const nb = play(board, m.from, m.to);
      setB(nb);
      setTrail(m.path);
      setPipLast([m.from, m.to]);
      if (won(B, nb, 'p')) return finish('p');
      setNote(m.path.length > 2 ? `Pip jumped ${m.path.length - 1} times!` : null);
      setPhase('you');
    }, 700);
  }
  function tap(i) {
    if (phase !== 'you') return;
    if (b[i] === 'y') {
      playStickerPick();
      setSel(i === sel ? null : i);
      setHint(null);
      const n = movesFrom(B, b, i).size;
      setNote(n ? null : 'That marble is stuck. Pick another one.');
      return;
    }
    if (sel === null) {
      if (b[i] === 'p') setNote('Those are Pip’s red marbles. Tap one of your blue ones.');
      return;
    }
    const path = targets.get(i);
    if (!path) {
      playIncorrectBuzz();
      setNote('Pick a hole with a dot: one step next door, or a jump over a marble.');
      return;
    }
    playCorrectChime();
    if (path.length > 2) speak(path.length > 3 ? `${path.length - 1} jumps!` : 'Jump!');
    const nb = play(b, sel, i);
    setPast((list) => [...list, b]);
    setB(nb);
    setTrail(path);
    setSel(null);
    setHint(null);
    setNote(null);
    if (won(B, nb, 'y')) return finish('y');
    pipTurn(nb);
  }
  function help() {
    if (phase !== 'you') return;
    const m = bestMove(B, b, 'y', 0, false);
    if (!m) return;
    setSel(m.from);
    setHint(m.to);
    const say = m.path.length > 2 ? `Jump this marble ${m.path.length - 1} ${m.path.length - 1 === 1 ? 'time' : 'times'} to the glowing hole!` : 'Move this marble one step to the glowing hole.';
    setNote(say);
    speak(say);
  }
  function takeBack() {
    if (phase !== 'you' || !past.length) return;
    playStickerPick();
    setB(past[past.length - 1]);
    setPast(past.slice(0, -1));
    setSel(null);
    setTrail([]);
    setHint(null);
    setNote('Taken back! Try another move.');
  }

  // Drawing: hex coordinates to x, y.
  const xy = ([q, r]) => [Math.sqrt(3) * (q + r / 2), 1.5 * r];
  const pts = B.cells.map(xy);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const pad = 1.3;
  const vb = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad];
  const pipHome = new Set(B.pip);
  const youHome = new Set(B.you);
  const trailLine = trail.map((i) => pts[i].join(',')).join(' ');
  return (
    <div className="game game-pz">
      <ModeHeader mode="chineseCheckers" game="chineseCheckers" />
      <PuzzleTop level={level} score={`${inGoal('y')} of ${total}`} label="home" />
      <p className="game-ask bg-turn">
        {phase === 'over' ? (
          result
        ) : phase === 'pip' ? (
          <>
            <Pip size={26} /> Pip is thinking…
          </>
        ) : (
          note || (sel === null ? 'Your turn: tap a blue marble' : 'Now tap a hole with a dot')
        )}
      </p>
      <svg className="cc-board" viewBox={vb.join(' ')} role="group" aria-label="Chinese Checkers board">
        {trail.length > 1 && <polyline className="cc-trail" points={trailLine} />}
        {B.cells.map((c, i) => {
          const [x, y] = pts[i];
          const x0 = b[i];
          const can = targets.has(i);
          return (
            <g key={i} className="cc-hole-g" onClick={() => tap(i)}>
              <circle cx={x} cy={y} r="0.95" fill="transparent" />
              <circle className={`cc-hole${pipHome.has(i) ? ' cc-hole-p' : youHome.has(i) ? ' cc-hole-y' : ''}`} cx={x} cy={y} r="0.62" />
              {x0 && <circle className={`cc-marble cc-${x0}${sel === i ? ' cc-sel' : ''}`} cx={x} cy={y} r="0.74" />}
              {x0 && <circle cx={x - 0.22} cy={y - 0.24} r="0.2" fill="rgba(255,255,255,0.55)" pointerEvents="none" />}
              {can && <circle className={`cc-dot${hint === i ? ' cc-hint' : ''}`} cx={x} cy={y} r={hint === i ? 0.5 : 0.3} />}
            </g>
          );
        })}
      </svg>
      <p className="go-caps">
        Your marbles home <b>{inGoal('y')}</b> of {total} · Pip’s <b>{inGoal('p')}</b> of {total}
      </p>
      <HelpBar onHelp={help} onBack={takeBack} canBack={phase === 'you' && past.length > 0} canHelp={phase === 'you'} onHowTo={() => setHowto(true)} />
      {howto && <HowTo game="chineseCheckers" onDone={() => setHowto(false)} />}
    </div>
  );
}
