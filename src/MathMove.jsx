import { useEffect, useRef, useState } from 'react';
import { STEPS, TRACE, gradeLike, levelOf } from './dailyMath.js';
import { playCorrectChime, playIncorrectBuzz, speak } from './sound.js';

// A "Math move" inside the board games: after some of your captures, one
// quick question from the player's own Daily Math step (the same kind as
// their sheet), with big answer buttons. Right: a bonus point. Never blocks
// the game: "Later" skips it.

// A question at the player's step (tracing steps count to 5 instead).
export function mathMoveQuestion(step) {
  const s = Math.max(TRACE, Math.min(STEPS.length - 1, step ?? TRACE));
  for (let t = 0; t < 20; t++) {
    const q = STEPS[s][1]();
    if (Number.isFinite(q.answer)) return q;
  }
  return { text: '●●●', answer: 3 };
}
function choicesFor(answer, small) {
  const out = new Set([answer]);
  const near = small ? [1, -1, 2, -2] : [1, -1, 10, -10, 2, -2, 5];
  for (const d of near) {
    if (out.size >= (small ? 3 : 4)) break;
    if (answer + d >= 0) out.add(answer + d);
  }
  return [...out].sort(() => Math.random() - 0.5);
}
const said = (text) =>
  /^●+$/.test(text)
    ? 'How many dots?'
    : `What is ${text.replace(/\+/g, 'plus').replace(/−/g, 'take away').replace(/×/g, 'times').replace(/÷/g, 'divided by').replace(/\?/g, 'what')}?`;

// Every `every`th capture asks a question (and never in the last moments).
export function useMathMoves(every = 2) {
  const caps = useRef(0);
  const bonus = useRef(0);
  const [open, setOpen] = useState(null); // { then }
  return {
    // Read when the game ends (a ref, so a waiting timer sees the latest).
    bonus: () => bonus.current,
    open,
    // Call on your capture: true if a question opened (it calls `then` when done).
    capture(then) {
      caps.current += 1;
      if (caps.current % every !== 0) return false;
      setOpen({ then });
      return true;
    },
    close(right) {
      if (right) bonus.current += 1;
      const then = open?.then;
      setOpen(null);
      if (then) then();
    },
    reset() {
      caps.current = 0;
      bonus.current = 0;
      setOpen(null);
    },
  };
}

export default function MathMove({ step, onClose }) {
  const [q] = useState(() => mathMoveQuestion(step));
  const dots = /^●+$/.test(q.text);
  const [choices] = useState(() => choicesFor(q.answer, dots));
  const [wrong, setWrong] = useState([]);
  const [right, setRight] = useState(false);
  useEffect(() => {
    speak(`Math move! ${said(q.text)}`);
  }, [q]);
  function pick(n) {
    if (right) return;
    if (n === q.answer) {
      setRight(true);
      playCorrectChime();
      speak(`Yes! ${q.answer}. Bonus point!`);
      setTimeout(() => onClose(wrong.length === 0), 1300);
    } else {
      playIncorrectBuzz();
      setWrong((w) => [...w, n]);
      speak('Not quite. Try another one!');
    }
  }
  const lv = levelOf(step ?? TRACE);
  return (
    <div className="mm-move-wrap" role="dialog" aria-label="Math move">
      <div className="mm-move">
        <p className="mm-move-top">
          <b>⚡ Math move!</b>
          <span>
            Level {lv.n} · {gradeLike(step ?? TRACE)}
          </span>
        </p>
        <p className={`mm-move-q${dots ? ' mm-move-dots' : ''}`}>{dots ? q.text : `${q.text} = ?`}</p>
        <div className="mm-move-choices">
          {choices.map((n) => (
            <button
              key={n}
              type="button"
              className={`mm-move-c${right && n === q.answer ? ' mm-move-yes' : ''}${wrong.includes(n) ? ' mm-move-no' : ''}`}
              disabled={wrong.includes(n)}
              onClick={() => pick(n)}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="mm-move-foot">{right ? (wrong.length ? 'You got it!' : '+1 bonus point!') : 'Answer for a bonus point'}</p>
        {!right && (
          <button type="button" className="mm-move-skip" onClick={() => onClose(false)}>
            Later
          </button>
        )}
      </div>
    </div>
  );
}
