import { useEffect, useRef, useState } from 'react';
import { ProjectStrip } from './Project.jsx';
import { LADDER, WORLDS, goals, levelStars, openUpTo, startLevel } from './levels.js';

// The levels of one game (levels.js), world by world: stars won on each,
// the open ones to play, a lock on the rest. Starts on the furthest open
// level; tap another open one to play it instead.
const GRADE_NAME = { p: 'Pre-K', k: 'Kindergarten', 1: '1st grade', 2: '2nd grade', 3: '3rd grade', 4: '4th grade' };
const STAR_WORD = { bubbles: 'pops', snake: 'answers', digDown: 'blocks' };

export default function LevelMap({ game, playerId, grade, how, best, onStart }) {
  const stars = levelStars(playerId, game);
  const open = openUpTo(playerId, game, grade);
  const [sel, setSel] = useState(open);
  const selRef = useRef(null);
  useEffect(() => {
    selRef.current?.scrollIntoView({ block: 'center', inline: 'center' });
  }, []);
  // Levels grouped into worlds, in order (Pre-K and K share the Meadow).
  const groups = [];
  LADDER.forEach((l, i) => {
    const w = WORLDS[l.grade];
    if (!groups.length || groups[groups.length - 1].world.name !== w.name) groups.push({ world: w, grades: [], items: [] });
    const g = groups[groups.length - 1];
    if (!g.grades.includes(l.grade)) g.grades.push(l.grade);
    g.items.push(i);
  });
  const lv = LADDER[sel];
  const [g1, g2, g3] = goals(game, sel);
  const word = STAR_WORD[game] || 'right';
  return (
    <div className="lvl">
      <p className="mm-how">{how}</p>
      <ProjectStrip playerId={playerId} game={game} />
      <div className="lvl-worlds">
        {groups.map((g) => (
          <section key={g.world.name} className="lvl-world" style={{ '--w-from': g.world.from, '--w-to': g.world.to }}>
            <h4 className="lvl-world-name">
              {g.world.name} <small>{g.grades.map((x) => GRADE_NAME[x]).join(' & ')}</small>
            </h4>
            <div className="lvl-path">
              {g.items.map((i) => {
                const locked = i > open;
                const st = stars[i] || 0;
                return (
                  <button
                    key={i}
                    ref={i === sel ? selRef : null}
                    type="button"
                    className={`lvl-dot${locked ? ' lvl-locked' : ''}${i === sel ? ' lvl-sel' : ''}${st ? ' lvl-done' : ''}${i === open && !st ? ' lvl-next' : ''}`}
                    disabled={locked}
                    aria-label={locked ? `Level ${i + 1}, locked` : `Level ${i + 1}, ${st} stars`}
                    onClick={() => setSel(i)}
                  >
                    <b>{locked ? '🔒' : i + 1}</b>
                    <span className="lvl-stars" aria-hidden="true">
                      {[1, 2, 3].map((n) => (
                        <i key={n} className={n <= st ? 'lvl-star-on' : ''}>
                          ★
                        </i>
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <div className="lvl-pick">
        <p className="lvl-pick-title">
          Level {sel + 1}: {lv.name}
        </p>
        <p className="lvl-pick-goals">
          Get {g1} {word} to pass · {g2} for ★★ · {g3} for ★★★
        </p>
        {sel < startLevel(grade) && <p className="lvl-pick-note">An easier level, for warming up.</p>}
        <button type="button" className="pill-btn-primary pill-btn-full ops-go" onClick={() => onStart(sel)}>
          Play level {sel + 1}
        </button>
        <p className="mm-best">{best ? `Your best: ${best}` : 'Your first game!'}</p>
      </div>
    </div>
  );
}
