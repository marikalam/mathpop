import { useEffect, useRef, useState } from 'react';
import { Heart } from './arcade/kit.jsx';
import { gameFact } from './ops.js';
import { playCorrectChime, playIncorrectBuzz, playStickerPick, playStickerStick, speak } from './sound.js';

// Dig Down: a dig site of blocks, each with a math problem. The top row is
// the one to dig: find the block that makes the number shown, and it
// breaks and you go one row deeper. A wrong block cracks the pickaxe
// (3 cracks and it's done). Deeper layers look different (dirt, stone,
// deep rock, crystal), with a gem every 5 rows and treasure at the bottom.
// The math is the level's (gameFact follows the level being played).
const COLS = 5;
const SHOWN = 5; // rows on screen: the one to dig and 4 below
const BOTTOM = 20; // the treasure
const LAYERS = [
  { name: 'Dirt', bg: '#c08552', fg: '#3b2412', edge: '#8a5a32' },
  { name: 'Stone', bg: '#a8b3c4', fg: '#1e293b', edge: '#6b778a' },
  { name: 'Deep rock', bg: '#5b6478', fg: '#fff', edge: '#3a4152' },
  { name: 'Crystal', bg: '#4c3a8f', fg: '#fff', edge: '#2e2160' },
];
const layerOf = (depth) => LAYERS[Math.min(LAYERS.length - 1, Math.floor(depth / 5))];

let made = 0;
// One row: a number to make, one block that makes it, the rest that don't.
function makeRow(grade, depth) {
  const right = gameFact(grade);
  const blocks = [{ q: right, ok: true }];
  for (let t = 0; blocks.length < COLS && t < 60; t++) {
    const q = gameFact(grade);
    if (q.answer !== right.answer && !blocks.some((b) => b.q.text === q.text)) blocks.push({ q, ok: false });
  }
  while (blocks.length < COLS) blocks.push({ q: { text: String(right.answer + blocks.length), answer: right.answer + blocks.length }, ok: false });
  return { id: ++made, depth, target: right.answer, blocks: blocks.sort(() => Math.random() - 0.5).map((b, i) => ({ ...b, id: `${made}-${i}` })) };
}
const textSize = (s) => (s.length <= 5 ? 17 : s.length <= 7 ? 15 : s.length <= 9 ? 13 : 11);

export default function DigDown({ grade, onEnd }) {
  const [rows, setRows] = useState(() => Array.from({ length: SHOWN }, (_, d) => makeRow(grade, d)));
  const [depth, setDepth] = useState(0);
  const [cracks, setCracks] = useState(0);
  const [score, setScore] = useState(0);
  const [gems, setGems] = useState(0);
  const [broke, setBroke] = useState(null); // the block breaking
  const [shake, setShake] = useState(null); // the wrong block
  const [banner, setBanner] = useState(null);
  const over = useRef(false);
  const timers = useRef([]);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    speak(`Dig the block that makes ${rows[0].target}!`);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const front = rows[0];
  function dig(b) {
    if (over.current || broke || banner) return;
    if (!b.ok) {
      playIncorrectBuzz();
      const c = cracks + 1;
      setCracks(c);
      setShake(b.id);
      later(() => setShake(null), 450);
      if (c >= 3) {
        over.current = true;
        speak('Oh no, the pickaxe broke!');
        setBanner('The pickaxe broke!');
        later(() => onEnd(score), 1600);
      } else speak(`${b.q.answer}. Not that one! Find ${front.target}.`);
      return;
    }
    playCorrectChime();
    setBroke(b.id);
    const s = score + 1;
    const d = depth + 1;
    setScore(s);
    later(() => {
      setBroke(null);
      setDepth(d);
      const next = [...rows.slice(1), makeRow(grade, d + SHOWN - 1)];
      setRows(next);
      if (d >= BOTTOM) {
        over.current = true;
        playStickerStick();
        speak('You found the treasure!');
        setBanner('Treasure!');
        later(() => onEnd(s), 1800);
        return;
      }
      if (d % 5 === 0) {
        playStickerPick();
        setGems((g) => g + 1);
        setBanner(`A gem! ${layerOf(d).name} below`);
        speak(`A gem! Now the ${layerOf(d).name.toLowerCase()}. Find ${next[0].target}!`);
        later(() => setBanner(null), 1300);
      } else speak(String(next[0].target));
    }, 380);
  }

  return (
    <div className="game game-pz dig">
      <div className="dig-top">
        <span className="pz-level">Depth {depth}</span>
        <span className="snake-hearts" aria-label={`${3 - cracks} of 3 pickaxe hits left`}>
          {Array.from({ length: 3 - cracks }, (_, i) => (
            <span key={i} className="snake-heart">
              <Heart />
            </span>
          ))}
        </span>
        <span className="dig-gems" aria-label={`${gems} gems`}>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 3h12l4 6-10 12L2 9z" fill="#a78bfa" stroke="#6d28d9" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
          {gems}
        </span>
      </div>
      <div className="dig-goal">
        <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true">
          <path d="M8 32 26 14" stroke="#8a5a32" strokeWidth="5" strokeLinecap="round" />
          <path d="M14 8c10-2 18 6 18 16-4-6-10-10-18-16z" fill="#94a3b8" stroke="#475569" strokeWidth="2" strokeLinejoin="round" />
        </svg>
        <span>Dig the block that makes</span>
        <b>{front.target}</b>
      </div>
      <div className="dig-site" style={{ '--sky': depth === 0 ? '#9ed8ff' : '#3a2616' }}>
        {depth === 0 ? <div className="dig-grass" aria-hidden="true" /> : <div className="dig-shaft" aria-hidden="true">{depth} rows dug</div>}
        {rows.map((row, r) => {
          const layer = layerOf(row.depth);
          return (
            <div key={row.id} className={`dig-row${r === 0 ? ' dig-front' : ''}`}>
              {row.blocks.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  disabled={r !== 0}
                  className={`dig-block${broke === b.id ? ' dig-broke' : ''}${shake === b.id ? ' dig-shake' : ''}`}
                  style={{ '--bg': layer.bg, '--fg': layer.fg, '--edge': layer.edge, fontSize: textSize(b.q.text) }}
                  aria-label={r === 0 ? b.q.text : undefined}
                  onClick={() => dig(b)}
                >
                  {r <= 1 ? b.q.text : ''}
                </button>
              ))}
            </div>
          );
        })}
        <p className="dig-left">{Math.max(0, BOTTOM - depth)} rows to the treasure</p>
      </div>
      {banner && <div className="pz-banner">{banner}</div>}
    </div>
  );
}
