import { SecretLock } from './SecretLock.jsx';
import { useEffect, useRef, useState } from 'react';
import Pip from './Pip.jsx';
import { Confetti } from './Celebrate.jsx';
import WritePad from './WritePad.jsx';
import { NumPad } from './gameKit.jsx';
import { nearMisses } from './ops.js';
import { playCorrectChime, playIncorrectBuzz, playStickerPick, playStickerStick, speak } from './sound.js';
import { LEVELS, MUL_COUNT, SHEETS_A_DAY, STEPS, clock, dailyFor, gradeLike, exploreOn, setExploreOn, finishSheet, goalSeconds, levelOf, makeSheet, helpOn, mulMixing, saveSheetProgress, savedSheet, mulStepOf, setMulOn, setStep, stepName } from './dailyMath.js';
import { helpFor } from './SheetHelp.jsx';
import { hintSteps } from './ThinkCard.jsx';
import TracePad from './TracePad.jsx';
import TapLearn from './TapLearn.jsx';
import { loadDigitModel } from './digitModel.js';
import { recognizeNumber } from './handwriting.js';
import { session, minutesPerSheet, clockText, useGameClock } from './playTime.js';
import { lockFor, useLocks } from './gameLock.js';

// Daily Math (dailyMath.js): the sheet, the home page card and the
// grown-ups' card.

const isDots = (t) => /^●+$/.test(t);
const sayQ = (q) => (isDots(q.text) ? 'How many dots?' : q.text.includes('?') ? q.text.replace('?', 'what') : `${q.text} equals what?`);
const showQ = (q) => (q.text.includes('?') ? q.text : `${q.text} = ?`);

function useDaily(id, grade) {
  const [d, setD] = useState(() => dailyFor(id, grade));
  useEffect(() => {
    const f = () => setD(dailyFor(id, grade));
    f();
    window.addEventListener('mathpop-daily-changed', f);
    return () => window.removeEventListener('mathpop-daily-changed', f);
  }, [id, grade]);
  return d;
}

function Dots({ done }) {
  return (
    <span className="dm-dots" aria-label={`${done} of ${SHEETS_A_DAY} sheets today`}>
      {Array.from({ length: SHEETS_A_DAY }, (_, i) => (
        <i key={i} className={i < done ? 'dm-dot-on' : ''} />
      ))}
    </span>
  );
}

// The home page card: the step, today's sheets, Start.
export function DailyHomeCard({ playerId, grade, onStart }) {
  const d = useDaily(playerId, grade);
  const finished = d.done >= SHEETS_A_DAY;
  // Sheets first: the game time the sheets have earned, in place of the
  // to-do (it counts down while a game is played).
  useLocks();
  const sheetsFirst = lockFor(playerId) === 'sheets';
  const gameLeft = useGameClock(playerId, false);
  return (
    <button type="button" className={`dm-home${finished ? ' dm-home-done' : ''}`} onClick={onStart}>
      <span className="dm-home-top">
        <b>Daily Math</b>
        {sheetsFirst && gameLeft > 0 ? (
          <span className="dm-task dm-task-time" aria-label={`${clockText(gameLeft)} of games left`}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" strokeWidth="2.5" />
              <path d="M12 9v4l2.5 2M10 3h4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            {clockText(gameLeft)} of games
          </span>
        ) : sheetsFirst ? null : (
          /* Today's task, like a to-do: an empty box to tick, ticked when done. */
          <span className={`dm-task${finished && !sheetsFirst ? ' dm-task-done' : ''}`} aria-label={finished && !sheetsFirst ? 'Done today' : 'To do'}>
            <i aria-hidden="true">{finished && !sheetsFirst ? '✓' : ''}</i>
            {sheetsFirst ? 'Sheet for games' : finished ? 'Done!' : 'To do'}
          </span>
        )}
      </span>
      <span className="dm-home-level">
        Level {levelOf(d.step).n}: {levelOf(d.step).name}
      </span>
      <span className="dm-home-step">
        Step {d.step + 1}: {stepName(d.step)}
      </span>
      <span className="dm-home-go">
        {savedSheet(d)
          ? `Continue your sheet: question ${Math.min(savedSheet(d).i + 1, savedSheet(d).qs.length)} of ${savedSheet(d).qs.length}`
          : finished
            ? 'Done today! Tap for an extra sheet'
            : 'Today’s sheet · Start'}
      </span>
    </button>
  );
}

// One sheet: the questions one at a time (typed, written or picked, as the
// player answers everywhere), a clock against the goal time, then fixing
// the ones missed, then the result.
// Tap & learn for the littlest (TapLearn.jsx), else the practice sheet.
const HELP_TIP_KEY = 'mathpop-help-tip-v1';
// Seconds on one question before the ? button offers help.
const STUCK_SECS = 20;
export function DailySheet(props) {
  const d = useDaily(props.playerId, props.grade);
  const [explore] = useState(() => exploreOn(d));
  return explore ? <TapLearn {...props} /> : <PracticeSheet {...props} />;
}

