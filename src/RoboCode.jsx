import { useEffect, useRef, useState } from 'react';
import { Confetti } from './Celebrate.jsx';
import { playCorrectChime, playIncorrectBuzz, playStickerPick, playStickerStick, speak } from './sound.js';

// Robo Code: a first coding game. Put arrow blocks in order (that's the
// code), then press Run, and the robot follows them one by one to the star.
// Bump into a rock or the edge? Find the block that went wrong and fix it
// (that's debugging). From level 7, tap a block to repeat it: ×2, ×3, ×4
// (that's a loop), with fewer blocks allowed. Progress is kept per player.

// Each level: the map (R robot, S star, # rock, . empty), what Pip says,
// and the most blocks allowed (loops needed when it's small).
const LEVELS = [
  { map: ['.....', '.....', 'R.S..', '.....', '.....'], say: 'Help the robot get to the star! Tap the arrow that goes right, two times. Then tap Run!' },
  { map: ['..R..', '.....', '..S..', '.....', '.....'], say: 'This time the star is down. Which arrow goes down?' },
  { map: ['R....', '.....', '..S..', '.....', '.....'], say: 'Go right, then go down. The order of the blocks matters!' },
  { map: ['.....', '.....', 'R#S..', '.....', '.....'], say: 'A rock is in the way! Go around it.' },
  { map: ['S....', '.##..', '..#..', '....R', '.....'], say: 'Find a way to the star. There is more than one way!' },
  { map: ['.....', '.#.#.', 'R#S#.', '.#.#.', '.....'], say: 'Rocks everywhere! Plan your path, then Run.' },
  { map: ['.....', '.....', 'R...S', '.....', '.....'], max: 1, say: 'New trick! Only one block this time. Tap the block after you add it, to make it repeat. Right times four! That is called a loop.' },
  { map: ['R....', '.....', '.....', '....S', '.....'], max: 2, say: 'Two blocks only! Use loops: tap a block to repeat it.' },
  { map: ['R#...', '.#.#.', '.#.#.', '...#S', '.....'], max: 5, say: 'A twisty path! Loops make your code short.' },
  { map: ['....S', '.###.', '.#...', '.#.##', 'R#...'], max: 6, say: 'Up the tower! Five blocks or six. Can you do it?' },
  { map: ['S#...', '.#.#.', '.#.#.', '.#.#.', '...#R'], max: 6, say: 'A snake path! Up, over, down, over, up.' },
  { map: ['R....', '####.', 'S....', '.####', '.....'], max: 4, say: 'Last level! Zig and zag to the star. You are a real coder!' },
];
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const SAY_DIR = { up: 'up', down: 'down', left: 'left', right: 'right' };
const MAX_BLOCKS = 12;

const KEY = 'mathpop-robo-code-v1';
const readDone = (id) => {
  try {
    return (JSON.parse(localStorage.getItem(KEY)) || {})[id] || 0;
  } catch {
    return 0;
  }
};
const saveDone = (id, n) => {
  try {
    const all = JSON.parse(localStorage.getItem(KEY)) || {};
    all[id] = Math.max(all[id] || 0, n);
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* private mode */
  }
};
function find(map, ch) {
  for (let y = 0; y < map.length; y++) {
    const x = map[y].indexOf(ch);
    if (x >= 0) return [x, y];
  }
  return null;
}

function Arrow({ dir, size = 30 }) {
  const rot = { up: 0, right: 90, down: 180, left: 270 }[dir];
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" style={{ transform: `rotate(${rot}deg)` }}>
      <path d="M12 3 L20 12 H15 V21 H9 V12 H4 Z" fill="currentColor" />
    </svg>
  );
}
function Robot({ sad }) {
  return (
    <svg viewBox="0 0 40 40" className="rc-robot-svg" aria-hidden="true">
      <line x1="20" y1="3" x2="20" y2="9" stroke="#334155" strokeWidth="2.5" />
      <circle cx="20" cy="3.5" r="2.8" fill="#f43f5e" />
      <rect x="7" y="9" width="26" height="22" rx="7" fill="#38bdf8" stroke="#0369a1" strokeWidth="2" />
      <circle cx="15" cy="19" r="3.4" fill="#fff" />
      <circle cx="25" cy="19" r="3.4" fill="#fff" />
      <circle cx="15" cy="19" r="1.7" fill="#0f172a" />
      <circle cx="25" cy="19" r="1.7" fill="#0f172a" />
      <path d={sad ? 'M15 27 q5 -4 10 0' : 'M15 25 q5 4 10 0'} stroke="#0f172a" strokeWidth="2" fill="none" strokeLinecap="round" />
      <rect x="11" y="31" width="5" height="5" rx="1.5" fill="#0369a1" />
      <rect x="24" y="31" width="5" height="5" rx="1.5" fill="#0369a1" />
    </svg>
  );
}

