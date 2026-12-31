import { useArcade, heartsFor, skipStep, speak, text, roundRect, playNote, rand } from './kit.jsx';

// Number Keys: tiles fall down four piano keys. Tap the tiles that are
// next when you skip count (by 2s, 5s...); each right tap plays the next
// note of "Twinkle Twinkle Little Star". Other tiles (the numbers you skip)
// pass by; tapping one, or letting a counting tile reach the bottom, costs
// a heart. It speeds up as the song goes on.
const C4 = 261.63;
const semis = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9 };
const SONG = 'C C G G A A G F F E E D D C G G F F E E D G G F F E E D C C G G A A G F F E E D D C'.split(' ').map((n) => C4 * 2 ** (semis[n] / 12));

// Each lane's block colours: [top, bottom, glow, side].
const LANE_COLORS = [
  ['#ff9ccb', '#ff4f9a', '#ff4f9a', '#a8235e'],
  ['#8ff3ff', '#1fb8e0', '#22c3e6', '#0c6f8c'],
  ['#ffe98f', '#ffbf1f', '#ffc22e', '#a87400'],
  ['#a9f5b5', '#2fbf6a', '#34d27a', '#137a3e'],
];

export default function NumberKeys({ grade, onEnd, top, onExit }) {
  const { view } = useArcade({
    think: 'slow',
    hearts: heartsFor(grade),
    onEnd,
    setup(g) {
      const step = skipStep(grade);
      let next = step;
      let made = step; // the next counting number to send down
      let tiles = [];
      let sendIn = 0.4;
      let note = 0;
      let speed = grade === 'p' || grade === 'k' ? 110 : 140;
      const lanes = 4;
      const lw = () => g.W / lanes;
      const th = () => Math.min(110, g.H / 5);
      const lineY = () => g.H - 60;
      // How big things look at height y: small far up, full size at the line.
      const depth = (y) => Math.min(1.06, 0.5 + 0.5 * Math.max(0, y) / lineY());
      function prompt() {
        g.prompt(step === 1 ? `Count: ${next}` : `Count by ${step}s · next ${next}`, false);
      }
      return {
        // For automated play tests in development only.
        ...(import.meta.env.DEV ? { dbg: () => ({ tiles, next, lw: lw(), th: th() }) } : {}),
        start() {
          prompt();
          speak(step === 1 ? 'Tap the tiles as you count: 1, 2, 3!' : `Count by ${step}s! Tap ${step}, ${step * 2}, ${step * 3}, and skip the others.`);
        },
        step(dt) {
          sendIn -= dt;
          if (sendIn <= 0) {
            // Mostly the counting numbers in order, with numbers to skip between.
            const skip = Math.random() < 0.35 && tiles.length > 0;
            // A number to skip: between two counting numbers (or, counting
            // by ones, one already counted).
            const v = skip ? (step === 1 ? Math.max(0, made - rand(2, 4)) : made - step + rand(1, step - 1)) : made;
            if (!skip) made += step;
            const used = new Set(tiles.filter((t) => t.y < th() * 1.2).map((t) => t.lane));
            const free = [0, 1, 2, 3].filter((l) => !used.has(l));
            tiles.push({ v, good: !skip, lane: free.length ? free[rand(0, free.length - 1)] : rand(0, 3), y: -th(), hit: 0 });
            sendIn = th() / speed + 0.25;
          }
          for (const t of tiles) {
            t.y += speed * dt;
            if (t.hit) t.hit += dt;
            if (!t.hit && t.good && t.y > lineY()) {
              t.hit = 0.001;
              t.missed = true;
              g.lose((t.lane + 0.5) * lw(), lineY(), `We missed ${t.v}!`);
              if (t.v === next) {
                next += step;
                prompt();
              }
            }
          }
          tiles = tiles.filter((t) => t.y < g.H + th() && !(t.hit > 0.4 && !t.missed));
        },
        draw(ctx) {
          // A glowing runway into a starry sky: lanes come together toward
          // the top, and tiles are small far away and full size at the tap
          // line, as thick shiny blocks. Only the picture is in perspective:
          // a tile's height on screen is where it really is (see down()).
          const W = g.W;
          const H = g.H;
          const bg = ctx.createRadialGradient(W / 2, H * 0.05, 10, W / 2, H * 0.2, H);
          bg.addColorStop(0, '#7b6bff');
          bg.addColorStop(0.35, '#2e1d7a');
          bg.addColorStop(1, '#100836');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, W, H);
          for (let i = 0; i < 34; i++) {
            ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.35 * Math.sin(g.t * 2 + i)})`;
            ctx.fillRect((i * 67 + 13) % W, (i * 131) % (H * 0.7), 2, 2);
          }
          // The runway: four lanes, a gradient and glowing edges.
          const P = (x, y) => W / 2 + (x - W / 2) * depth(y);
          for (let l = 0; l < lanes; l++) {
            const x0 = l * lw();
            const x1 = x0 + lw();
            ctx.beginPath();
            ctx.moveTo(P(x0, 0), 0);
            ctx.lineTo(P(x1, 0), 0);
            ctx.lineTo(P(x1, H), H);
            ctx.lineTo(P(x0, H), H);
            ctx.closePath();
            const lg = ctx.createLinearGradient(0, 0, 0, H);
            lg.addColorStop(0, 'rgba(140,120,255,0.02)');
            lg.addColorStop(1, l % 2 ? 'rgba(140,120,255,0.24)' : 'rgba(110,90,240,0.16)');
            ctx.fillStyle = lg;
            ctx.fill();
          }
          ctx.strokeStyle = 'rgba(175,160,255,0.55)';
          ctx.lineWidth = 2;
          for (let l = 0; l <= lanes; l++) {
            ctx.beginPath();
            ctx.moveTo(P(l * lw(), 0), 0);
            ctx.lineTo(P(l * lw(), H), H);
            ctx.stroke();
          }
          // Stripes rushing toward you, for speed.
          ctx.strokeStyle = 'rgba(190,180,255,0.16)';
          for (let k = 0; k < 9; k++) {
            const y = ((k / 9) * H + g.t * speed * 0.6) % H;
            ctx.beginPath();
            ctx.moveTo(P(0, y), y);
            ctx.lineTo(P(W, y), y);
            ctx.stroke();
          }
          // The tap line, glowing gold.
          const ly = lineY();
          const gl = ctx.createLinearGradient(0, 0, W, 0);
          gl.addColorStop(0, 'rgba(253,224,71,0)');
          gl.addColorStop(0.5, 'rgba(253,224,71,0.95)');
          gl.addColorStop(1, 'rgba(253,224,71,0)');
          ctx.save();
          ctx.shadowColor = '#fde047';
          ctx.shadowBlur = 16;
          ctx.fillStyle = gl;
          ctx.fillRect(0, ly - 3, W, 6);
          ctx.restore();
          for (const t of tiles) {
            const d = depth(t.y + th() / 2);
            const w = (lw() - 10) * d;
            const h = (th() - 10) * d;
            const cx = P((t.lane + 0.5) * lw(), t.y + th() / 2);
            const x = cx - w / 2;
            const y = t.y + (th() - h) / 2;
            const lit = t.hit && !t.missed;
            const [top, bot, glow, side] = lit ? ['#fff3a0', '#f5b014', '#fde047', '#a87400'] : LANE_COLORS[t.lane];
            const thick = 9 * d;
            ctx.globalAlpha = t.hit ? Math.max(0, 1 - t.hit * 2.5) : 1;
            // The block's side, then its glowing face and a shine.
            ctx.fillStyle = side;
            roundRect(ctx, x, y + thick, w, h, 12 * d);
            ctx.fill();
            ctx.save();
            ctx.shadowColor = glow;
            ctx.shadowBlur = 18 * d;
            const gr = ctx.createLinearGradient(0, y, 0, y + h);
            gr.addColorStop(0, top);
            gr.addColorStop(1, bot);
            ctx.fillStyle = gr;
            roundRect(ctx, x, y, w, h, 12 * d);
            ctx.fill();
            ctx.restore();
            ctx.fillStyle = 'rgba(255,255,255,0.35)';
            roundRect(ctx, x + 6 * d, y + 4 * d, w - 12 * d, h * 0.28, 8 * d);
            ctx.fill();
            text(ctx, t.v, cx, y + h / 2 + 1, Math.max(14, 30 * d), lit || t.lane === 2 ? '#4a2a00' : '#fff');
            ctx.globalAlpha = 1;
          }
          if (g.score === 0) text(ctx, `Tap ${next}!`, W / 2, H - 24, 18, '#fde047', 'rgba(0,0,0,0.4)');
        },
        down(p) {
          // Undo the picture's perspective to find the lane.
          const lane = Math.max(0, Math.min(lanes - 1, Math.floor((g.W / 2 + (p.x - g.W / 2) / depth(p.y)) / lw())));
          const t = tiles.filter((x) => !x.hit && x.lane === lane && p.y > x.y - 20 && p.y < x.y + th() + 20).sort((a, b) => b.y - a.y)[0];
          if (!t) return;
          t.hit = 0.001;
          if (t.good && t.v === next) {
            playNote(SONG[note % SONG.length]);
            note += 1;
            g.add(1);
            g.burst(t.lane * lw() + lw() / 2, t.y + th() / 2, '#fde047', 10, 150);
            next += step;
            speed = Math.min(300, speed + 3);
            prompt();
          } else if (t.good) {
            // A counting tile, but not the next one: count in order.
            t.hit = 0;
            g.float(lane * lw() + lw() / 2, t.y, `${next} first`, '#fde047');
          } else {
            t.missed = true;
            g.lose(lane * lw() + lw() / 2, t.y + th() / 2, `${t.v} isn't next. We skip it!`);
          }
        },
      };
    },
  });
  // Full screen, like Pop the Bubbles: the runway fills the screen and the
  // hearts, score and level float on top.
  return (
    <div className="game game-arcade nk-full">
      <div className="nk-bar">
        {onExit && (
          <button type="button" className="bub-back" aria-label="Back" onClick={onExit}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
        {top && <div className="bub-level">{top}</div>}
      </div>
      {view}
    </div>
  );
}
