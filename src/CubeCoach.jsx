import { useEffect, useRef, useState } from 'react';
import Pip from './Pip.jsx';
import { playCorrectChime, playStickerPick, playStickerStick, speak, stopSpeaking } from './sound.js';
import { setBackHandler } from './backButton.js';
import { ARROW, COLORS, SAY, apply, invert, isSolved, moves, moving, parseMove, solved, turn } from './cube.js';

// Cube Coach: how to solve a 3 × 3 color cube, for kids who can't read
// yet. Ten short lessons (the beginner's method: daisy, white cross, white
// corners, middle edges, yellow cross, yellow edges, yellow corners),
// every page said out loud, with a 3D cube that shows each turn: watch it
// all, or one turn at a time to copy on a real cube. Pieces that don't
// matter yet are grey.

// Which pieces are in color (by their home: white is up when solved).
const FOCUS = {
  all: () => true,
  whiteEdges: (h) => h.y === 1 && Math.abs(h.x) + Math.abs(h.z) === 1,
  whiteLayer: (h) => h.y === 1,
  twoLayers: (h) => h.y >= 0,
  yellowCross: (h) => h.y >= 0 || (h.y === -1 && Math.abs(h.x) + Math.abs(h.z) === 1),
};
const DAISY = 'x2 F2 R2 B2 L2';
const MAGIC = "R U R' U'";
const RIGHT_TRICK = "U R U' R' U' F' U F";
const LEFT_TRICK = "U' L' U L U F U' F'";
const YELLOW_CROSS = "F R U R' U' F'";
const YELLOW_EDGES = "R U R' U R U2 R' U";
const CORNER_HOMES = "U R U' L' U R' U' L";
const TWIST = "R' D' R D R' D' R D U R' D' R D R' D' R D R' D' R D R' D' R D U'";