function PracticeSheet({ playerId, grade, answerMode, onAnswerMode, onExit, onDone }) {
  const d = useDaily(playerId, grade);
  // A sheet left in the middle (on this phone or another): pick it up
  // at the same question, with the clock where it stopped.
  const [saved] = useState(() => savedSheet(d));
  const [step] = useState(saved ? saved.step : d.step);
  const [qs] = useState(() => (saved ? saved.qs : makeSheet(step, mulMixing(d) ? mulStepOf(d) : null)));
  const [i, setI] = useState(saved ? saved.i : 0);
  const [value, setValue] = useState('');
  const [tries, setTries] = useState(0);
  const [missed, setMissedState] = useState(() => (saved ? saved.missed.map((k) => qs[k]) : []));
  const missedRef = useRef(missed);
  const setMissed = (list) => {
    missedRef.current = list;
    setMissedState(list);
  };
  const [show, setShow] = useState(null);
  const [phase, setPhase] = useState(saved ? saved.phase : 'go'); // go | fix | result
  const [fixAt, setFixAt] = useState(saved ? saved.fixAt : 0);
  const [result, setResult] = useState(null);
  const [secs, setSecs] = useState(saved ? saved.secs : 0);
  const startRef = useRef(Date.now() - (saved ? saved.secs : 0) * 1000);
  const firstTry = useRef(saved ? saved.first || [] : []);
  // Questions answered with the ? help open (by index). Help is for
  // learning: those don't count as right the first time, so they can't
  // carry a sheet to the next step, and they come back at the end of the
  // sheet to try alone (no ? then).
  const helped = useRef(new Set(saved ? saved.helped || [] : []));
  // The number pad is pinned to the bottom of the screen. On smaller
  // iPhones it could cover the answer boxes under the problem, so each new
  // question scrolls the sheet up just enough to show them above the pad.
  const sheetRef = useRef(null);
  useEffect(() => {
    const t = setTimeout(() => {
      const el = sheetRef.current;
      const boxes = el?.querySelectorAll('.dm-q');
      const pad = el?.querySelector('.game-pad, .mi-choices');
      if (!boxes?.length || !pad) return;
      const bottom = Math.max(...[...boxes].map((b) => b.getBoundingClientRect().bottom));
      const over = bottom + 8 - pad.getBoundingClientRect().top;
      if (over <= 0) return;
      // The page scrolls, or a scrolling box around the sheet does.
      let box = el.parentElement;
      while (box && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
      (box || window).scrollBy({ top: over, behavior: 'smooth' });
    }, 60);
    return () => clearTimeout(t);
  }, [i, fixAt, phase]);
  // The clock waits while the picture help is open.
  const pausedAt = useRef(0);
  const goal = goalSeconds(step);
  const little = grade === 'p' || grade === 'k';
  const q = phase === 'fix' ? missed[fixAt] : qs[i];
  const pickMode = isDots(q?.text || '');
  const [choices, setChoices] = useState([]);
  // Picture help (the Help button): the question drawn to count.
  const [helpOpen, setHelpOpen] = useState(false);
  const helpOpenRef = useRef(false);
  helpOpenRef.current = helpOpen;
  // Two digits and up: adding and taking away stacked, the paper way.
  const stack = q ? stackOf(q.text, step) : null;
  // In the redo round the steps say what to do, never the digits to write.
  const steps3 = stack && Math.max(stack.a, stack.b) >= 100 ? columnSteps(stack, { hide: phase === 'fix' }) : null;
  // Two digits taking away: the hands-on "open a ten" help (OpenTen).
  const tenHelp = stack && !steps3 && stack.op === '−';
  const [colShown, setColShown] = useState(0);
  // Stacked answers: the box being typed in (0 = ones). It starts at the
  // ones, moves left with each digit, and any box can be tapped to pick it.
  // Which way the digits go: 'left' (ones first, the paper way, carrying)
  // or 'right' (left to right, like reading, when they already know the
  // answer: the digits slide in from the right, like a calculator, so
  // 7 then 2 makes 72 and 1, 3, 2 makes 132).
  const [cur, setCur] = useState(0);
  const [dir, setDir] = useState('left');
  useEffect(() => {
    if (value === '') setCur(0);
  }, [value]);
  function pickDir(d) {
    setDir(d);
    setValue('');
    setCur(0);
  }
  function stackKey(next) {
    const cells = value.padEnd(stack.width, ' ').split('');
    if (dir === 'right') {
      let n = [...cells].reverse().join('').replace(/ /g, '');
      if (next.length > value.length) {
        if (n.length < stack.width) n += next[next.length - 1];
      } else n = n.slice(0, -1);
      setCur(0);
      setValue([...n].reverse().join(''));
      return;
    }
    if (next.length > value.length) {
      cells[cur] = next[next.length - 1];
      // Then the next empty box that way; none: the first empty one.
      const goLeft = cells.findIndex((c, k) => k > cur && c === ' ');
      const goRight = cells.map((c, k) => (k < cur && c === ' ' ? k : -1)).reduce((m, k) => Math.max(m, k), -1);
      const nextBox = dir === 'left' ? goLeft : goRight;
      const any = cells.indexOf(' ');
      setCur(nextBox >= 0 ? nextBox : any >= 0 ? any : cur);
    } else {
      const back = dir === 'left' ? Math.max(0, cur - 1) : Math.min(stack.width - 1, cur + 1);
      const c = cells[cur] !== ' ' ? cur : back;
      cells[c] = ' ';
      setCur(c);
    }
    setValue(cells.join('').replace(/ +$/, ''));
  }
  // Carries and borrows marked on the stacked problem (scratch, like
  // pencil marks; not checked).
  const [scratch, setScratch] = useState({ carry: {}, borrow: {} });
  // Open a ten (2-digit taking away): where the child is on the mat.
  const [ot, setOt] = useState({ opened: false, took: 0, tens: 0 });
  useEffect(() => {
    setColShown(0);
    setScratch({ carry: {}, borrow: {} });
    setOt({ opened: false, took: 0, tens: 0 });
  }, [i, fixAt, phase]);
  // Write the answer in the boxes (like Kumon's iPad sheets) or type it.
  // Sheets are always answered with the number keys (the owner's choice).
  const penOn = false;
  // eslint-disable-next-line no-unused-vars
  const [penOnOld, setPenOn] = useState(() => {
    try {
      const v = localStorage.getItem('mathpop-stack-pen-v1');
      return v ? v === '1' : answerMode === 'write';
    } catch {
      return answerMode === 'write';
    }
  });
  const usePen = (on) => {
    setPenOn(on);
    try {
      localStorage.setItem('mathpop-stack-pen-v1', on ? '1' : '0');
    } catch {
      /* private mode */
    }
  };
  const boxes = useRef([]);
  const [inked, setInked] = useState(0);
  useEffect(() => {
    if (penOn) loadDigitModel();
  }, [penOn]);
  function readBoxes() {
    // Left to right; empty boxes on the left are fine.
    let out = '';
    for (let k = stack.width - 1; k >= 0; k--) {
      const c = boxes.current[k];
      if (!c || !c.dataset.ink) {
        if (out) out += '?';
        continue;
      }
      const t = recognizeNumber(c).text;
      out += t ? t[0] : '?';
    }
    return out;
  }
  function clearBoxes() {
    boxes.current.forEach((c) => {
      if (!c) return;
      c.getContext('2d').clearRect(0, 0, c.width, c.height);
      delete c.dataset.ink;
    });
    setInked(0);
  }
  function submitInk() {
    const t = readBoxes();
    if (!t || t.includes('?')) {
      speak('I can’t read that. Write one number in each box, then try again!');
      return;
    }
    answer(String(Number(t)));
    clearBoxes();
  }
  const help =
    q && helpOn(d)
      ? steps3
        ? {
            say: 'Do it column by column, starting with the ones on the right. Tap the button for each column.',
            pic: (
              <ColumnHelp
                hide={phase === 'fix'}
                steps={steps3}
                shown={colShown}
                onNext={() => {
                  const x = steps3[colShown];
                  setColShown(colShown + 1);
                  speak(x.line);
                }}
              />
            ),
          }
        : tenHelp
          ? { say: openTenLine(stack.a, stack.b, ot, phase === 'fix'), pic: <OpenTen a={stack.a} b={stack.b} st={ot} onChange={setOt} hide={phase === 'fix'} /> }
          : helpFor(q.text)
      : null;
  const mark =
    steps3 && helpOpen && colShown > 0
      ? steps3[colShown - 1]
      : tenHelp && helpOpen && ot.opened
        ? { above: { 1: String(Math.floor(stack.a / 10) - 1), 0: String((stack.a % 10) + 10) }, strike: [1], col: -1 }
        : null;
  // Showing kids the ? button: on their very first sheet a bubble points
  // at it, and on any sheet, after STUCK_SECS on one question the ? wiggles
  // and Pip says to tap it (once per question).
  // The ? help is there in the redo round too, for every question: it shows
  // the steps but never the answer (and the redo round never changes the
  // level: only the first time through the sheet counts).
  const helpShown = Boolean(help) && !show;
  const hintShown = false;
  const [hintOpen, setHintOpen] = useState(false);
  useEffect(() => setHintOpen(false), [q]);
  const hint = hintShown ? smallHint(q.text, stack) || help.say : null;
  const [helpTip, setHelpTip] = useState(() => {
    try {
      return !localStorage.getItem(HELP_TIP_KEY);
    } catch {
      return false;
    }
  });
  const [stuck, setStuck] = useState(false);
  const seeHelpTip = () => {
    setHelpTip(false);
    try {
      localStorage.setItem(HELP_TIP_KEY, '1');
    } catch {
      /* storage blocked */
    }
  };
  useEffect(() => {
    if (helpTip && helpShown && phase === 'go' && i === 0) {
      const t = setTimeout(() => speak('Stuck? Tap the question mark, and I’ll show you how!'), 2500);
      return () => clearTimeout(t);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [helpTip, helpShown]);
  // The tip covers part of the problem: it goes away by itself after a
  // few seconds, or as soon as they start answering.
  useEffect(() => {
    if (!helpTip || !helpShown) return undefined;
    if (value) {
      seeHelpTip();
      return undefined;
    }
    const t = setTimeout(seeHelpTip, 8000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [helpTip, helpShown, value]);
  useEffect(() => {
    setStuck(false);
    if (!helpShown || phase === 'result') return undefined;
    const t = setTimeout(() => {
      if (helpOpenRef.current) return;
      setStuck(true);
      speak('Stuck? Tap Help!');
    }, STUCK_SECS * 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, fixAt, phase, helpShown]);

  // What the voice says before the next question: the answer just picked
  // and whether it was right ("7. Right!"), so a new question's speech
  // doesn't cut it off.
  const sayFirst = useRef('');
  const lead = () => {
    const t = sayFirst.current;
    sayFirst.current = '';
    return t ? `${t} ` : '';
  };

  // Keep where the sheet is (after each question, when the app goes to the
  // background, and when leaving the sheet), so it picks up from here.
  const elapsed = () => (phase === 'go' ? ((pausedAt.current || Date.now()) - startRef.current) / 1000 : secs);
  const finished = useRef(false);
  const persist = () => {
    if (finished.current || phase === 'result') return;
    saveSheetProgress(playerId, grade, { step, qs, i, phase, fixAt, missed: missedRef.current.map((x) => qs.indexOf(x)), first: firstTry.current, helped: [...helped.current], secs: Math.round(elapsed() * 10) / 10 });
  };
  const persistRef = useRef(persist);
  persistRef.current = persist;
  useEffect(() => {
    if (saved && saved.i + saved.fixAt > 0) speak('Welcome back! Let\'s keep going.');
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        // Off the phone: stop the clock here.
        if (!pausedAt.current) pausedAt.current = Date.now();
        persistRef.current();
      } else if (pausedAt.current && !helpOpenRef.current) {
        startRef.current += Date.now() - pausedAt.current;
        pausedAt.current = 0;
      }
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
      persistRef.current();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (phase !== 'result') persist();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, fixAt, phase]);
  useEffect(() => {
    if (phase !== 'go') return undefined;
    const t = setInterval(() => !pausedAt.current && setSecs((Date.now() - startRef.current) / 1000), 250);
    return () => clearInterval(t);
  }, [phase]);
  useEffect(() => {
    if (!q) return;
    if (q.trace) {
      // Tracing says its own words (TracePad).
      setHelpOpen(false);
      return;
    }
    setChoices([q.answer, ...nearMisses(q.answer, 3)].sort(() => Math.random() - 0.5));
    setHelpOpen(false);
    if (pausedAt.current) {
      startRef.current += Date.now() - pausedAt.current;
      pausedAt.current = 0;
    }
    // Every question is read out (after what was said about the last answer).
    speak(`${lead()}${sayQ(q)}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, fixAt, phase]);

  function next() {
    setValue('');
    setTries(0);
    setShow(null);
    if (phase === 'fix') {
      if (fixAt + 1 < missedRef.current.length) setFixAt(fixAt + 1);
      else end();
      return;
    }
    if (i + 1 < qs.length) setI(i + 1);
    else {
      const took = (Date.now() - startRef.current) / 1000;
      setSecs(took);
      const m = missedRef.current;
      if (m.length) {
        setPhase('fix');
        setFixAt(0);
        const usedHelp = m.some((x) => helped.current.has(qs.indexOf(x)));
        speak(`${lead()}${usedHelp ? `Now try the ${m.length === 1 ? 'one' : m.length} you missed or did with help. Tap Help if you need to see how.` : `Now let's fix the ${m.length === 1 ? 'one' : m.length} you missed.`}`);
      } else end(took);
    }
  }
  function end(took = secs) {
    finished.current = true;
    const right = qs.length - missedRef.current.length;
    const mulOf = qs.filter((x) => x.mul).length;
    const mulRight = mulOf - missedRef.current.filter((x) => x.mul).length;
    const history = firstTry.current.filter(Boolean);
    // Right on the first try (what moves the step up); a sheet picked up
    // from an older version without the first tries counts as before.
    const first = history.length === qs.length ? history.filter((x) => x[3] === 1).length : right;
    const r = finishSheet(playerId, grade, { right, first, of: qs.length, secs: took, mulRight, mulOf, qs: history.length ? history : null });
    saveSheetProgress(playerId, grade, null);
    setResult({ ...r, right, of: qs.length, secs: took, from: step, helps: helped.current.size });
    setPhase('result');
    onDone?.(right, qs.length);
    playStickerStick();
    // A passed step gets a fanfare: chimes, then the sticker sound.
    if (r.result === 'up') {
      setTimeout(playCorrectChime, 250);
      setTimeout(playCorrectChime, 550);
      setTimeout(playStickerPick, 900);
      setTimeout(playStickerStick, 1200);
    } else if (r.result === 'great') setTimeout(playCorrectChime, 250);
    const line = {
      up: r.newLevel ? `New level! Level ${levelOf(r.step).n}: ${levelOf(r.step).name}! First up: ${stepName(r.step)}.` : `Step mastered! On to step ${r.step + 1}: ${stepName(r.step)}!`,
      great: 'Great sheet! One more great sheet to move up a step.',
      slow: `All right! Next time a little faster to move up. The goal is ${clock(r.goal)}.`,
      again: "Good practice! Let's do this step again.",
      down: "Let's go back one step and make it easy again.",
    }[r.result];
    speak(`${lead()}${line}${r.mulUp ? ` And a new times table: ${stepName(r.mulStep)}!` : ''}`);
  }
  // The full sentence with the right answer: "3 plus 4 is 7."
  const sayAnswer = () => isDots(q.text) ? `There are ${q.answer} dots.` : `${sayQ(q).replace(' what', '').replace(/\?$/, '').replace('equals', 'is')} ${q.answer}.`;
  function answer(n) {
    if (show || !q) return;
    // The history: each question's first answer, and whether it was right.
    const withHelp = phase === 'go' && helped.current.has(i);
    if (phase === 'go' && !firstTry.current[i]) firstTry.current[i] = [q.text, q.answer, String(n), Number(n) === q.answer && !withHelp ? 1 : 0];
    if (Number(n) === q.answer) {
      // Right, with help: learned it, and it comes back at the end to do alone.
      if (withHelp && !missedRef.current.includes(q)) setMissed([...missedRef.current, q]);
      playCorrectChime();
      sayFirst.current = `${n}. Right!`;
      next();
      return;
    }
    playIncorrectBuzz();
    if (phase === 'fix') {
      // No answer here: the ? help shows how (after a few tries it opens).
      setValue('');
      setTries(tries + 1);
      if (help && !helpOpen && tries + 1 >= 3) {
        speak(`${n}. Not quite. Let's look at the steps together.`);
        pausedAt.current = Date.now();
        setHelpOpen(true);
      } else speak(`${n}. Not quite.${help && !helpOpen ? ' Tap Help to see how to do it.' : ' Try again!'}`);
      return;
    }
    if (tries === 0) {
      setTries(1);
      setValue('');
      speak(`${n}. Not quite. Try again!`);
      return;
    }
    if (!missedRef.current.includes(q)) setMissed([...missedRef.current, q]);
    setShow(showQ(q).replace('?', String(q.answer)));
    speak(`${n}. Not quite. ${sayAnswer()}`);
    setTimeout(next, 3000);
  }

  if (phase === 'result' && result) {
    const titles = { up: result.newLevel ? `New level: ${levelOf(result.step).name}!` : 'Step mastered!', great: 'Great sheet!', slow: 'All right!', again: 'Good practice!', down: 'Back one step' };
    const done = d.done;
    return (
      <div className="game game-pz dm-sheet">
        {result.result === 'up' && <Confetti pieces={result.newLevel ? 140 : 90} />}
        {result.result === 'up' && result.newLevel && <DelayedConfetti />}
        {result.result === 'great' && <Confetti pieces={30} />}
        <div className={`dm-result${result.result === 'up' ? ' dm-win' : ''}${result.newLevel ? ' dm-win-level' : ''}`}>
          {result.result === 'up' ? (
            <>
              {result.newLevel ? <Trophy /> : null}
              <div className="dm-stamp">
                <b>PASSED!</b>
                <span>
                  Step {result.from + 1}: {stepName(result.from)}
                </span>
              </div>
              <div className="dm-stars" aria-hidden="true">
                {[0, 1, 2].map((k) => (
                  <Star key={k} delay={0.35 + k * 0.25} />
                ))}
              </div>
              {!result.newLevel && <Pip size={88} mood="cheer" className="dm-pip-dance" />}
            </>
          ) : (
            <Pip size={96} mood="wave" />
          )}
          <h2>{titles[result.result]}</h2>
          {result.result === 'great' && (
            <div className="dm-toward" aria-label="1 of 2 great sheets to pass this step">
              <span className="dm-toward-on">
                <StarIcon />
              </span>
              <span>
                <StarIcon />
              </span>
              <small>1 of 2 great sheets to pass</small>
            </div>
          )}
          <p className="dm-score">
            {result.right} of {result.of} right the first time · {clock(result.secs)} <small>(goal {clock(result.goal)})</small>
          </p>
          <p className="dm-why">
            {result.result === 'up'
              ? result.newLevel
                ? `You finished level ${levelOf(result.from).n}, ${levelOf(result.from).name}. Level ${levelOf(result.step).n} starts with ${stepName(result.step)}.`
                : `Next: step ${result.step + 1}, ${stepName(result.step)}.`
              : result.result === 'great'
                ? 'One more great sheet like this to move up a step.'
                : result.result === 'slow'
                  ? 'To move up: 18 or more right, inside the goal time, twice in a row.'
                  : result.result === 'down'
                    ? `Step ${result.step + 1}: ${stepName(result.step)}. Easy wins, then up again!`
                    : 'Same step next time. Every sheet makes it easier.'}
          </p>
          {result.helps > 0 && result.result !== 'up' && (
            <p className="dm-why">
              {result.helps === 1 ? '1 question' : `${result.helps} questions`} done with help. Try them on your own to move up!
            </p>
          )}
          {result.mulUp && <p className="dm-why dm-mul-up">New times table: {stepName(result.mulStep)}!</p>}
          <Dots done={Math.min(done, SHEETS_A_DAY)} />
          <p className="dm-why">{done >= SHEETS_A_DAY ? 'Today’s sheet is done! See you tomorrow.' : 'Keep going!'}</p>
          <div className="dm-actions">
            <button type="button" className="mi-sail" onClick={() => onExit('again')}>
              {done < SHEETS_A_DAY ? 'Next sheet' : 'Another sheet'}
            </button>
            <button type="button" className="bakery-btn" onClick={() => onExit('home')}>
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }
  if (!q) return null;
  return (
    <div ref={sheetRef} className={`game game-pz dm-sheet${helpOpen ? ' dm-helping' : ''}`}>
      <div className="dm-top">
        <span className="pz-level">
          Level {levelOf(step).n} · Step {step + 1}
        </span>
        <span className="dm-name">{stepName(step)}</span>
      </div>
      <div className="dm-bar">
        <span>{phase === 'fix' ? `Fixing ${fixAt + 1} of ${missed.length}` : `${i + 1} of ${qs.length}`}</span>
        <span className="dm-progress">
          <i style={{ width: `${((phase === 'fix' ? qs.length : i) / qs.length) * 100}%` }} />
        </span>
      </div>
      {q.trace ? (
        <TracePad
          key={`${i}-${q.trace}`}
          id={q.trace}
          onDone={() => {
            playCorrectChime();
            next();
          }}
        />
      ) : phase === 'go' ? (
        <BigTimer secs={secs} goal={goal} />
      ) : (
        <p className="dm-fixnote">Fixing time: no clock. Take your time!</p>
      )}
      {!q.trace && (
        <>
        {q.review && !show && <span className="dm-review">Review</span>}
        <div className="dm-q-wrap">
        {stack && !show ? (
          <div className="dm-q dm-q-stack">
            <button type="button" className="dm-st-say" aria-label="Say the question" onClick={() => speak(sayQ(q))}>
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
              </svg>
            </button>
            <Stack key={`${phase}-${i}-${fixAt}-${tries}`} s={stack} typed={[...value]} cur={cur} onPick={dir === 'left' ? (k) => { playStickerPick(); setCur(k); } : undefined} mark={mark} scratch={scratch} onScratch={(x) => { playStickerPick(); setScratch(x); }} write={penOn} boxes={boxes} onInk={() => setInked((n) => n + 1)} />
          </div>
        ) : (
          <button type="button" className={`dm-q${isDots(q.text) ? ' dm-q-dots' : ''}`} onClick={() => speak(sayQ(q))}>
            {show || (isDots(q.text) ? q.text : showQ(q))}
          </button>
        )}
        {helpShown && helpTip && !helpOpen && (
          <div className="dm-help-tip" role="note">
            <b>Stuck?</b> Tap <span className="dm-help-tip-q">💡 Help</span> to see how.
            <button type="button" onClick={seeHelpTip}>
              Got it
            </button>
          </div>
        )}
        {helpShown && (
          <button
            type="button"
            aria-label={helpOpen ? 'Hide help' : phase === 'fix' ? 'Show me how' : 'Help: show me a picture'}
            className={`dm-help-q${helpOpen ? ' dm-help-on' : ''}${(stuck || helpTip) && !helpOpen ? ' dm-help-nudge' : ''}`}
            onClick={() => {
              if (helpTip) seeHelpTip();
              setStuck(false);
              if (!helpOpen) {
                if (phase === 'go') helped.current.add(i);
                speak(help.say);
                pausedAt.current = Date.now();
              } else if (pausedAt.current) {
                startRef.current += Date.now() - pausedAt.current;
                pausedAt.current = 0;
              }
              setHelpOpen(!helpOpen);
            }}
          >
            {helpOpen ? (
              'Hide help'
            ) : (
              <>
                <span aria-hidden="true">💡</span> Help
              </>
            )}
          </button>
        )}
        </div>
        {hintShown && (
          <div className="dm-hint">
            {hintOpen ? (
              <button type="button" className="dm-hint-line" onClick={() => speak(hint)}>
                <span aria-hidden="true">💡</span> {hint}
              </button>
            ) : (
              <button
                type="button"
                className="dm-hint-btn"
                onClick={() => {
                  setHintOpen(true);
                  speak(hint);
                }}
              >
                <span aria-hidden="true">💡</span> Small hint
              </button>
            )}
          </div>
        )}
        {help && helpOpen && !show && (
          <div
            className="dm-help-pic"
            ref={(el) => {
              // Once, when the help opens: bring the question (with the help
              // right under it) to the top of the screen; the number pad stays
              // pinned below. No moving after that.
              if (!el || el.dataset.placed) return;
              el.dataset.placed = '1';
              const top = el.previousElementSibling || el;
              requestAnimationFrame(() => top.scrollIntoView({ block: 'start', behavior: 'smooth' }));
            }}
          >
            {!stack && hintSteps(q.text).length > 0 ? (
              <SheetHints key={`${phase}-${i}`} text={q.text} />
            ) : (
              <>
            {help.pic}
            <button type="button" className="dm-help-say" onClick={() => speak(help.say)}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
              </svg>
              {help.say}
            </button>
              </>
            )}
          </div>
        )}
        {tries > 0 && !show && phase === 'go' && <p className="dm-note">Not quite. Try again!</p>}
        {tries > 0 && !show && phase === 'fix' && <p className="dm-note">{help && !helpOpen ? 'Not quite. Tap Help to see how to do it.' : 'Not quite. Try again!'}</p>}
        {pickMode ? (
          <div className="mi-choices">
            {choices.map((n) => (
              <button key={n} type="button" className="mi-choice dm-choice" disabled={Boolean(show)} onClick={() => answer(n)}>
                {n}
              </button>
            ))}
          </div>
        ) : stack ? (
          <>
          {(
            <>
            <div className="dm-dir" role="group" aria-label="Which way the numbers go">
              <button type="button" className={dir === 'left' ? 'dm-dir-on' : ''} aria-pressed={dir === 'left'} disabled={Boolean(show)} onClick={() => { playStickerPick(); pickDir('left'); }}>
                ← Ones first
              </button>
              <button type="button" className={dir === 'right' ? 'dm-dir-on' : ''} aria-pressed={dir === 'right'} disabled={Boolean(show)} onClick={() => { playStickerPick(); pickDir('right'); }}>
                Left to right →
              </button>
            </div>
            <NumPad value={value} onChange={stackKey} onSubmit={() => answer(String(Number([...value.padEnd(stack.width, ' ')].reverse().join('').replace(/ /g, ''))))} max={99} disabled={Boolean(show)} sayKeys okBelow raw hideShow />
            </>
          )}
          </>
        ) : (
          <NumPad value={value} onChange={setValue} onSubmit={() => answer(value)} max={5} disabled={Boolean(show)} sayKeys okBelow />
        )}
        </>
      )}
    </div>
  );
}

// An on/off switch for a grown-up's setting.
export function Switch({ label, on, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`dm-switch${on ? ' dm-switch-on' : ''}`} onClick={() => onChange(!on)}>
      <i />
    </button>
  );
}

// The last few sheets in one plain line: how many right and how long, on
// average ("Last 5 sheets: about 17 of 20 right, 3 min each").
export function recentLine(log) {
  const last = log.slice(-5);
  const right = Math.round(last.reduce((n, s) => n + s.right, 0) / last.length);
  const of = Math.round(last.reduce((n, s) => n + s.of, 0) / last.length);
  const mins = Math.max(1, Math.round(last.reduce((n, s) => n + s.secs, 0) / last.length / 60));
  return `Last ${last.length} ${last.length === 1 ? 'sheet' : 'sheets'}: about ${right} of ${of} right, ${mins} min each`;
}

// Players & grades: each player's step, today's sheets and the last few
// sheets; a grown-up (through the gate) can move a player to another step.
export function DailyParentCard({ players, gated }) {
  const [, setN] = useState(0);
  useEffect(() => {
    const f = () => setN((n) => n + 1);
    window.addEventListener('mathpop-daily-changed', f);
    return () => window.removeEventListener('mathpop-daily-changed', f);
  }, []);
  return (
    <section className="sgm-card dm-card" aria-labelledby="dm-title">
      <div className="sgm-head">
        <h3 id="dm-title">Daily Math</h3>
        <p>One sheet of 20 questions a day. Two great sheets in a row move your child up a step; two hard ones move them back.</p>
      </div>
      {players.map((p) => {
        const d = dailyFor(p.id, p.grade);
        return (
          <div key={p.id} className="pt-row">
            <div className="pt-who">
              <b>{p.name}</b>
              <small>{exploreOn(d) ? 'Tap & learn sheets' : `Level ${levelOf(d.step).n}: ${levelOf(d.step).name} (${gradeLike(d.step)})`}</small>
              <small>{exploreOn(d) ? '' : `Working on: ${stepName(d.step)} · `}{d.done >= SHEETS_A_DAY ? "Today's sheet is done" : "Today's sheet not done yet"}</small>
              {d.log.length > 0 && <small className="dm-recent">{recentLine(d.log)}</small>}
            </div>
            {/* Tap & learn: always-right sheets for the littlest. */}
            {(d.step < STEPS.findIndex((x) => x[0] === 'Trace 1, 2 and 3') + 8 || exploreOn(d)) && (
              <div className="dm-mul">
                <span>
                  Tap &amp; learn
                  <small>{exploreOn(d) ? 'Every tap is right: counting, number rods, ten frames, number bonds (Montessori and Singapore math)' : 'Easy sheets for little ones, where every tap is right'}</small>
                </span>
                <Switch label={`Tap and learn for ${p.name}`} on={exploreOn(d)} onChange={(on) => gated(() => setExploreOn(p.id, p.grade, on))} />
              </div>
            )}
            {/* Times tables in every sheet, for a player not at them yet. */}
            {d.step < STEPS.findIndex((x) => x[0] === 'Times 2 and 10') && (
              <div className="dm-mul">
                <span>
                  Times tables in every sheet
                  <small>{d.mulOn ? `Up to ${MUL_COUNT} questions on each sheet: ${stepName(mulStepOf(d))}` : `Adds ${MUL_COUNT} times-table questions to each sheet`}</small>
                </span>
                <Switch label={`Times tables for ${p.name}`} on={!!d.mulOn} onChange={(on) => gated(() => setMulOn(p.id, p.grade, on))} />
              </div>
            )}
            <label className="dm-move">
              <span>Change step</span>
              <select
                value={d.step}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  gated(() => setStep(p.id, p.grade, v));
                }}
              >
                {LEVELS.map(([first, name], li) => (
                  <optgroup key={name} label={`Level ${li + 1}: ${name}`}>
                    {STEPS.slice(first, LEVELS[li + 1]?.[0] ?? STEPS.length).map((st, j) => (
                      <option key={first + j} value={first + j}>
                        {first + j + 1}. {st[0]}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          </div>
        );
      })}
    </section>
  );
}

// The clock on a sheet: big numbers and a bar that fills toward the goal
// time, green, then yellow, then orange near the goal, red when over.
function BigTimer({ secs, goal }) {
  const k = secs / goal;
  const state = k >= 1 ? 'over' : k >= 0.85 ? 'close' : k >= 0.6 ? 'mid' : 'ok';
  const left = Math.max(0, goal - secs);
  return (
    <div className={`dm-timer dm-t-${state}`} role="timer" aria-label={`Time ${clock(secs)}, goal ${clock(goal)}`}>
      <svg className="dm-timer-icon" viewBox="0 0 24 24" width="34" height="34" aria-hidden="true">
        <circle cx="12" cy="13" r="8.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
        <path d="M12 13V8.5M12 13l3 2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M9.5 2.5h5M12 2.5v2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <div className="dm-timer-main">
        <div className="dm-timer-row">
          <b>{clock(secs)}</b>
          <span>{state === 'over' ? 'Over the goal. Keep going!' : `${clock(left)} left to beat ${clock(goal)}`}</span>
        </div>
        <div className="dm-timer-bar">
          <i style={{ width: `${Math.min(100, k * 100)}%` }} />
        </div>
      </div>
    </div>
  );
}
function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
      <path d="M12 2.5l2.9 6.2 6.8.7-5.1 4.6 1.4 6.7L12 17.3l-6 3.4 1.4-6.7-5.1-4.6 6.8-.7z" fill="currentColor" />
    </svg>
  );
}
function Star({ delay }) {
  return (
    <span className="dm-star" style={{ animationDelay: `${delay}s` }}>
      <StarIcon />
    </span>
  );
}
function Trophy() {
  return (
    <svg className="dm-trophy" viewBox="0 0 64 64" width="96" height="96" aria-hidden="true">
      <path d="M18 8h28v14a14 14 0 0 1-28 0z" fill="#fbbf24" stroke="#b45309" strokeWidth="2.5" />
      <path d="M18 12H9a9 9 0 0 0 10 12M46 12h9a9 9 0 0 1-10 12" fill="none" stroke="#b45309" strokeWidth="3" />
      <rect x="28" y="35" width="8" height="10" fill="#f59e0b" />
      <rect x="20" y="45" width="24" height="7" rx="2" fill="#b45309" />
      <path d="M26 15l4 3-1 5 3-2 3 2-1-5 4-3h-5l-1-4-1 4z" fill="#fff7dc" />
    </svg>
  );
}
// A second burst of confetti, a moment later (for a new level).
function DelayedConfetti() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOn(true), 1300);
    return () => clearTimeout(t);
  }, []);
  return on ? <Confetti pieces={110} /> : null;
}

// Shown in place of the games when they're locked (gameLock.js): what to
// do, with today's sheets, and a button to the next sheet.
export function GamesLocked({ playerId, grade, mode, onSheet }) {
  const d = useDaily(playerId, grade);
  const done = Math.min(d.done, SHEETS_A_DAY);
  const left = SHEETS_A_DAY - done;
  const earn = session();
  const line =
    mode === 'timer'
      ? `Great playing! The games are locked until you finish a math sheet. Then you can play ${earn.earnMinutes || earn.minutes} more minutes!`
      : mode === 'sheets'
      ? `The games are locked. Do a math sheet to play ${minutesPerSheet()} minutes of games!`
      : 'The games are locked right now. Your Daily Math sheets are ready!';
  useEffect(() => {
    speak(line);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <section className="gl-card" aria-label="Games are locked">
<SecretLock>
      <svg className="gl-lock" viewBox="0 0 48 48" width="64" height="64" aria-hidden="true">
        <path d="M15 21v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
        <rect x="9" y="20" width="30" height="22" rx="6" fill="#fbbf24" stroke="#b45309" strokeWidth="2.5" />
        <circle cx="24" cy="29" r="3.2" fill="#7c2d12" />
        <path d="M24 31v5" stroke="#7c2d12" strokeWidth="3" strokeLinecap="round" />
      </svg>
      </SecretLock>
      <h3>Games are locked</h3>
      <button type="button" className="gl-say" onClick={() => speak(line)}>
        {mode === 'timer'
          ? `Finish a math sheet to unlock the games for ${earn.earnMinutes || earn.minutes} more minutes!`
          : mode === 'sheets'
            ? `Do 1 math sheet to play ${minutesPerSheet()} minutes of games!`
            : 'Daily Math sheets only, for now.'}
      </button>
      {false && (
        <div className="gl-progress">
          <Dots done={done} />
          <span>
            {done} of {SHEETS_A_DAY} sheets done
          </span>
        </div>
      )}
      <button type="button" className="mi-sail gl-go" onClick={onSheet}>
        {mode === 'timer' || mode === 'sheets' ? 'Do a math sheet' : d.done >= SHEETS_A_DAY ? 'Do an extra sheet' : 'Do today’s sheet'}
      </button>
    </section>
  );
}

// ------------------------------------------------- stacked (Kumon-style)
// From two digits up, adding and taking away show stacked, the way they're
// done on paper (Kumon level B): the answer goes in a box under each
// column, ones first, right to left.
const COLS = ['Ones', 'Tens', 'Hundreds', 'Thousands'];
const FIRST_STACK = STEPS.findIndex((s) => s[0] === 'Two digits + one digit');
// One small nudge for the first step of a stacked question (the ones),
// never the answer. null: not a stacked question.
export function smallHint(text, stack) {
  if (!stack) return null;
  const { a, b, op } = stack;
  const a1 = a % 10;
  const b1 = b % 10;
  if (op === '−') {
    return a1 < b1
      ? `Start with the ones: ${a1} take away ${b1}? Not enough! Borrow a ten from the ${Math.floor(a / 10) % 10}, so the ones are ${a1 + 10}.`
      : `Start with the ones: ${a1} take away ${b1}. Then do the tens.`;
  }
  return a1 + b1 >= 10
    ? `Start with the ones: ${a1} + ${b1}. That's 10 or more, so carry the 1 to the tens.`
    : `Start with the ones: ${a1} + ${b1}. Then do the tens.`;
}

export function stackOf(text, step) {
  const m = /^(\d+) ([+−]) (\d+)$/.exec(text || '');
  if (!m || step < FIRST_STACK) return null;
  const a = Number(m[1]);
  const b = Number(m[3]);
  if (a < 10) return null;
  const op = m[2];
  // As many boxes as the answer has digits (no empty box in front).
  const width = Math.max(m[1].length, m[3].length, String(op === '+' ? a + b : a - b).length);
  return { a, b, op, width };
}
const digitsOf = (n, w) => String(n).padStart(w, ' ').split('').reverse(); // ones first
// Column by column, the paper way: each step's words, and what it writes
// above the columns (a carried 1, or a digit after borrowing).
export function columnSteps({ a, b, op }, { hide = false } = {}) {
  const A = String(a).split('').reverse().map(Number);
  const B = String(b).split('').reverse().map(Number);
  const n = Math.max(A.length, B.length);
  const out = [];
  if (op === '+') {
    let carry = 0;
    const above = {};
    for (let k = 0; k < n; k++) {
      const da = A[k] || 0;
      const db = B[k] || 0;
      const s = da + db + carry;
      const parts = [da, db, ...(carry ? [carry] : [])].join(' + ');
      const last = k === n - 1;
      const line = hide
        ? last
          ? `${COLS[k]}: add ${parts}. Write all of it.`
          : `${COLS[k]}: add ${parts}. If it's 10 or more, write just the ones digit and carry the 1 to the ${COLS[k + 1].toLowerCase()}.`
        : last || s < 10
          ? `${COLS[k]}: ${parts} = ${s}. Write ${s}.`
          : `${COLS[k]}: ${parts} = ${s}. Write ${s % 10}, carry the 1.`;
      carry = !last && s >= 10 ? 1 : 0;
      if (carry) above[k + 1] = '1';
      out.push({ col: k, line, above: { ...above }, strike: [] });
    }
    return out;
  }
  const T = [...A];
  const above = {};
  const strike = new Set();
  for (let k = 0; k < n; k++) {
    const db = B[k] || 0;
    let line;
    if (T[k] < db) {
      let j = k + 1;
      while (T[j] === 0) j++;
      T[j] -= 1;
      for (let m2 = k + 1; m2 < j; m2++) T[m2] = 9;
      const was = T[k];
      T[k] += 10;
      for (let m2 = k; m2 <= j; m2++) {
        above[m2] = String(T[m2]);
        strike.add(m2);
      }
      line = hide
        ? `${COLS[k]}: ${was} is less than ${db}, so take 1 from the ${COLS[j].toLowerCase()}${j > k + 1 ? ` (the ${COLS[k + 1].toLowerCase()} become 9)` : ''}. Now it's ${T[k]} − ${db}. Work it out and write it.`
        : j === k + 1
          ? `${COLS[k]}: ${was} is less than ${db}, so take 1 from the ${COLS[k + 1].toLowerCase()}. ${T[k]} − ${db} = ${T[k] - db}. Write ${T[k] - db}.`
          : `${COLS[k]}: ${was} is less than ${db}, and there are no ${COLS[k + 1].toLowerCase()}, so take 1 from the ${COLS[j].toLowerCase()}. The ${COLS[k + 1].toLowerCase()} become 9. ${T[k]} − ${db} = ${T[k] - db}. Write ${T[k] - db}.`;
    } else if (k >= B.length) {
      line = hide ? `${COLS[k]}: nothing to take away, so bring the top number down.` : T[k] ? `${COLS[k]}: nothing to take away. Write ${T[k]}.` : `${COLS[k]}: 0 left. Nothing to write.`;
    } else line = hide ? `${COLS[k]}: ${T[k]} − ${db}. Work it out and write it.` : `${COLS[k]}: ${T[k]} − ${db} = ${T[k] - db}. Write ${T[k] - db}.`;
    out.push({ col: k, line, above: { ...above }, strike: [...strike] });
  }
  return out;
}
// The stacked problem, like a sheet of paper (Kumon's iPad worksheets are
// paper you write on): adding, tap above a column to mark a carried 1;
// taking away, tap a top digit to borrow from it (it's crossed out, one
// less is written above, and the column to its right gets 10 more). The
// answer: typed ones first, or written with a finger, a digit in each box.
// mark: the Help's step (its carries and borrows show instead).
function Stack({ s, typed, cur, onPick, mark, scratch, onScratch, write, boxes, onInk }) {
  const w = s.width;
  const top = digitsOf(s.a, w);
  const bot = digitsOf(s.b, w);
  const cols = Array.from({ length: w }, (_, k) => w - 1 - k); // left to right, as place index
  const topN = (k) => Number(top[k].trim() || 0);
  // Taking away: each top digit after the borrows tapped so far.
  const after = (k) => topN(k) + (scratch.borrow[k + 1] ? 10 : 0) - (scratch.borrow[k] ? 1 : 0);
  // A column needs a borrow when its top digit is smaller than the one
  // below it (or it's a 0 that has to pass a ten on to the column that
  // needs it, like the tens in 302 − 5). 42 − 1 needs none.
  const botN = (k) => Number(bot[k].trim() || 0);
  const needs = (j) => j >= 0 && (after(j) < botN(j) || (after(j) === 0 && needs(j - 1)));
  const canBorrow = (k) => scratch.borrow[k] || (after(k) >= 1 && needs(k - 1));
  const above = {};
  const strike = new Set();
  if (mark) {
    Object.assign(above, mark.above);
    mark.strike.forEach((k) => strike.add(k));
  } else if (s.op === '+') {
    Object.keys(scratch.carry).forEach((k) => scratch.carry[k] && (above[k] = '1'));
  } else {
    cols.forEach((k) => {
      if (top[k].trim() && after(k) !== topN(k)) {
        above[k] = String(after(k));
        strike.add(k);
      }
    });
  }
  const now = (k) => (mark && mark.col === k ? ' dm-st-now' : '');
  const lastTop = String(s.a).length - 1;
  // Carry boxes only when the problem has a carry (60 + 3 has none).
  const hasCarry = s.op === '+' && (() => {
    const A = [...String(s.a)].reverse().map(Number);
    const B = [...String(s.b)].reverse().map(Number);
    let c = 0;
    for (let k = 0; k < Math.max(A.length, B.length); k++) {
      c = (A[k] || 0) + (B[k] || 0) + c >= 10 ? 1 : 0;
      if (c) return true;
    }
    return false;
  })();
  return (
    <span className="dm-stack" style={{ gridTemplateColumns: `1.1em repeat(${w}, 1.25em)` }}>
      <i />
      {cols.map((k) =>
        s.op === '+' && k >= 1 && k < w && !mark && hasCarry ? (
          <button key={`c${k}`} type="button" className={`dm-st-above dm-st-carry${above[k] ? ' dm-st-on' : ''}`} aria-label={`Carry a 1 to the ${COLS[k].toLowerCase()}`} onClick={() => onScratch({ ...scratch, carry: { ...scratch.carry, [k]: !scratch.carry[k] } })}>
            {above[k] || ''}
          </button>
        ) : (
          <i key={`c${k}`} className={`dm-st-above${now(k)}`}>{above[k] || ''}</i>
        ),
      )}
      <i />
      {cols.map((k) =>
        s.op === '−' && k >= 1 && k <= lastTop && !mark && canBorrow(k) ? (
          <button key={`a${k}`} type="button" className={`dm-st-dig${strike.has(k) ? ' dm-st-strike' : ''}`} aria-label={`Borrow from the ${COLS[k].toLowerCase()}`} onClick={() => onScratch({ ...scratch, borrow: { ...scratch.borrow, [k]: !scratch.borrow[k] } })}>
            {top[k].trim()}
          </button>
        ) : (
          <i key={`a${k}`} className={`${strike.has(k) ? 'dm-st-strike' : ''}${now(k)}`}>{top[k].trim()}</i>
        ),
      )}
      <i className="dm-st-op">{s.op}</i>
      {cols.map((k) => (
        <i key={`b${k}`} className={now(k)}>{bot[k].trim()}</i>
      ))}
      <i className="dm-st-line" style={{ gridColumn: `1 / span ${w + 1}` }} />
      <i />
      {cols.map((k) =>
        write ? (
          <InkBox key={`r${k}`} boxRef={(el) => (boxes.current[k] = el)} onInk={onInk} />
        ) : (
          <button key={`r${k}`} type="button" className={`dm-st-box${typed[k] && typed[k] !== ' ' ? ' dm-st-filled' : ''}${!mark && k === cur ? ' dm-st-next' : ''}`} aria-label={`${COLS[k]} answer box`} onClick={() => onPick?.(k)}>
            {typed[k] && typed[k] !== ' ' ? typed[k] : ''}
          </button>
        ),
      )}
    </span>
  );
}
// One answer box to write a digit in with a finger (or a pencil).
function InkBox({ boxRef, onInk }) {
  const last = useRef(null);
  const pos = (e) => {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * c.width) / r.width, y: ((e.clientY - r.top) * c.height) / r.height };
  };
  return (
    <canvas
      ref={boxRef}
      width={120}
      height={120}
      className="dm-st-box dm-st-ink"
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        last.current = pos(e);
      }}
      onPointerMove={(e) => {
        if (!last.current) return;
        const ctx = e.currentTarget.getContext('2d');
        const p = pos(e);
        ctx.strokeStyle = '#232842';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(last.current.x, last.current.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        last.current = p;
        e.currentTarget.dataset.ink = '1';
      }}
      onPointerUp={() => {
        last.current = null;
        onInk();
      }}
      onPointerCancel={() => (last.current = null)}
    />
  );
}
// The Help for a stacked problem: one column at a time, the paper way.
// Open a ten: the Singapore "rename a ten" with blocks to tap, for 2-digit
// taking away. Not enough ones? Tap a ten to open it into 10 ones. Then tap
// the ones to take away, then the tens. Every tap shows and says what
// happened; the stacked problem above gets the crossed-out ten.
export function openTenState(a, b, st) {
  const ta = Math.floor(a / 10);
  const oa = a % 10;
  const tb = Math.floor(b / 10);
  const ob = b % 10;
  const needOpen = oa < ob;
  const ones = oa + (st.opened ? 10 : 0);
  const phase = needOpen && !st.opened ? 'open' : st.took < ob ? 'ones' : st.tens < tb ? 'tens' : 'done';
  return { ta, oa, tb, ob, needOpen, ones, phase, onesLeft: ones - st.took, tensLeft: ta - (st.opened ? 1 : 0) - st.tens };
}
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export function openTenLine(a, b, st, hide = false) {
  const x = openTenState(a, b, st);
  if (x.phase === 'open') return `Take away ${plural(x.ob, 'one')}. But there ${x.oa === 1 ? 'is' : 'are'} only ${plural(x.oa, 'one')}. Not enough! Tap a ten to open it.`;
  if (x.phase === 'ones') {
    if (st.took > 0) return `${st.took}… keep going! Take away ${x.ob - st.took} more.`;
    return st.opened ? `The ten opened into 10 ones. Now there are ${x.ones} ones! Tap ${plural(x.ob, 'one')} to take away.` : `There are enough ones. Tap ${plural(x.ob, 'one')} to take away.`;
  }
  if (x.phase === 'tens') {
    if (st.tens > 0) return `Take away ${x.tb - st.tens} more ${x.tb - st.tens === 1 ? 'ten' : 'tens'}.`;
    return `${x.ob && !hide ? `${x.ones} take away ${x.ob} is ${x.onesLeft}. ` : ''}Now take away ${plural(x.tb, 'ten')}. Tap ${x.tb === 1 ? 'a ten' : 'the tens'}!`;
  }
  return hide ? 'Count the tens and the ones that are left. Then type the answer!' : `${plural(x.tensLeft, 'ten')} and ${plural(x.onesLeft, 'one')}. Now type the answer!`;
}
function OpenTen({ a, b, st, onChange, hide = false }) {
  const x = openTenState(a, b, st);
  const line = openTenLine(a, b, st, hide);
  useEffect(() => {
    speak(line);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line]);
  const go = (next) => {
    playStickerPick();
    onChange(next);
  };
  return (
    <div className="ot">
      <p className="ot-say" aria-live="polite">
        {line}
      </p>
      <div className="ot-mat">
        <div className="ot-col ot-tens">
          <b>{hide ? 'Tens' : `Tens: ${x.tensLeft}`}</b>
          <div className="ot-rods">
            {Array.from({ length: x.ta }, (_, k) => {
              const opened = st.opened && k === x.ta - 1;
              const taken = !opened && k >= x.ta - (st.opened ? 1 : 0) - st.tens;
              const can = !opened && !taken && (x.phase === 'open' || x.phase === 'tens');
              return (
                <button
                  key={k}
                  type="button"
                  className={`ot-rod${opened || taken ? ' ot-gone' : ''}${can ? ' ot-glow' : ''}`}
                  aria-label={opened ? 'opened ten' : taken ? 'ten taken away' : 'a ten'}
                  onClick={() => {
                    if (!can) return;
                    if (x.phase === 'open') go({ ...st, opened: true });
                    else go({ ...st, tens: st.tens + 1 });
                  }}
                />
              );
            })}
          </div>
        </div>
        <div className="ot-col ot-ones">
          <b>{hide ? 'Ones' : `Ones: ${x.onesLeft}`}</b>
          <div className="ot-cubes">
            {Array.from({ length: x.ones }, (_, k) => {
              const gone = k >= x.ones - st.took;
              const can = !gone && x.phase === 'ones';
              return (
                <button
                  key={k}
                  type="button"
                  className={`ot-cube${k >= x.oa ? ' ot-new' : ''}${gone ? ' ot-gone' : ''}${can ? ' ot-tap' : ''}`}
                  aria-label={gone ? 'taken away' : 'a one'}
                  onClick={() => can && go({ ...st, took: st.took + 1 })}
                />
              );
            })}
          </div>
        </div>
      </div>
      {(st.opened || st.took || st.tens) > 0 && (
        <button type="button" className="ot-again" onClick={() => onChange({ opened: false, took: 0, tens: 0 })}>
          Start over
        </button>
      )}
    </div>
  );
}

function ColumnHelp({ steps, shown, onNext, hide = false }) {
  return (
    <div className="dm-colhelp">
      <ol>
        {steps.slice(0, shown).map((x) => (
          <li key={x.col}>{x.line}</li>
        ))}
      </ol>
      {shown < steps.length ? (
        <button type="button" className="mi-sail dm-colhelp-next" onClick={onNext}>
          {shown === 0 ? (hide ? 'Show me how: start with the ones' : 'Start with the ones') : `Next: the ${COLS[shown].toLowerCase()}`}
        </button>
      ) : (
        <p className="dm-colhelp-done">Now type the answer, ones first!</p>
      )}
    </div>
  );
}

// The sheet's Help for a question in a line (not stacked): the same hints
// as the games' think card, one at a time (counters, a number bond, then
// the numbers), never the answer.
function SheetHints({ text }) {
  const steps = hintSteps(text);
  const [shown, setShown] = useState(1);
  useEffect(() => {
    if (steps[0]) speak(steps[0].line);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const cur = steps[shown - 1];
  return (
    <div className="dm-hints">
      <div className="tk-hint">
        <span className="tk-tag">
          Hint {shown} of {steps.length} · {cur.tag}
        </span>
        {cur.pic && <div className="tk-pic">{cur.pic}</div>}
        <button type="button" className="tk-line dm-hints-say" onClick={() => speak(cur.line)}>
          {cur.line}
        </button>
      </div>
      {steps.length > 1 && (
        <div className="dm-hints-row">
          <div className="tk-chips">
            {steps.map((x, k) => (
              <button
                key={x.tag}
                type="button"
                className={k < shown ? 'tk-on' : ''}
                onClick={() => {
                  setShown(k + 1);
                  speak(x.line);
                }}
              >
                {k + 1} {x.tag}
              </button>
            ))}
          </div>
          {shown < steps.length && (
            <button
              type="button"
              className="tk-next"
              onClick={() => {
                setShown(shown + 1);
                speak(steps[shown].line);
              }}
            >
              Next hint
            </button>
          )}
        </div>
      )}
    </div>
  );
}
