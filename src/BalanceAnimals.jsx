import { useEffect, useRef, useState } from 'react';
import { ANIMAL_COLOR, WEIGHT, animalSvg } from './animalArt.js';
import { Confetti } from './Celebrate.jsx';
import { useSgSettings } from './sgMode.js';
import { playBubblePop, playCorrectChime, playIncorrectBuzz, playStickerPick, playStickerStick, speak } from './sound.js';

// Balance the Animals: some animals sit on one side of a seesaw; tap
// animals onto the other side until both weigh the same. Too much and the
// last one tumbles off (nothing is lost). Each animal always weighs the
// same. When it balances, the math shows (8 = 5 + 3) and the next puzzle
// comes by itself: puzzles are made on the spot, so they never run out.
//
// Every balance earns an apple, and five apples bring a new animal to live
// in the player's park (then a party hat for each). After a while the
// animals get sleepy and the game ends, so there's a natural place to stop.

const PARK = ['fox', 'bunny', 'penguin', 'panda', 'koala', 'lion', 'tiger', 'monkey', 'owl', 'hippo', 'unicorn', 'dragon'];
const NAMES = Object.keys(WEIGHT);
const PER_ANIMAL = 5; // apples
const PRIZES = PARK.length * 2; // every animal, then every hat
const NIGHT_AFTER = 20; // puzzles...
const NIGHT_MINUTES = 10; // ...or minutes, whichever comes first
const LOTS = 4; // a pile this big sits two across

// How hard: 0-2 makes 3 to 5, 3-5 makes 6 to 10, 6-8 makes 11 to 20,
// 9-11 is times (equal animals). Each grade has the range it moves in:
// [easiest, where it starts, hardest].
const RANGE = { p: [0, 0, 2], k: [1, 2, 5], 1: [3, 4, 8], 2: [5, 6, 10], 3: [8, 9, 11], 4: [8, 10, 11] };
const rangeOf = (grade) => RANGE[grade] || RANGE[1];