// [title, color, pages]; a page: { say, start (turns from solved, white
// up), play (turns to show), focus, view ('top' or 'bottom') }.
export const LESSONS = [
  [
    'Start here: what is a cube?',
    '#3b82f6',
    [
      { say: 'This is a cube! It is a fun puzzle you hold in your hands. Tap the green button to spin it around.', play: 'y y y y' },
      { say: 'A cube has six sides. Let’s count them! One, two, three, four, five, six!', play: 'y y y x x2' },
      { say: 'Every side has its own color. White, yellow, red, orange, blue and green. Can you say them with me?', play: 'y y y y' },
      { say: 'Uh oh! This cube is all mixed up. The colors are jumbled everywhere.', start: "R U F' L D2 B2 U' R2 F" },
      { say: 'You can turn one side of the cube, like opening a door. Tap the green button to watch it turn!', play: 'R' },
      { say: 'Now turn it back the other way, and it is fixed again! Twist, then twist back.', start: 'R', play: "R'" },
      { say: 'Here is a secret: the middle square on each side never moves. It tells you the color of that side!', play: 'x2 x2' },
      { say: 'Our goal: make every side just one color, like a rainbow box. We will learn it one tiny step at a time. You can do it!', play: 'y y y y' },
    ],
  ],
  [
    'Learn the turns',
    '#8b5cf6',
    [
      { say: 'Hold your cube with white on top and green in front. Right side UP: push the right side up, away from you. Tap the green button to watch.', play: 'R' },
      { say: 'Right side DOWN: pull the right side down, toward you.', play: "R'" },
      { say: 'Top turns LEFT: turn the top row to the left.', play: 'U' },
      { say: 'Top turns RIGHT: turn the top row to the right.', play: "U'" },
      { say: 'Left side DOWN: pull the left side down, toward you.', play: 'L' },
      { say: 'Left side UP: push the left side up, away from you.', play: "L'" },
      { say: 'Front turns like a clock: turn the side facing you the way clock hands go.', play: 'F' },
      { say: 'Bottom turns RIGHT, and bottom turns LEFT.', play: "D D'" },
      { say: 'Great job! Now you know the turns. Try each one on your own cube!', play: "R U R' U'" },
    ],
  ],
  [
    'Make a daisy',
    '#f59e0b',
    [
      { say: 'Hold your cube with the YELLOW middle on top. First we make a daisy: a yellow middle with four white petals around it. Like this!', start: DAISY, focus: 'whiteEdges' },
      { say: 'Find a white edge. An edge has two colors. If it is on the side, turn that side to bring the white up next to the yellow. Watch!', start: `${DAISY} F`, play: "F'", focus: 'whiteEdges' },
      { say: 'If the top spot already has a white petal, turn the top first to make room. Then bring the white up.', start: `${DAISY} F U`, play: "U' F'", focus: 'whiteEdges' },
      { say: 'Keep going until all four white petals are around the yellow. You made a daisy!', start: DAISY, play: 'y y y y', focus: 'whiteEdges' },
    ],
  ],
  [
    'The white cross',
    '#ef4444',
    [
      { say: 'Look at a white petal. What is its other color? Turn the top until that color sits right above the middle square that matches.', start: `${DAISY} U`, play: "U'", focus: 'whiteEdges' },
      { say: 'Now turn that side two times! The white piece goes down to the bottom.', start: DAISY, play: 'F2', focus: 'whiteEdges' },
      { say: 'Do the same for every petal: match the color, then turn that side two times.', start: `${DAISY} F2`, play: 'y F2 y F2 y F2', focus: 'whiteEdges' },
      { say: 'Rotate your cube. A white cross! Each white edge matches the middle next to it.', start: 'x2', play: 'x2', focus: 'whiteEdges' },
    ],
  ],
  [
    'White corners',
    '#10b981',
    [
      { say: 'Rotate your cube so white is on the BOTTOM. Now we put in the white corners. Here is the magic four moves: right side up, top left, right side down, top right.', start: 'x2', play: MAGIC, focus: 'whiteLayer' },
      { say: 'Find a corner on top with white on it. Turn the top until it sits right above its home, between its two colors. Then do the magic four moves again and again, until the corner goes home with white on the bottom!', start: `x2 ${MAGIC} ${MAGIC} ${MAGIC}`, play: `${MAGIC} ${MAGIC} ${MAGIC}`, focus: 'whiteLayer' },
      { say: 'Do this for all four corners. Then the whole white side is done!', start: 'x2', play: 'y y y y', focus: 'whiteLayer' },
    ],
  ],
  [
    'Middle edges',
    '#06b6d4',
    [
      { say: 'Now the middle row. Find an edge on top with no yellow on it. Turn the top until its front color matches the middle square under it. It makes an upside down T!', start: `x2 ${invert(RIGHT_TRICK)}`, focus: 'twoLayers' },
      { say: 'If its top color matches the RIGHT side, it goes to the right. Do the right trick. Watch!', start: `x2 ${invert(RIGHT_TRICK)}`, play: RIGHT_TRICK, focus: 'twoLayers' },
      { say: 'If its top color matches the LEFT side, it goes to the left. Do the left trick.', start: `x2 ${invert(LEFT_TRICK)}`, play: LEFT_TRICK, focus: 'twoLayers' },
      { say: 'Do this for all four middle edges. Two rows done! Only the yellow top is left.', start: 'x2', play: 'y y y y', focus: 'twoLayers' },
    ],
  ],
  [
    'Yellow cross',
    '#eab308',
    [
      { say: 'Look at the yellow top. You might see a yellow dot, an L, or a line. We want a yellow cross.', start: `x2 ${invert(YELLOW_CROSS)}` },
      { say: 'Hold a line across, or the L at the back left. Then: front like a clock, right side up, top left, right side down, top right, front back. Watch!', start: `x2 ${invert(YELLOW_CROSS)}`, play: YELLOW_CROSS },
      { say: 'No cross yet? Do it again! Dot, then L, then line, then cross.', start: 'x2', play: 'y y' },
    ],
  ],
  [
    'Match the yellow edges',
    '#f97316',
    [
      { say: 'Now make each yellow edge match its side. Turn the top until two edges match.', start: `x2 ${invert(YELLOW_EDGES)}` },
      { say: 'Hold the two that don’t match in front and on the left. Then: right up, top left, right down, top left, right up, top left two times, right down, top left. Watch!', start: `x2 ${invert(YELLOW_EDGES)}`, play: YELLOW_EDGES },
      { say: 'If they still don’t match, rotate the cube and try again. All four edges match? Great!', start: 'x2', play: 'y y y y' },
    ],
  ],
  [
    'Corners to their homes',
    '#ec4899',
    [
      { say: 'Find a yellow corner that is in its right home: its colors match the sides next to it, even if it is twisted.', start: `x2 ${invert(CORNER_HOMES)}` },
      { say: 'Hold that corner at the front right, on top. Then do this, and repeat until all four corners are home. Watch!', start: `x2 ${invert(CORNER_HOMES)}`, play: CORNER_HOMES },
    ],
  ],
  [
    'Twist the last corners',
    '#6366f1',
    [
      { say: 'Last step! Hold a twisted corner at the front right, on top. Do: right side down, bottom left, right side up, bottom right. Again and again until yellow is on top. The bottom gets messy. Don’t worry! It fixes itself.', start: `x2 ${invert(TWIST)}`, play: "R' D' R D R' D' R D" },
      { say: 'Then turn ONLY the top to bring the next twisted corner to the front right, and do it again. Watch the whole thing!', start: `x2 ${invert(TWIST)}`, play: TWIST },
      { say: 'You solved the cube! Hooray! Mix it up and try again!', start: 'x2', play: 'y y y y' },
    ],
  ],
];

