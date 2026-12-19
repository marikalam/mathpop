import { useState } from 'react';
import { GRADES } from './grades.js';
import Pip from './Pip.jsx';

// After a family account is made: who's playing, and about what grade
// they're in. The name replaces "Player 1"; the grade sets where their
// Daily Math sheets start, a little easier than the grade (dailyMath.js
// EASY_START), so the first sheets feel good.
const AGES = { p: 'Toddler (2–4)', k: 'Kindergarten', 1: '1st grade', 2: '2nd grade', 3: '3rd grade', 4: '4th grade +' };

export default function PlayerSetupCard({ onDone }) {
  const [name, setName] = useState('');
  const [grade, setGrade] = useState(null);
  const ready = name.trim() && grade;
  return (
    <div className="handoff-backdrop" role="dialog" aria-modal="true" aria-labelledby="ps-title">
      <div className="handoff-card welcome-card ps-card">
        <div className="welcome-pip">
          <Pip size={70} mood="wave" />
        </div>
        <h2 id="ps-title" className="handoff-title">
          What’s your player’s name?
        </h2>
        <input
          className="welcome-name ps-name"
          type="text"
          placeholder="Their first name"
          autoComplete="off"
          maxLength={20}
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-label="Player’s first name"
        />
        <p className="handoff-text ps-ask">About what grade are they in?</p>
        <div className="ps-grades" role="radiogroup" aria-label="Grade">
          {GRADES.map((g) => (
            <button
              key={g.id}
              type="button"
              role="radio"
              aria-checked={grade === g.id}
              className={`ps-grade${grade === g.id ? ' ps-on' : ''}`}
              style={{ '--grade-color': g.color }}
              onClick={() => setGrade(g.id)}
            >
              {AGES[g.id]}
            </button>
          ))}
        </div>
        <p className="ps-note">Their sheets start a little easier than this, then move up as they master each step.</p>
        <button type="button" className="pill-btn-primary pill-btn-full" disabled={!ready} onClick={() => onDone(name.trim().slice(0, 20), grade)}>
          {name.trim() ? `Let’s go, ${name.trim()}!` : 'Let’s go!'}
        </button>
      </div>
    </div>
  );
}