// Kept for each player (and synced with the family account, familySync.js):
// { apples, stage: { [grade]: 0-11 } }. Apples only ever go up, so two
// phones put together keep the most; the park is worked out from them.
const SAVE_KEY = 'mathpop-animals-v1';
function readAll() {
  try {
    const v = JSON.parse(localStorage.getItem(SAVE_KEY));
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}
function loadPark(playerId) {
  const own = readAll()[playerId];
  return { apples: own?.apples || 0, stage: own?.stage || {} };
}
function savePark(playerId, park) {
  const all = readAll();
  all[playerId] = park;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(all));
  } catch {
    /* private mode */
  }
}
const prizesFor = (apples) => Math.min(PRIZES, Math.floor(apples / PER_ANIMAL));

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[rnd(0, a.length - 1)];
function mix(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const sum = (a) => a.reduce((t, k) => t + WEIGHT[k], 0);

let made = 0;
// One puzzle: the answer is chosen first, so there is always a way. The
// animals waiting are never the ones already on the seesaw.
export function makePuzzle(stage, recent = []) {
  const level = Math.floor(stage / 3);
  const sub = stage % 3;
  const times = level === 3;
  for (let n = 0; n < 6000; n++) {
    let answer;
    let left;
    let tray;
    if (times) {
      const k = pick(NAMES.slice(1, [5, 7, 9][sub]));
      answer = Array(rnd(2, 3 + sub)).fill(k);
      left = Array.from({ length: rnd(1, 3) }, () => pick(NAMES.slice(2)));
      tray = [...answer, k];
      if (sum(answer) > 30) continue;
    } else {
      const [lo, hi] = [[3, 5], [6, 10], [11, 20]][level];
      const count = level === 0 ? (sub === 2 ? rnd(2, 3) : 2) : sub === 0 ? 2 : sub === 1 ? rnd(2, 3) : 3;
      const onLeft = level === 2 ? 2 : sub === 0 ? 1 : rnd(1, 2);
      answer = Array.from({ length: count }, () => pick(NAMES));
      left = Array.from({ length: onLeft }, () => pick(NAMES));
      const total = sum(answer);
      if (total < lo || total > hi) continue;
      tray = [...answer];
      const extra = level === 0 || sub === 2 ? 1 : 2;
      for (let e = 0; e < extra; e++) tray.push(pick(NAMES.filter((a) => WEIGHT[a] <= total)));
      if (tray.some((a) => tray.filter((b) => b === a).length > 2)) continue;
    }
    if (sum(left) !== sum(answer) || tray.some((a) => left.includes(a))) continue;
    const key = `${[...left].sort()}|${[...answer].sort()}`;
    if (n < 3000 && recent.includes(key)) continue;
    return { id: ++made, key, times, left: left.sort((a, b) => WEIGHT[b] - WEIGHT[a]), tray: mix(tray) };
  }
  return { id: ++made, key: '', times: false, left: ['cat'], tray: ['turtle', 'frog', 'mouse'] };
}

const Art = ({ k, className, ...look }) => <g className={className} dangerouslySetInnerHTML={{ __html: animalSvg(k, look) }} />;
const wide = (k) => 58 + WEIGHT[k] * 5.2;

// Where each animal in a pile sits: one on another, or two piles side by
// side for a big group. Squashed ones shut their eyes.
function pile(list, cx, calm) {
  const two = list.length >= LOTS;
  const high = [0, 0];
  return list.map((k, i) => {
    const col = two ? i % 2 : 0;
    const w = wide(k);
    const s = w / 100;
    const x = cx + (two ? (col ? 46 : -46) : 0);
    const y = -8 - high[col] - 79 * s;
    high[col] += 70 * s;
    const above = sum(list.filter((_, j) => j > i && (!two || j % 2 === col)));
    return { style: { transform: `translate(${x - w / 2}px, ${y}px) scale(${s})` }, squashed: !calm && above > WEIGHT[k] };
  });
}

function Apple({ on, fresh }) {
  return (
    <svg className={fresh ? 'ba-new' : undefined} viewBox="0 0 24 24" opacity={on ? 1 : 0.3} aria-hidden="true">
      <path d="M12 7Q4 3 3 12T9 22q3-1 6 0 6-1 6-10T12 7" fill={on ? '#e5484d' : '#8a94a8'} />
      <path d="M12 7q0-4 3-6" fill="none" stroke={on ? '#7d5230' : '#8a94a8'} strokeWidth="2" strokeLinecap="round" />
      <path d="M13 5q5-4 7 0-4 3-7 0" fill={on ? '#2fae6b' : '#8a94a8'} />
    </svg>
  );
}

// The bar at the top: who is next, and the apples so far. Tap for the park.
function Goal({ apples, fresh, onOpen }) {
  // The fifth apple just landed: all five show, and it's still this animal.
  const landed = fresh && apples % PER_ANIMAL === 0;
  const prizes = prizesFor(landed ? apples - 1 : apples);
  const food = landed ? PER_ANIMAL : apples % PER_ANIMAL;
  const left = PER_ANIMAL - food;
  const full = prizes >= PRIZES;
  const hats = prizes >= PARK.length;
  const k = full ? 'dragon' : PARK[prizes % PARK.length];
  return (
    <button type="button" className="ba-goal" onClick={onOpen}>
      <svg viewBox="-16 -34 132 120" aria-hidden="true">
        <Art k={k} hat={hats} shadow={hats ? '' : '#b3bccd'} />
      </svg>
      <span>
        <b>{full ? 'Your park is full!' : landed ? (hats ? `A hat for the ${k}!` : `Here comes the ${k}!`) : hats ? `${left} more for the ${k}’s hat` : `${left} more to meet the ${k}`}</b>
        <span className="ba-food" aria-hidden="true">
          {Array.from({ length: PER_ANIMAL }, (_, n) => (
            <Apple key={n} on={n < food} fresh={fresh && n === food - 1} />
          ))}
        </span>
      </span>
    </button>
  );
}

// The park: everyone who has moved in, and a shadow of who's next.
// arrived: the prize that just came (-1: only visiting).
function Park({ prizes, arrived, night, title, onPet, children }) {
  const [hop, setHop] = useState({ i: -1, n: 0 });
  const shown = night && !prizes ? ['cow', 'cat'] : PARK;
  return (
    <div className={`ba-park${night ? ' ba-night' : ''}`}>
      <h2 className="ba-say" aria-live="polite">
        {title}
      </h2>
      <svg className="ba-scene" viewBox="0 0 390 500" preserveAspectRatio="xMidYMax meet" role="group" aria-label="Animal park">
        {night ? (
          <g fill="#fff">
            <circle cx="330" cy="36" r="27" fill="#ffe9a8" />
            <circle cx="319" cy="29" r="24" fill="#26306b" />
            {[[40, 20], [96, 52], [150, 12], [206, 46], [262, 18], [20, 66], [-90, 40], [470, 60], [-180, 10], [560, 20]].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="2.2" />
            ))}
          </g>
        ) : (
          <circle cx="335" cy="40" r="28" fill="#ffd84a" />
        )}
        <path d="M-2000 130Q-500 60 60 112T900 100 2400 130V1500H-2000z" fill={night ? '#3f7a63' : '#a6dd7a'} />
        <path d="M-2000 215Q-300 175 195 205T2400 195V1500H-2000z" fill={night ? '#356c58' : '#8ed06a'} />
        <g fill={night ? '#2a5c4b' : '#4fae55'}>
          <path d="M22 112h8v24h-8zM350 104h8v24h-8z" fill={night ? '#5b4334' : '#96613c'} />
          <circle cx="26" cy="86" r="30" />
          <circle cx="354" cy="80" r="28" />
        </g>
        <ellipse cx="200" cy="260" rx="74" ry="18" fill={night ? '#4a78ad' : '#7fd0f2'} />
        <ellipse cx="190" cy="256" rx="40" ry="7" fill={night ? '#6d98c8' : '#b4e6fa'} />
        {shown.map((k, i) => {
          const here = i < prizes || shown !== PARK;
          if (!here && (i !== prizes || night)) return null;
          const row = Math.floor(i / 4);
          const s = 0.66 + row * 0.1;
          const x = 52 + (i % 4) * 94 + (row % 2 ? 6 : -2);
          const y = [212, 330, 455][row] + (i % 2) * 14;
          const at = { transform: `translate(${x - 50 * s}px, ${y - 79 * s}px) scale(${s})` };
          if (!here)
            return (
              <g key={k} style={at} opacity="0.75">
                <Art k={k} shadow="#5f9b52" />
              </g>
            );
          const isNew = arrived >= 0 && (arrived >= PRIZES || arrived % PARK.length === i);
          const pet = () => {
            setHop({ i, n: hop.n + 1 });
            onPet();
          };
          return (
            <g key={k} style={at} {...(night ? {} : { role: 'button', tabIndex: 0, 'aria-label': k, onClick: pet, onKeyDown: (e) => (e.key === 'Enter' || e.key === ' ') && pet() })}>
              <Art key={hop.i === i ? hop.n : 0} k={k} hat={prizes > PARK.length + i} asleep={night} className={night ? 'ba-breathe' : hop.i === i ? 'ba-hop' : isNew ? 'ba-walk' : undefined} />
            </g>
          );
        })}
      </svg>
      <div className="ba-park-foot">{children}</div>
    </div>
  );
}