// The 2 × 2 cube: only corners, no middle squares. Three tricks the 3 × 3
// lessons use too: the magic four moves, corners home, the twist.
export const LESSONS_2 = [
  [
    'Start here: what is a cube?',
    '#3b82f6',
    [
      { say: 'This is a little cube! It is a fun puzzle you hold in your hands. Tap the green button to spin it around.', play: 'y y y y' },
      { say: 'A cube has six sides. Let’s count them! One, two, three, four, five, six!', play: 'y y y x x2' },
      { say: 'Every side has its own color. White, yellow, red, orange, blue and green. Can you say them with me?', play: 'y y y y' },
      { say: 'Uh oh! This cube is all mixed up. The colors are jumbled everywhere.', start: "R U F' R U' F2 R' U2" },
      { say: 'You can turn one side of the cube, like opening a door. Tap the green button to watch it turn!', play: 'R' },
      { say: 'Now turn it back the other way, and it is fixed again! Twist, then twist back.', start: 'R', play: "R'" },
      { say: 'This little cube has only corners. Each corner has three colors. White is always across from yellow.', play: 'x2 x2' },
      { say: 'Our goal: make every side just one color, like a rainbow box. We will learn it one tiny step at a time. You can do it!', play: 'y y y y' },
    ],
  ],
  [
    'The turns',
    '#8b5cf6',
    [
      { say: 'Hold the cube with white on top. Right side UP, then right side DOWN.', play: "R R'" },
      { say: 'Top turns LEFT, then top turns RIGHT.', play: "U U'" },
      { say: 'Bottom turns RIGHT, then bottom turns LEFT.', play: "D D'" },
      { say: 'Left side DOWN, then left side UP. Try them all on your cube!', play: "L L'" },
    ],
  ],
  [
    'The white side',
    '#10b981',
    [
      { say: 'Hold your cube with white on the BOTTOM. We will make the whole bottom white, with the colors on the sides matching.', start: 'x2', focus: 'whiteLayer' },
      { say: 'Find a corner on top with white on it. Turn the top until it is right above where it goes. Then do the magic four moves: right side up, top left, right side down, top right. Again and again, until the white is on the bottom!', start: `x2 ${MAGIC} ${MAGIC} ${MAGIC}`, play: `${MAGIC} ${MAGIC} ${MAGIC}`, focus: 'whiteLayer' },
      { say: 'Each new corner must match its neighbors: the side colors next to each other are the same. Then do the next corner the same way.', start: 'x2', play: 'y y y y', focus: 'whiteLayer' },
    ],
  ],
  [
    'Corners to their homes',
    '#ec4899',
    [
      { say: 'Now the top. A corner is home when its colors match the sides under it, even if it is twisted. Find one that is home.', start: `x2 ${invert(CORNER_HOMES)}` },
      { say: 'Hold that corner at the front right, on top. Then do this trick, and repeat until all four corners are home. Watch!', start: `x2 ${invert(CORNER_HOMES)}`, play: CORNER_HOMES },
    ],
  ],
  [
    'Twist the last corners',
    '#6366f1',
    [
      { say: 'Last step! Hold a twisted corner at the front right, on top. Do: right side down, bottom left, right side up, bottom right. Again and again until yellow is on top. The bottom gets messy. Don’t worry! It fixes itself.', start: `x2 ${invert(TWIST)}`, play: "R' D' R D R' D' R D" },
      { say: 'Then turn ONLY the top to bring the next twisted corner to the front right, and do it again. Watch the whole thing!', start: `x2 ${invert(TWIST)}`, play: TWIST },
      { say: 'Turn the top until the sides match. You solved the two by two! Hooray!', start: 'x2', play: 'y y y y' },
    ],
  ],
];
// The 3 × 3 solve in 8 steps, layer by layer (the same 8 steps, in the
// same order, as cubearea.fun's kids' method): lesson index, the step's
// name, and what the cube looks like when the step is done.
const STEPS = [
  [2, 'Daisy', () => apply(solved(3), DAISY), 'whiteEdges'],
  [3, 'White cross', () => solved(3), 'whiteEdges'],
  [4, 'White corners', () => solved(3), 'whiteLayer'],
  [5, 'Middle edges', () => apply(solved(3), 'x2'), 'twoLayers'],
  [6, 'Yellow cross', () => apply(solved(3), `x2 ${YELLOW_EDGES}`), 'yellowCross'],
  [7, 'Yellow edges', () => apply(solved(3), 'x2'), 'yellowCross'],
  [8, 'Yellow corners in place', () => apply(solved(3), `x2 ${TWIST}`), 'all'],
  [9, 'Twist the corners', () => apply(solved(3), 'x2'), 'all'],
];
const SETS = {
  3: { n: 3, lessons: LESSONS, name: '3 × 3 cube', done: '' },
  2: { n: 2, lessons: LESSONS_2, name: '2 × 2 cube', done: ':2' },
};

