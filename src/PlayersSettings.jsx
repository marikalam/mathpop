import { useEffect, useState } from 'react';
import Avatar from './Avatar.jsx';
import { Switch, recentLine } from './DailyMath.jsx';
import { LEVELS, MUL_COUNT, SHEETS_A_DAY, STEPS, dailyFor, exploreOn, gradeLike, levelOf, mulStepOf, setExploreOn, setMulOn, setStep, stepName } from './dailyMath.js';

// Settings > Players & learning, laid out like a phone's own Settings: a
// list of the children (tap one), and a page for each child with
// everything about them in one place: name, Daily Math (step, times
// tables, Tap & learn), how they're doing, and Remove at the bottom.
// Changes save on their own (onCommit), so there's no Save button.

// Up to 6 children in a family.
export const MAX_CHILDREN = 6;
const TAP_LEARN_UNTIL = STEPS.findIndex((x) => x[0] === 'Trace 1, 2 and 3') + 8;
const TIMES_FROM = STEPS.findIndex((x) => x[0] === 'Times 2 and 10');

function useDailyChanges() {
  const [, setN] = useState(0);
  useEffect(() => {
    const f = () => setN((n) => n + 1);
    window.addEventListener('mathpop-daily-changed', f);
    return () => window.removeEventListener('mathpop-daily-changed', f);
  }, []);
}

const levelLine = (d) => (exploreOn(d) ? 'Tap & learn' : `Level ${levelOf(d.step).n} · ${gradeLike(d.step).replace(/^like /, '')}`);