// Singapore bars: both sides as bars, and how much is still missing.
function Bars({ left, right }) {
  const missing = sum(left) - sum(right);
  const seg = (k, i) => (
    <span key={i} style={{ flexGrow: WEIGHT[k], background: ANIMAL_COLOR[k], color: k === 'turtle' || k === 'bear' ? '#fff' : undefined }} className={k === 'cow' ? 'ba-white' : undefined}>
      {WEIGHT[k]}
    </span>
  );
  return (
    <div className="ba-bars">
      <div>{left.map(seg)}</div>
      <div>
        {right.map(seg)}
        {missing > 0 && (
          <span className="ba-missing" style={{ flexGrow: missing }}>
            ?
          </span>
        )}
      </div>
    </div>
  );
}

const SAME = 'Make both sides the same';
const askFor = (puzzle) => (puzzle.times ? `How many ${puzzle.tray[0]}s make it balance?` : SAME);

export default function BalanceAnimals({ grade, onEnd, playerId = 'guest' }) {
  const [low, first, high] = rangeOf(grade);
  const [park, setPark] = useState(() => loadPark(playerId));
  const sg = useSgSettings();
  const stageOf = (p) => Math.min(high, Math.max(low, p.stage[grade] ?? first));
  const recent = useRef([]);
  const count = useRef(0); // balanced this game
  const clean = useRef(0); // in a row with no tumble
  const began = useRef(Date.now());
  const ended = useRef(false);
  function nextPuzzle(stage) {
    // In among the times puzzles, every third is adding to 20, for variety.
    const p = makePuzzle(stage >= 9 && count.current % 3 === 2 ? 8 : stage, recent.current);
    recent.current = [...recent.current, p.key].slice(stage < 3 ? -3 : -10);
    return p;
  }
  const [puzzle, setPuzzle] = useState(() => nextPuzzle(stageOf(park)));
  const [on, setOn] = useState([]); // places in the tray, bottom first
  const [phase, setPhase] = useState('play'); // play, tip, fly, win, leave, park, night
  const [visiting, setVisiting] = useState(false); // looking at the park in between
  const [arrived, setArrived] = useState(-1);
  const [line, setLine] = useState(() => askFor(puzzle));
  const [picture, setPicture] = useState(false);
  const [falls, setFalls] = useState(0);
  const [fresh, setFresh] = useState(false);

  const timers = useRef([]);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  const quiet = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => quiet, []);
  useEffect(() => {
    speak(puzzle.times ? askFor(puzzle) : 'Make both sides the same! Tap the animals.');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Another phone's apples came in while playing.
  useEffect(() => {
    const again = () => setPark(loadPark(playerId));
    window.addEventListener('mathpop-family-synced', again);
    return () => window.removeEventListener('mathpop-family-synced', again);
  }, [playerId]);

  const right = on.map((i) => puzzle.tray[i]);
  const target = sum(puzzle.left);

  function start(stage) {
    const p = nextPuzzle(stage);
    setPuzzle(p);
    setOn([]);
    setFalls(0);
    setFresh(false);
    setLine(askFor(p));
    setPhase('play');
    if (p.times) speak(askFor(p));
  }
  function goNext(stage) {
    const sleepy = count.current >= NIGHT_AFTER || Date.now() - began.current > NIGHT_MINUTES * 60000;
    if (!sleepy) return start(stage);
    setPhase('night');
    speak('The animals are sleepy. Good night!');
    later(finish, 4200);
    return undefined;
  }
  function finish() {
    if (ended.current) return;
    ended.current = true;
    quiet();
    onEnd(count.current);
  }

  function put(i) {
    if (phase !== 'play' || on.includes(i)) return;
    const next = [...on, i];
    const total = sum(next.map((n) => puzzle.tray[n]));
    setOn(next);
    playBubblePop();
    if (total > target) {
      setPhase('tip');
      setLine(`Whoa! ${total} is more than ${target}.`);
      later(() => {
        playIncorrectBuzz();
        setPhase('fly');
      }, 750);
      later(() => {
        const f = falls + 1;
        setFalls(f);
        setOn(on);
        setPhase('play');
        setLine('Too heavy! Try another one');
        speak('Too heavy! Try another one.');
        if (f > 1 && sg.bars && sg.hintAfterMiss) setPicture(true);
      }, 1650);
      return;
    }
    if (total === target) {
      win(next.map((n) => puzzle.tray[n]));
      return;
    }
    const waiting = puzzle.tray.filter((_, n) => !next.includes(n));
    const stuck = !waiting.some((k) => WEIGHT[k] <= target - total);
    setLine(stuck ? 'Tap an animal to take it off' : `${total} so far. Keep going!`);
    if (stuck) speak('Hmm! Tap an animal to take it off.');
  }
  function takeOff(i) {
    if (phase !== 'play') return;
    const next = on.filter((n) => n !== i);
    playStickerPick();
    setOn(next);
    setLine(next.length ? `${sum(next.map((n) => puzzle.tray[n]))} so far. Keep going!` : askFor(puzzle));
  }

  function win(side) {
    setPhase('win');
    count.current += 1;
    // Three in a row with no tumble: a step harder. Two tumbles in one
    // puzzle: a step easier.
    const saved = loadPark(playerId);
    let stage = stageOf(saved);
    clean.current = falls ? 0 : clean.current + 1;
    if (falls > 1) stage = Math.max(low, stage - 1);
    else if (clean.current >= 3) {
      clean.current = 0;
      stage = Math.min(high, stage + 1);
    }
    // Saved straight away, so leaving now never loses the apple.
    const after = { ...saved, apples: saved.apples + 1, stage: { ...saved.stage, [grade]: stage } };
    savePark(playerId, after);
    const w = (k) => WEIGHT[k];
    const math = `${puzzle.left.map(w).join(' + ')} = ${puzzle.times ? `${side.length} × ${w(side[0])}` : side.map(w).join(' + ')}`;
    setLine(math);
    speak(`${math}!`);
    later(() => {
      playCorrectChime();
      setPark(after);
      setFresh(true);
    }, 350);
    later(() => setPhase('leave'), 2900);
    later(() => {
      const newOne = after.apples % PER_ANIMAL === 0;
      if (!newOne) {
        goNext(stage);
        return;
      }
      const prize = after.apples / PER_ANIMAL - 1;
      setArrived(prize);
      setPhase('park');
      playStickerStick();
      speak(arrival(prize));
      later(() => leavePark(stage), 4800);
    }, 3200);
  }
  const arrival = (n) => (n >= PRIZES ? 'The whole park says hooray!' : n >= PARK.length ? `A party hat for the ${PARK[n - PARK.length]}!` : `The ${PARK[n]} moved in!`);
  function leavePark(stage = stageOf(park)) {
    quiet();
    setArrived(-1);
    goNext(stage);
  }

  const prizes = prizesFor(park.apples);
  if (phase === 'night')
    return (
      <div className="ba">
        <Park prizes={prizes} arrived={-1} night title={`Good night! You balanced ${count.current}.`}>
          <button type="button" className="ba-big" onClick={finish}>
            Good night!
          </button>
        </Park>
      </div>
    );
  if (phase === 'park' || visiting)
    return (
      <div className="ba">
        <Park
          prizes={prizes}
          arrived={arrived}
          title={phase === 'park' ? arrival(arrived) : prizes ? 'Your animal park' : 'Who will move in first?'}
          onPet={() => {
            // Playing with the animals: stay until they tap Keep playing.
            if (phase === 'park') quiet();
            playStickerPick();
          }}
        >
          <button type="button" className="ba-big" onClick={() => (phase === 'park' ? leavePark() : setVisiting(false))}>
            Keep playing
          </button>
        </Park>
      </div>
    );

  const won = phase === 'win' || phase === 'leave';
  const off = sum(right) - target;
  const tilt = off ? Math.max(-13, Math.min(13, off * 1.6 + Math.sign(off) * 2)) : 0;
  const mood = (falling) => (phase === 'leave' ? 'ba-off' : falling ? 'ba-fly' : won && fresh ? 'ba-joy' : 'ba-drop');
  const leftAt = pile(puzzle.left, -100, won);
  const rightAt = pile(right, 100, won);
  return (
    <div className="ba">
      {phase === 'win' && fresh && <Confetti />}
      <Goal
        apples={park.apples}
        fresh={fresh}
        onOpen={() => {
          if (phase !== 'play') return;
          playStickerPick();
          setVisiting(true);
        }}
      />
      <h2 className="ba-say" aria-live="polite">
        {line}
      </h2>
      <div className="ba-main">
        <svg className="ba-stage" viewBox="0 0 390 400" preserveAspectRatio="xMidYMax meet" role="group" aria-label="Seesaw">
          <circle cx="345" cy="48" r="30" fill="#ffd84a" />
          <path d="M-2000 330Q-600 250 40 312T900 300 2400 330V900H-2000z" fill="#a6dd7a" />
          <path d="M-2000 366Q-300 330 195 362T2400 350V900H-2000z" fill="#6cc25a" />
          <path d="M195 318 232 384H158z" fill="#f2a516" />
          <path d="M195 318 206 384H158z" fill="#ffc23d" />
          <g transform="translate(195 318)">
            <g className="ba-beam" style={{ transform: `rotate(${tilt}deg)` }}>
              <rect x="-184" y="-8" width="368" height="16" rx="8" fill="#e5484d" />
              <rect x="-184" y="-8" width="368" height="6" rx="3" fill="#f47176" />
              {puzzle.left.map((k, i) => (
                <g key={`${puzzle.id}-l${i}`} className={`ba-animal${leftAt[i].squashed ? ' ba-squash' : ''}`} style={leftAt[i].style} role="img" aria-label={`${k}, weighs ${WEIGHT[k]}`}>
                  <Art k={k} weight={WEIGHT[k]} className={mood(false)} />
                </g>
              ))}
              {on.map((i, at) => {
                const k = puzzle.tray[i];
                return (
                  <g
                    key={`${puzzle.id}-r${i}`}
                    className={`ba-animal ba-tap${rightAt[at].squashed ? ' ba-squash' : ''}`}
                    style={rightAt[at].style}
                    role="button"
                    tabIndex={0}
                    aria-label={`Take off the ${k}`}
                    onClick={() => takeOff(i)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && takeOff(i)}
                  >
                    <Art k={k} weight={WEIGHT[k]} className={mood(phase === 'fly' && at === on.length - 1)} />
                  </g>
                );
              })}
              <circle r="9" fill="#fff" />
            </g>
          </g>
        </svg>
      </div>
      <div className="ba-foot">
        <div className="ba-tray">
          {puzzle.tray.map((k, i) => {
            const z = 106 / wide(k);
            return (
              <button key={`${puzzle.id}-${i}`} type="button" className={on.includes(i) ? 'ba-gone' : undefined} data-weight={WEIGHT[k]} aria-label={`${k}, weighs ${WEIGHT[k]}`} onClick={() => put(i)}>
                <svg viewBox={`${50 - 50 * z} ${80 - 94 * z} ${100 * z} ${96 * z}`} aria-hidden="true">
                  <Art k={k} weight={WEIGHT[k]} />
                </svg>
              </button>
            );
          })}
        </div>
        {sg.bars && picture && <Bars left={puzzle.left} right={right} />}
        {sg.bars && (
          <button
            type="button"
            className={`ba-soft${won ? ' ba-calm' : ''}`}
            onClick={() => {
              playStickerPick();
              setPicture(!picture);
            }}
          >
            {picture ? 'Hide the picture' : 'Show me a picture'}
          </button>
        )}
      </div>
    </div>
  );
}
