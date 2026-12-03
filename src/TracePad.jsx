import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { playCorrectChime, playStickerPick, speak } from './sound.js';

// Tracing for the littlest ones (Daily Math's first level): a big dotted
// line, shape or number, a green dot where to start, and a finger to trace
// it. Once most of the dotted path is covered, it's done (wobbly is fine!).
// Paths are in a 100 × 100 box.
export const TRACES = {
  'line-h': { d: 'M15 50 H85', say: 'Trace the line, from the green dot all the way across!' },
  'line-v': { d: 'M50 12 V88', say: 'Trace the line, from the green dot down to the bottom!' },
  'line-d': { d: 'M20 20 L80 80', say: 'Trace the slide, from the green dot down!' },
  zigzag: { d: 'M10 70 L30 30 L50 70 L70 30 L90 70', say: 'Trace the zigzag: up and down, like mountains!' },
  wave: { d: 'M10 50 Q30 20 50 50 T90 50', say: 'Trace the wave, like the ocean!' },
  circle: { d: 'M50 15 A35 35 0 1 0 50.1 15', say: 'Trace the circle! Round and round, back to the green dot.' },
  square: { d: 'M22 22 H78 V78 H22 Z', say: 'Trace the square! It has 4 sides.' },
  triangle: { d: 'M50 15 L86 80 H14 Z', say: 'Trace the triangle! It has 3 sides.' },
  0: { d: 'M50 14 C24 14 24 86 50 86 C76 86 76 14 50 14', say: 'Trace the number zero!' },
  1: { d: 'M38 28 L54 14 V86', say: 'Trace the number one!' },
  2: { d: 'M28 32 C30 8 72 8 70 34 C68 52 40 66 28 86 H74', say: 'Trace the number two!' },
  3: { d: 'M30 18 H70 L48 44 C76 42 80 86 50 86 C40 86 32 82 27 75', say: 'Trace the number three!' },
  4: { d: 'M60 86 V14 L24 62 H80', say: 'Trace the number four!' },
  5: { d: 'M70 15 H36 L32 46 C54 34 76 48 72 68 C68 90 40 90 27 78', say: 'Trace the number five!' },
  6: { d: 'M66 17 C40 14 28 44 30 64 C32 88 70 90 70 65 C70 44 40 42 31 60', say: 'Trace the number six!' },
  7: { d: 'M26 16 H74 L42 86', say: 'Trace the number seven!' },
  8: { d: 'M50 50 C26 41 30 14 50 14 C70 14 74 41 50 50 C22 60 28 88 50 88 C72 88 78 60 50 50', say: 'Trace the number eight!' },
  9: { d: 'M68 38 C68 14 32 14 32 38 C32 60 68 60 68 38 V86', say: 'Trace the number nine!' },
};
const NEAR = 9; // how close (in the 100 box) a finger has to come
const ENOUGH = 0.85; // how much of the path to cover

export default function TracePad({ id, onDone }) {
  const t = TRACES[id];
  const svgRef = useRef(null);
  const pathRef = useRef(null);
  const [samples, setSamples] = useState([]); // points along the dotted path
  const [hit, setHit] = useState(() => new Set());
  const [lines, setLines] = useState([]); // the finger's strokes
  const drawing = useRef(false);
  const [done, setDone] = useState(false);

  useLayoutEffect(() => {
    const p = pathRef.current;
    const len = p.getTotalLength();
    const n = Math.max(30, Math.round(len / 2.5));
    setSamples(Array.from({ length: n + 1 }, (_, k) => p.getPointAtLength((k / n) * len)).map((pt) => [pt.x, pt.y]));
    setHit(new Set());
    setLines([]);
    setDone(false);
  }, [id]);
  useEffect(() => {
    speak(t.say);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const toBox = (e) => {
    const r = svgRef.current.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100];
  };
  function mark([x, y]) {
    let changed = false;
    const next = new Set(hit);
    samples.forEach(([sx, sy], k) => {
      if (!next.has(k) && (sx - x) ** 2 + (sy - y) ** 2 < NEAR * NEAR) {
        next.add(k);
        changed = true;
      }
    });
    if (!changed) return;
    setHit(next);
    if (!done && next.size >= samples.length * ENOUGH) {
      setDone(true);
      playCorrectChime();
      setTimeout(() => onDone(), 1100);
    }
  }
  function down(e) {
    if (done) return;
    e.preventDefault();
    svgRef.current.setPointerCapture?.(e.pointerId);
    drawing.current = true;
    const pt = toBox(e);
    setLines((ls) => [...ls, [pt]]);
    mark(pt);
  }
  function move(e) {
    if (!drawing.current || done) return;
    const pt = toBox(e);
    setLines((ls) => [...ls.slice(0, -1), [...ls[ls.length - 1], pt]]);
    mark(pt);
  }
  function up() {
    drawing.current = false;
  }
  const start = samples[0];
  const pct = samples.length ? Math.round((hit.size / samples.length) * 100) : 0;
  return (
    <div className="tr-wrap">
      <svg
        ref={svgRef}
        className={`tr-pad${done ? ' tr-done' : ''}`}
        viewBox="0 0 100 100"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        role="img"
        aria-label={t.say}
      >
        <path ref={pathRef} d={t.d} className="tr-guide" />
        <path d={t.d} className="tr-dots" />
        {samples.map(([x, y], k) => hit.has(k) && <circle key={k} cx={x} cy={y} r="3.6" className="tr-hit" />)}
        {lines.map((l, k) => (
          <polyline key={k} points={l.map((p) => p.join(',')).join(' ')} className="tr-ink" />
        ))}
        {start && !done && (
          <g className="tr-start">
            <circle cx={start[0]} cy={start[1]} r="6" />
          </g>
        )}
      </svg>
      <div className="tr-row">
        <div className="tr-meter" aria-hidden="true">
          <i style={{ width: `${Math.min(100, (pct / (ENOUGH * 100)) * 100)}%` }} />
        </div>
        <button
          type="button"
          className="tr-again"
          onClick={() => {
            playStickerPick();
            setHit(new Set());
            setLines([]);
            speak(t.say);
          }}
          disabled={done}
        >
          Start over
        </button>
      </div>
    </div>
  );
}