function Chevron() {
  return (
    <svg className="pl-chev" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function PlayersSettings({ players, progressFor, onRename, onRemove, onAdd, syncNote }) {
  useDailyChanges();
  const [openId, setOpenId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const open = players.find((p) => p.id === openId);
  if (open) return <PlayerPage player={open} stats={progressFor(open)} canRemove={players.length > 1} onRename={onRename} onRemove={onRemove} onBack={() => setOpenId(null)} />;
  const add = (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    onAdd(name);
    setNewName('');
    setAdding(false);
  };
  return (
    <div className="pl">
      <h4 className="pl-group-title">Children</h4>
      <ul className="pl-group">
        {players.map((p) => {
          const d = dailyFor(p.id, p.grade);
          const done = d.done >= SHEETS_A_DAY;
          return (
            <li key={p.id}>
              <button type="button" className="pl-row" onClick={() => setOpenId(p.id)}>
                <Avatar profile={p.id} size={40} />
                <span className="pl-row-main">
                  <b>{p.name || 'Player'}</b>
                  <small>{levelLine(d)}</small>
                </span>
                <span className={`pl-sheet${done ? ' pl-sheet-done' : ''}`}>{done ? '✓ Sheet done' : 'Sheet to do'}</span>
                <Chevron />
              </button>
            </li>
          );
        })}
        {players.length >= MAX_CHILDREN ? (
          <li className="pl-row pl-full">A family can have up to {MAX_CHILDREN} children.</li>
        ) : (
        <li>
          {adding ? (
            <form className="pl-row pl-add-form" onSubmit={add}>
              <input autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Child's first name" aria-label="Child's first name" maxLength={24} />
              <button type="submit" className="pl-add-go" disabled={!newName.trim()}>
                Add
              </button>
              <button type="button" className="pl-add-cancel" onClick={() => setAdding(false)}>
                Cancel
              </button>
            </form>
          ) : (
            <button type="button" className="pl-row pl-add" onClick={() => setAdding(true)}>
              <span className="pl-plus" aria-hidden="true">+</span>
              <b>Add a child</b>
            </button>
          )}
        </li>
        )}
      </ul>
      <p className="pl-foot">Tap a child to change their name, Daily Math step and times tables. Changes save on their own.{syncNote ? ` ${syncNote}` : ''}</p>
    </div>
  );
}

function PlayerPage({ player, stats, canRemove, onRename, onRemove, onBack }) {
  const d = dailyFor(player.id, player.grade);
  const [name, setName] = useState(player.name);
  const saveName = () => {
    const v = name.trim();
    if (!v) setName(player.name);
    else if (v !== player.name) onRename(player.id, v);
  };
  const lv = levelOf(d.step);
  return (
    <div className="pl">
      <button type="button" className="pl-back" onClick={() => { saveName(); onBack(); }}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Children
      </button>
      <div className="pl-hero">
        <Avatar profile={player.id} size={72} />
        <h3>{player.name || 'Player'}</h3>
        <p>{exploreOn(d) ? 'Tap & learn sheets' : `Level ${lv.n}: ${lv.name} · ${gradeLike(d.step)}`}</p>
      </div>

      <h4 className="pl-group-title">Name</h4>
      <div className="pl-group">
        <label className="pl-field">
          <span>First name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} onBlur={saveName} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} maxLength={24} aria-label="First name" />
        </label>
      </div>

      <h4 className="pl-group-title">Daily Math</h4>
      <div className="pl-group">
        <label className="pl-field">
          <span>Step</span>
          <select value={d.step} onChange={(e) => setStep(player.id, player.grade, Number(e.target.value))} aria-label="Daily Math step">
            {LEVELS.map(([first, lname], li) => (
              <optgroup key={lname} label={`Level ${li + 1}: ${lname}`}>
                {STEPS.slice(first, LEVELS[li + 1]?.[0] ?? STEPS.length).map((st, j) => (
                  <option key={first + j} value={first + j}>
                    {first + j + 1}. {st[0]}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        {d.step < TIMES_FROM && (
          <div className="pl-field">
            <span>
              Times tables in every sheet
              <small>{d.mulOn ? `Up to ${MUL_COUNT} on each sheet: ${stepName(mulStepOf(d))}` : `Adds up to ${MUL_COUNT} times-table questions`}</small>
            </span>
            <Switch label={`Times tables for ${player.name}`} on={!!d.mulOn} onChange={(on) => setMulOn(player.id, player.grade, on)} />
          </div>
        )}
        {(d.step < TAP_LEARN_UNTIL || exploreOn(d)) && (
          <div className="pl-field">
            <span>
              Tap &amp; learn
              <small>Easy sheets for little ones, where every tap is right</small>
            </span>
            <Switch label={`Tap and learn for ${player.name}`} on={exploreOn(d)} onChange={(on) => setExploreOn(player.id, player.grade, on)} />
          </div>
        )}
      </div>
      <p className="pl-foot">One sheet a day. Two great sheets in a row move {player.name || 'them'} up a step; two hard ones move them back.</p>

      <h4 className="pl-group-title">How it’s going</h4>
      <div className="pl-group">
        <div className="pl-field pl-stat">
          <span>Working on</span>
          <b>{stepName(d.step)}</b>
        </div>
        <div className="pl-field pl-stat">
          <span>Today’s sheet</span>
          <b className={d.done >= SHEETS_A_DAY ? 'pl-ok' : ''}>{d.done >= SHEETS_A_DAY ? 'Done ✓' : 'Not yet'}</b>
        </div>
        {d.log.length > 0 && (
          <div className="pl-field pl-stat">
            <span>Recent sheets</span>
            <b>{recentLine(d.log).replace(/^Last \d+ sheets?: /, '')}</b>
          </div>
        )}
        <div className="pl-field pl-stat">
          <span>Practice</span>
          <b>{stats?.total ? `${stats.total} solved · ${Math.round((stats.correct / stats.total) * 100)}% right` : 'Not played yet'}</b>
        </div>
      </div>

      {canRemove && (
        <div className="pl-group pl-danger">
          <button
            type="button"
            className="pl-remove"
            onClick={() => {
              if (onRemove(player.id)) onBack();
            }}
          >
            Remove {player.name || 'this child'}
          </button>
        </div>
      )}
    </div>
  );
}