function Level({ n, onWin, onMenu }) {
  const L = LEVELS[n];
  const start = find(L.map, 'R');
  const goal = find(L.map, 'S');
  const max = L.max || MAX_BLOCKS;
  const loops = n >= 6;
  const [code, setCode] = useState([]);
  const [pos, setPos] = useState(start);
  const [at, setAt] = useState(-1); // the block running now
  const [state, setState] = useState('edit'); // edit | run | bump | short | win
  const run = useRef(0);
  useEffect(() => {
    speak(L.say);
    return () => {
      run.current += 1;
    };
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps

  const editing = state === 'edit' || state === 'bump' || state === 'short';
  function reset() {
    run.current += 1;
    setPos(start);
    setAt(-1);
    setState('edit');
  }
  function add(dir) {
    if (!editing) return;
    if (code.length >= max) {
      speak(loops ? `Only ${max} ${max === 1 ? 'block' : 'blocks'}! Tap a block to make it repeat.` : 'That is a lot of blocks!');
      return;
    }
    reset();
    playStickerPick();
    speak(SAY_DIR[dir]);
    setCode([...code, { dir, times: 1 }]);
  }
  function tapBlock(i) {
    if (!editing || !loops) return;
    reset();
    playStickerPick();
    const times = code[i].times >= 4 ? 1 : code[i].times + 1;
    speak(times === 1 ? SAY_DIR[code[i].dir] : `${SAY_DIR[code[i].dir]}, ${times} times`);
    setCode(code.map((b, k) => (k === i ? { ...b, times } : b)));
  }
  function undo() {
    if (!editing || !code.length) return;
    reset();
    playStickerPick();
    setCode(code.slice(0, -1));
  }
  async function go() {
    if (!code.length || state === 'run') return;
    run.current += 1;
    const id = run.current;
    setState('run');
    let [x, y] = start;
    setPos([x, y]);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await wait(250);
    for (let i = 0; i < code.length; i++) {
      setAt(i);
      for (let t = 0; t < code[i].times; t++) {
        if (run.current !== id) return;
        const [dx, dy] = DIRS[code[i].dir];
        const nx = x + dx;
        const ny = y + dy;
        if (ny < 0 || ny >= L.map.length || nx < 0 || nx >= L.map[0].length || L.map[ny][nx] === '#') {
          playIncorrectBuzz();
          setState('bump');
          speak('Bump! The robot can’t go there. Look at the glowing block and fix your code.');
          return;
        }
        x = nx;
        y = ny;
        setPos([x, y]);
        playStickerPick();
        await wait(420);
      }
    }
    if (run.current !== id) return;
    if (x === goal[0] && y === goal[1]) {
      setState('win');
      playCorrectChime();
      playStickerStick();
      speak(n + 1 < LEVELS.length ? 'You did it! Your code works!' : 'You finished every level! You are a real coder!');
      onWin();
    } else {
      setAt(-1);
      setState('short');
      playIncorrectBuzz();
      speak('So close! The robot stopped before the star. Add more blocks.');
    }
  }

  const blocksUsed = code.length;
  return (
    <div className="game game-pz rc-game">
      {state === 'win' && <Confetti pieces={60} />}
      <div className="rc-top">
        <button type="button" className="rc-level" onClick={onMenu}>
          Level {n + 1}
        </button>
        <button type="button" className="rc-say" onClick={() => speak(L.say)}>
          {L.say}
        </button>
      </div>
      <div className="rc-board" style={{ gridTemplateColumns: `repeat(${L.map[0].length}, 1fr)` }}>
        {L.map.map((row, y) =>
          [...row].map((c, x) => (
            <span key={`${x}-${y}`} className={`rc-cell${c === '#' ? ' rc-rock' : ''}`}>
              {c === 'S' && <span className="rc-star">★</span>}
              {pos[0] === x && pos[1] === y && (
                <span className={`rc-robot${state === 'bump' ? ' rc-bump' : ''}${state === 'win' ? ' rc-happy' : ''}`}>
                  <Robot sad={state === 'bump'} />
                </span>
              )}
            </span>
          )),
        )}
      </div>
      {/* The code: the blocks in order. */}
      <div className="rc-code-wrap">
        <div className="rc-code-head">
          <b>My code</b>
          <small>
            {blocksUsed} of {max} {max === 1 ? 'block' : 'blocks'}
            {loops ? ' · tap a block to repeat it' : ''}
          </small>
        </div>
        <div className="rc-code" aria-label="My code">
          {code.length === 0 && <span className="rc-empty">Tap the arrows below to add blocks</span>}
          {code.map((b, i) => (
            <button
              key={i}
              type="button"
              className={`rc-block rc-${b.dir}${at === i ? ' rc-on' : ''}${state === 'bump' && at === i ? ' rc-bad' : ''}`}
              onClick={() => tapBlock(i)}
              aria-label={`${SAY_DIR[b.dir]}${b.times > 1 ? ` ${b.times} times` : ''}`}
            >
              <Arrow dir={b.dir} size={24} />
              {b.times > 1 && <b>×{b.times}</b>}
            </button>
          ))}
        </div>
      </div>
      {state === 'win' ? (
        <div className="rc-actions">
          {n + 1 < LEVELS.length ? (
            <button type="button" className="mi-sail rc-run" onClick={() => onMenu(n + 1)}>
              Next level
            </button>
          ) : (
            <button type="button" className="mi-sail rc-run" onClick={() => onMenu()}>
              All done!
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="rc-pad" role="group" aria-label="Arrow blocks">
            {['left', 'up', 'down', 'right'].map((d) => (
              <button key={d} type="button" className={`rc-key rc-${d}`} onClick={() => add(d)} aria-label={`Add ${d}`} disabled={state === 'run'}>
                <Arrow dir={d} />
              </button>
            ))}
          </div>
          <div className="rc-actions">
            <button type="button" className="rc-undo" onClick={undo} disabled={!code.length || state === 'run'} aria-label="Take away the last block">
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                <path d="M9 7H4V2M4 7a9 9 0 1 1-1 7" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button type="button" className="mi-sail rc-run" onClick={state === 'edit' || state === 'run' ? go : reset} disabled={!code.length || state === 'run'}>
              {state === 'run' ? 'Running…' : state === 'edit' ? '▶ Run' : 'Try again'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function RoboCode({ onEnd, playerId = 'guest' }) {
  const [done, setDone] = useState(() => readDone(playerId));
  const [level, setLevel] = useState(null);
  const [won, setWon] = useState(0);
  useEffect(() => {
    if (level === null) speak('Robo Code! Give the robot your code, and help it reach the star.');
  }, [level]);
  if (level !== null)
    return (
      <Level
        key={level}
        n={level}
        onWin={() => {
          saveDone(playerId, level + 1);
          setDone(readDone(playerId));
          setWon((w) => w + 1);
        }}
        onMenu={(next) => setLevel(typeof next === 'number' ? next : null)}
      />
    );
  return (
    <div className="game game-pz rc-menu">
      <div className="rc-hero">
        <Robot />
        <div>
          <b>Robo Code</b>
          <small>Line up the arrows. Press Run. The robot follows your code!</small>
        </div>
      </div>
      <div className="rc-levels">
        {LEVELS.map((l, i) => (
          <button key={i} type="button" className={`rc-lv${i < done ? ' rc-lv-done' : ''}${i === done ? ' rc-lv-next' : ''}`} disabled={i > done} onClick={() => setLevel(i)}>
            {i < done ? '★' : i + 1}
            {i === 6 && <small>loops</small>}
          </button>
        ))}
      </div>
      <button type="button" className="mi-sail rc-run" onClick={() => setLevel(Math.min(done, LEVELS.length - 1))}>
        {done ? (done >= LEVELS.length ? 'Play again' : `Play level ${done + 1}`) : 'Start'}
      </button>
      <div className="dm-actions">
        <button type="button" className="bakery-btn" onClick={() => onEnd(won)}>
          Done
        </button>
      </div>
    </div>
  );
}