const DONE_KEY = 'mathpop-cube-done-v1';
function readDone(id) {
  try {
    return (JSON.parse(localStorage.getItem(DONE_KEY)) || {})[id] || [];
  } catch {
    return [];
  }
}
function markDone(id, k) {
  try {
    const all = JSON.parse(localStorage.getItem(DONE_KEY)) || {};
    all[id] = [...new Set([...(all[id] || []), k])];
    localStorage.setItem(DONE_KEY, JSON.stringify(all));
  } catch {
    /* private mode */
  }
}

// The 3D cube. `turning`: { m, go } animates one turn's layer.
const CSS_AXIS = { x: ['rotateX', -1], y: ['rotateY', 1], z: ['rotateZ', -1] };
const FACE_TF = {
  pz: 'translateZ(var(--h))',
  nz: 'rotateY(180deg) translateZ(var(--h))',
  px: 'rotateY(90deg) translateZ(var(--h))',
  nx: 'rotateY(-90deg) translateZ(var(--h))',
  py: 'rotateX(90deg) translateZ(var(--h))',
  ny: 'rotateX(-90deg) translateZ(var(--h))',
};
export function CubeView({ cubies, turning, focus = 'all', view = 'top', speed = 600, size = 54, n = 3, spin = null }) {
  // A 2 × 2's pieces sit at ±1: half a piece from the middle.
  const step = n === 2 ? size / 2 : size;
  const show = FOCUS[focus] || FOCUS.all;
  let anim = null;
  if (turning) {
    const { axis, q, times } = parseMove(turning.m);
    const [fn, sign] = CSS_AXIS[axis];
    anim = { fn, deg: turning.go ? sign * q * 90 * times : 0 };
  }
  return (
    <div className="cc-scene" style={{ '--s': `${size}px`, '--h': `${size / 2}px`, height: n === 2 ? size * 3.6 : undefined }}>
      <div
        className={`cc-cube cc-view-${view}`}
        style={
          spin
            ? {
                transform: `rotateX(${view === 'bottom' ? 28 : -28}deg) rotateY(-38deg) rotateX(${spin.rx}deg) rotateY(${spin.ry}deg)`,
                transition: spin.ease ? 'transform 0.2s ease-out' : 'none',
              }
            : undefined
        }
      >
        {cubies.map((c) => {
          const [hx, hy, hz] = c.id.match(/-?\d/g).map(Number);
          const home = { x: hx, y: hy, z: hz };
          const center = n === 3 && Math.abs(hx) + Math.abs(hy) + Math.abs(hz) === 1;
          const lit = center || show(home);
          const turningThis = turning && moving(c, turning.m);
          const tf = `${turningThis ? `${anim.fn}(${anim.deg}deg) ` : ''}translate3d(${c.x * step}px, ${-c.y * step}px, ${c.z * step}px)`;
          return (
            <div
              key={c.id}
              className="cc-cubie"
              style={{ transform: tf, transition: turningThis && turning.go ? `transform ${speed}ms ease-in-out` : 'none' }}
            >
              {Object.keys(FACE_TF).map((k) => (
                <span
                  key={k}
                  className="cc-face"
                  style={{ transform: FACE_TF[k], '--c': c.colors[k] ? (lit ? COLORS[c.colors[k]] : '#9aa3b2') : '#14161c' }}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Dragging the cube with a finger: left/right spins it, up/down flips it
// (one way per drag). With snap, letting go settles it on the nearest
// quarter turn and onSnap gets the whole-cube turns that makes; without,
// it springs back (lessons, where the cube must stay as the lesson set it).
export function useCubeDrag({ snap = false, onSnap } = {}) {
  const [spin, setSpin] = useState({ rx: 0, ry: 0, ease: false });
  const drag = useRef(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const handlers = {
    onPointerDown(e) {
      if (e.button !== undefined && e.button !== 0) return;
      clearTimeout(timer.current);
      drag.current = { x: e.clientX, y: e.clientY, axis: null, id: e.pointerId };
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove(e) {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (!d.axis) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        d.axis = Math.abs(dx) >= Math.abs(dy) ? 'y' : 'x';
      }
      setSpin(d.axis === 'y' ? { rx: 0, ry: dx * 0.7, ease: false } : { rx: -dy * 0.7, ry: 0, ease: false });
    },
    onPointerUp(e) {
      const d = drag.current;
      drag.current = null;
      if (!d || !d.axis) return;
      setSpin((sp) => {
        if (!snap) return { rx: 0, ry: 0, ease: true };
        const k = Math.round((d.axis === 'y' ? sp.ry : sp.rx) / 90);
        timer.current = setTimeout(() => {
          if (k) {
            // rotateY(-90deg) is the cube move y; rotateX(90deg) is x.
            const one = d.axis === 'y' ? (k < 0 ? 'y' : "y'") : k > 0 ? 'x' : "x'";
            onSnap?.(Array(Math.abs(k) % 4).fill(one));
          }
          setSpin({ rx: 0, ry: 0, ease: false });
        }, 210);
        return d.axis === 'y' ? { rx: 0, ry: k * 90, ease: true } : { rx: k * 90, ry: 0, ease: true };
      });
    },
  };
  handlers.onPointerCancel = handlers.onPointerUp;
  return [spin, handlers];
}

// Play with the cube: turn any side with the buttons, spin or flip the
// whole cube by dragging it (or the Spin and Flip buttons), mix it up and
// try to solve it.
const FREE_TURNS = ['U', "U'", 'D', "D'", 'L', "L'", 'R', "R'", 'F', "F'"];
const SHORT = {
  U: 'Top left',
  "U'": 'Top right',
  D: 'Bottom right',
  "D'": 'Bottom left',
  L: 'Left down',
  "L'": 'Left up',
  R: 'Right up',
  "R'": 'Right down',
  F: 'Front ↻',
  "F'": 'Front ↺',
};
function FreePlay({ n, onBack }) {
  const [cubies, setCubies] = useState(() => solved(n));
  const [turning, setTurning] = useState(null);
  const [mixed, setMixed] = useState(false);
  const [note, setNote] = useState('Drag the cube to spin it or flip it. Tap a button to turn one side.');
  const busy = useRef(false);
  const [spin, dragHandlers] = useCubeDrag({
    snap: true,
    onSnap: (list) => setCubies((c) => list.reduce(turn, c)),
  });
  useEffect(() => {
    speak('Play with the cube! Drag it to spin it around or flip it over. Tap the buttons to turn one side.');
    return () => stopSpeaking();
  }, []);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function doTurn(m, speed = 380) {
    if (busy.current) return;
    busy.current = true;
    setTurning({ m, go: false });
    await wait(30);
    setTurning({ m, go: true });
    await wait(speed + 30);
    setCubies((c) => {
      const next = turn(c, m);
      if (mixed && isSolved(next) && !['x', "x'", 'x2', 'y', "y'", 'y2'].includes(m)) {
        playStickerStick();
        setMixed(false);
        setNote('You solved it! Amazing!');
        speak('You solved it! Amazing!');
      }
      return next;
    });
    setTurning(null);
    busy.current = false;
  }
  function mixUp() {
    if (busy.current) return;
    playStickerPick();
    const faces = ['U', 'D', 'L', 'R', 'F', 'B'];
    const list = [];
    for (let i = 0; i < (n === 2 ? 10 : 20); i++) {
      let f;
      do f = faces[Math.floor(Math.random() * 6)];
      while (list.length && list[list.length - 1][0] === f);
      list.push(f + ["", "'", '2'][Math.floor(Math.random() * 3)]);
    }
    setCubies(apply(solved(n), list.join(' ')));
    setMixed(true);
    setNote('All mixed up! Can you put it back?');
    speak('All mixed up! Can you put it back?');
  }
  function reset() {
    if (busy.current) return;
    playStickerPick();
    setCubies(solved(n));
    setMixed(false);
    setNote('Back to the start.');
  }
  return (
    <div className="game game-pz cc-free">
      <div className="cc-free-top">
        <button type="button" className="cc-nav cc-nav-back" onClick={onBack}>
          Lessons
        </button>
        <b>Play with the cube</b>
      </div>
      <p className="cc-free-note">{note}</p>
      <div className="cc-drag" {...dragHandlers} aria-label="The cube: drag to spin or flip it">
        <CubeView cubies={cubies} turning={turning} n={n} size={n === 2 ? 80 : 58} speed={380} spin={spin} />
      </div>
      <div className="cc-whole">
        <button type="button" onClick={() => doTurn("y'", 450)}>
          ⟲ Spin
        </button>
        <button type="button" onClick={() => doTurn('x', 450)}>
          ⤒ Flip
        </button>
        <button type="button" onClick={() => doTurn('y', 450)}>
          Spin ⟳
        </button>
      </div>
      <div className="cc-turns">
        {FREE_TURNS.map((m) => (
          <button key={m} type="button" className="cc-turn" onClick={() => doTurn(m)} aria-label={SAY[m]}>
            <MoveBadge m={m} />
            <small>{SHORT[m]}</small>
          </button>
        ))}
      </div>
      <div className="cc-free-end">
        <button type="button" className="cc-show" onClick={mixUp}>
          Mix it up
        </button>
        <button type="button" className="cc-nav" onClick={reset}>
          Start over
        </button>
      </div>
    </div>
  );
}

// A badge for a turn: a little cube face with an arrow, and its name.
function MoveBadge({ m, big }) {
  const [side, way] = ARROW[m] || ['all', 'left'];
  const rot = { up: 0, right: 90, down: 180, left: 270 }[way];
  const spot = { right: [26, 14, 10, 28], left: [4, 14, 10, 28], top: [4, 4, 32, 10], bottom: [4, 24, 32, 10], front: [4, 4, 32, 30], all: [4, 4, 32, 30] }[side];
  return (
    <span className={`cc-badge${big ? ' cc-badge-big' : ''}`}>
      <svg viewBox="0 0 40 40" width={big ? 44 : 26} height={big ? 44 : 26} aria-hidden="true">
        <rect x="2" y="2" width="36" height="36" rx="6" fill="#e2e8f0" />
        <rect x={spot[0]} y={spot[1]} width={spot[2]} height={spot[3]} rx="3" fill="#fbbf24" />
        {way === 'cw' || way === 'ccw' ? (
          <path d={way === 'cw' ? 'M12 14 A9 9 0 1 1 11 26 M12 14 l-1 -6 M12 14 l5 -2' : 'M28 14 A9 9 0 1 0 29 26 M28 14 l1 -6 M28 14 l-5 -2'} stroke="#173a66" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        ) : (
          <g transform={`rotate(${rot} 20 20)`}>
            <path d="M20 31 V10 M12 17 L20 9 L28 17" stroke="#173a66" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </svg>
      {big && <b>{SAY[m] || m}</b>}
    </span>
  );
}

function Lesson({ k, set, onDone }) {
  const [title, color, pages] = set.lessons[k];
  const [p, setP] = useState(0);
  const page = pages[p];
  const startState = () => apply(solved(set.n), page.start || '');
  const [cubies, setCubies] = useState(startState);
  const [turning, setTurning] = useState(null);
  const [at, setAt] = useState(-1); // the turn shown (one at a time)
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const run = useRef(0);
  const list = moves(page.play || '');
  // Drag to look around the cube; it springs back when you let go.
  const [look, lookHandlers] = useCubeDrag();
  const speed = slow ? 1100 : 600;

  useEffect(() => {
    run.current += 1;
    setCubies(startState());
    setTurning(null);
    setAt(-1);
    setPlaying(false);
    speak(page.say);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k, p]);
  useEffect(() => () => {
    run.current += 1;
    stopSpeaking();
  }, []);

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function doTurn(m, id, say = true) {
    if (say) speak(SAY[m] || '');
    setTurning({ m, go: false });
    await wait(30);
    if (run.current !== id) return false;
    setTurning({ m, go: true });
    await wait(speed + 40);
    if (run.current !== id) return false;
    setCubies((c) => turn(c, m));
    setTurning(null);
    return true;
  }
  async function watch() {
    run.current += 1;
    const id = run.current;
    setCubies(startState());
    setTurning(null);
    setPlaying(true);
    playStickerPick();
    await wait(250);
    for (let i = 0; i < list.length; i++) {
      setAt(i);
      if (!(await doTurn(list[i], id, list.length <= 12 || i < 1 || list[i] !== list[i - 1]))) return;
      await wait(slow ? 700 : 350);
    }
    if (run.current === id) setPlaying(false);
  }
  const [slide, setSlide] = useState('');
  function next() {
    playStickerPick();
    if (p + 1 < pages.length) {
      setSlide('cc-in-right');
      setP(p + 1);
    } else {
      playStickerStick();
      onDone();
    }
  }
  function back() {
    if (p === 0) return;
    playStickerPick();
    setSlide('cc-in-left');
    setP(p - 1);
  }
  // Swipe left for the next step, right for the step before (a sideways
  // swipe of 50px or more, at any speed; taps and up-and-down scrolls
  // don't count).
  const touch = useRef(null);
  const onPointerDown = (e) => {
    touch.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    const t = touch.current;
    touch.current = null;
    if (!t) return;
    const dx = e.clientX - t.x;
    const dy = e.clientY - t.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) next();
    else back();
  };

  return (
    <div className="game game-pz cc-lesson" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (touch.current = null)}>
      <div className="cc-head" style={{ '--lc': color }}>
        <span className="cc-num">{k + 1}</span>
        <b>{title}</b>
        <span className="cc-pages">
          {pages.map((_, i) => (
            <i key={i} className={i <= p ? 'cc-on' : ''} />
          ))}
        </span>
      </div>
      <div key={`cube-${p}`} className={slide}>
        <div className="cc-drag" {...lookHandlers}>
          <CubeView cubies={cubies} turning={turning} focus={page.focus} view={page.view} speed={speed} n={set.n} size={set.n === 2 ? 80 : 54} spin={look} />
        </div>
      </div>
      {list.length > 0 && (
        <div className="cc-moves" aria-label="The turns">
          {list.map((m, i) => (
            <span key={i} className={i === at ? 'cc-now' : i < at ? 'cc-past' : ''}>
              <MoveBadge m={m} />
            </span>
          ))}
        </div>
      )}
      <div className="cc-now-row">{at >= 0 && list[at] ? <MoveBadge m={list[at]} big /> : null}</div>
      <button key={`say-${p}`} type="button" className={`cc-say ${slide}`} onClick={() => speak(page.say)}>
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
          <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
          <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
        <span>{page.say}</span>
      </button>
      {/* Big, labeled buttons: "Show me" plays the turns on the cube; Back
          and Next step move between pages (swiping works too). */}
      {list.length > 0 && (
        <button type="button" className="cc-show" onClick={watch} disabled={playing}>
          <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
            <path d="M8 5v14l11-7z" fill="currentColor" />
          </svg>
          {playing ? 'Watch the cube…' : at >= 0 ? 'Show me again' : 'Show me'}
        </button>
      )}
      <div className="cc-controls">
        <button type="button" className="cc-nav cc-nav-back" onClick={back} disabled={p === 0}>
          ‹ Back
        </button>
        <button type="button" className="cc-nav cc-nav-next" onClick={next}>
          Next step ›
        </button>
      </div>
      {list.length > 0 && (
        <label className="cc-slow">
          <input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} /> Slow motion
        </label>
      )}
    </div>
  );
}

export default function CubeCoach({ onEnd, playerId = 'guest' }) {
  const [size, setSize] = useState(() => {
    try {
      return localStorage.getItem('mathpop-cube-size-v1') === '2' ? 2 : 3;
    } catch {
      return 3;
    }
  });
  const set = SETS[size];
  const lessons = set.lessons;
  const [lesson, setLesson] = useState(null);
  const [done, setDone] = useState(() => readDone(playerId + set.done));
  const [party, setParty] = useState(false);
  const [free, setFree] = useState(false);
  useEffect(() => setDone(readDone(playerId + set.done)), [size]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (lesson === null) {
      speak('Cube Coach! Pick your cube: the big three by three, or the little two by two. Then tap lesson one to start.');
      return undefined;
    }
    setBackHandler(() => {
      stopSpeaking();
      setLesson(null);
      return true;
    });
    return () => setBackHandler(null);
  }, [lesson]);
  function pickSize(n) {
    playStickerPick();
    setSize(n);
    setLesson(null);
    try {
      localStorage.setItem('mathpop-cube-size-v1', String(n));
    } catch {
      /* private mode */
    }
    speak(n === 2 ? 'The little two by two cube. Five lessons!' : 'The big three by three cube. Ten lessons!');
  }

  if (party) {
    return (
      <div className="game game-pz cc-party">
        <Pip size={120} mood="cheer" />
        <h2>You learned the whole {set.name}!</h2>
        <p>Mix it up and solve it again. Every time gets easier!</p>
        <button type="button" className="mi-sail" onClick={() => onEnd(done.length)}>
          Done
        </button>
      </div>
    );
  }
  if (free) return <FreePlay key={size} n={size} onBack={() => setFree(false)} />;
  if (lesson !== null) {
    return (
      <Lesson
        key={`${size}-${lesson}`}
        k={lesson}
        set={set}
        onDone={() => {
          markDone(playerId + set.done, lesson);
          setDone(readDone(playerId + set.done));
          playCorrectChime();
          if (lesson + 1 < lessons.length) {
            speak(`Lesson ${lesson + 1} done! On to lesson ${lesson + 2}: ${lessons[lesson + 1][0]}.`);
            setLesson(lesson + 1);
          } else {
            setLesson(null);
            setParty(true);
            speak(`You learned the whole ${size === 2 ? 'two by two' : 'three by three'} cube! Hooray!`);
          }
        }}
      />
    );
  }
  return (
    <div className="game game-pz cc-menu">
      <div className="cc-sizes" role="group" aria-label="Which cube">
        {[3, 2].map((n) => (
          <button key={n} type="button" className={`cc-size${size === n ? ' cc-size-on' : ''}`} aria-pressed={size === n} onClick={() => pickSize(n)}>
            <CubeView cubies={apply(solved(n), n === 2 ? "R U'" : "R U R' U'")} size={n === 2 ? 30 : 20} n={n} />
            <b>{n} × {n}</b>
            <small>{n === 2 ? 'Little cube · 5 lessons' : 'Big cube · 10 lessons'}</small>
          </button>
        ))}
      </div>
      <button
        type="button"
        className="cc-play"
        onClick={() => {
          playStickerPick();
          setFree(true);
        }}
      >
        <span aria-hidden="true">🧊</span>
        <span>
          <b>Play with the cube</b>
          <small>Spin it, flip it, mix it up, solve it!</small>
        </span>
      </button>
      {size === 3 ? (
        <>
          <p className="ops-ask cs-head">
            Before you start
          </p>
          <div className="cc-list">
            {lessons.slice(0, 2).map(([title, color], k) => (
              <button
                key={title}
                type="button"
                className={`cc-item${done.includes(k) ? ' cc-done' : ''}`}
                style={{ '--lc': color }}
                onClick={() => {
                  playStickerPick();
                  setLesson(k);
                }}
              >
                <span className="cc-num">{done.includes(k) ? '✓' : k + 1}</span>
                <b>{title}</b>
              </button>
            ))}
          </div>
          <p className="ops-ask cs-head">
            Layer by layer <small>8 steps to solve it</small>
          </p>
          <ol className="cc-steps">
            {STEPS.map(([k, name, look, focus], i) => (
              <li key={k}>
                <button
                  type="button"
                  className={`cc-step${done.includes(k) ? ' cc-done' : ''}`}
                  style={{ '--lc': lessons[k][1] }}
                  onClick={() => {
                    playStickerPick();
                    setLesson(k);
                  }}
                >
                  <span className="cc-step-num">{done.includes(k) ? '✓' : i + 1}</span>
                  <CubeView cubies={look()} focus={focus} size={15} />
                  <b>
                    <small>Step {i + 1}</small>
                    {name}
                  </b>
                </button>
              </li>
            ))}
          </ol>
        </>
      ) : (
      <div className="cc-list">
        {lessons.map(([title, color], k) => (
          <button
            key={title}
            type="button"
            className={`cc-item${done.includes(k) ? ' cc-done' : ''}`}
            style={{ '--lc': color }}
            onClick={() => {
              playStickerPick();
              setLesson(k);
            }}
          >
            <span className="cc-num">{done.includes(k) ? '✓' : k + 1}</span>
            <b>{title}</b>
          </button>
        ))}
      </div>
      )}
    </div>
  );
}
