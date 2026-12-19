import { useEffect, useRef, useState } from 'react';
import { STEPS, TRACE, gradeLike, levelOf } from './dailyMath.js';
import { playCorrectChime, playIncorrectBuzz, speak } from './sound.js';
import { NumPad } from './gameKit.jsx';

// A "Math move" inside the board games: after some of your captures, one
// quick question from the player's own Daily Math step (the same kind as
// their sheet), typed on the number pad. Right: a bonus point. Never blocks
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
  const [value, setValue] = useState('');
  const [misses, setMisses] = useState(0);
  // null, 'right', or 'shown' (two misses: the answer is shown, no point).
  const [done, setDone] = useState(null);
  useEffect(() => {
    speak(`Math move! ${said(q.text)}`);
  }, [q]);
  function submit() {
    if (done || !value) return;
    if (Number(value) === q.answer) {
      setDone('right');
      playCorrectChime();
      speak(misses ? `Yes! ${q.answer}.` : `Yes! ${q.answer}. Bonus point!`);
      setTimeout(() => onClose(misses === 0), 1300);
      return;
    }
    playIncorrectBuzz();
    setValue('');
    if (misses >= 1) {
      setDone('shown');
      speak(`It's ${q.answer}. Good try!`);
      setTimeout(() => onClose(false), 2200);
    } else {
      setMisses(1);
      speak('Not quite. Try again!');
    }
  }
  const lv = levelOf(step ?? TRACE);
  const shown = done ? String(q.answer) : value || '?';
  return (
    <div className="mm-move-wrap" role="dialog" aria-label="Math move">
      <div className="mm-move">
        <p className="mm-move-top">
          <b>⚡ Math move!</b>
          <span>
            Level {lv.n} · {gradeLike(step ?? TRACE)}
          </span>
        </p>
        {dots && <p className="mm-move-q mm-move-dots">{q.text}</p>}
        <p className={`mm-move-q${done === 'right' ? ' mm-move-ok' : ''}`}>
          {dots ? '' : `${q.text} = `}
          <span className={`mm-move-ans${value || done ? ' mm-move-has' : ''}`}>{shown}</span>
        </p>
        <p className="mm-move-foot">
          {done === 'right' ? (misses ? 'You got it!' : '+1 bonus point!') : done === 'shown' ? `It’s ${q.answer}. Good try!` : misses ? 'Not quite. Try again!' : 'Type the answer for a bonus point'}
        </p>
        <NumPad value={value} onChange={setValue} onSubmit={submit} max={4} disabled={Boolean(done)} sayKeys okBelow hideShow />
        {!done && (
          <button type="button" className="mm-move-skip" onClick={() => onClose(false)}>
            Later
          </button>
        )}
      </div>
    </div>
  );
}
