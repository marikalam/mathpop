import { useState } from 'react';
import { SHEETS_A_DAY, STEPS, clock, dailyFor, gradeLike, levelOf, stepName } from './dailyMath.js';
import { gameBests } from './Games.jsx';
import { streakDays, weekSummary } from './todayPlan.js';
import { gradeInfo } from './grades.js';
import { playHistory } from './playTime.js';

// Player stats, for grown-ups: how each child is doing. Daily Math (their
// level and step, sheets each day for two weeks, scores and times, steps
// moved up), the week's rounds, the streak, and best game scores. All from
// what's kept for each player.
const dayKey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const shortDay = (d) => d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2);
function lastDays(n) {
  const out = [];
  for (let k = n - 1; k >= 0; k--) {
    const d = new Date();
    d.setDate(d.getDate() - k);
    out.push(d);
  }
  return out;
}
// Right on the first try (older sheets: from their saved questions, or
// as recorded).
const firstOf = (s) => s.first ?? (Array.isArray(s.qs) && s.qs.length === s.of ? s.qs.filter((x) => x[3] === 1).length : s.right);
const great = (s) => firstOf(s) >= Math.ceil(s.of * 0.9) && s.secs <= s.goal;

// One sheet's questions: what was asked, the first answer, right or wrong.
function SheetHistory({ qs }) {
  if (!qs || !qs.length) return <p className="ps-empty">The questions are saved for sheets done from now on.</p>;
  const say = (t) => (t.includes('?') ? t : `${t} = ?`);
  return (
    <div className="ps-qs">
      {qs.map(([text, answer, given, ok], k) => (
        <span key={k} className={ok ? 'ps-q-ok' : 'ps-q-bad'}>
          {ok ? '✓' : '✗'} {say(text).replace('?', String(answer))}
          {!ok && <small> said {given}</small>}
        </span>
      ))}
    </div>
  );
}

function PlayerCard({ player, topicName }) {
  const [open, setOpen] = useState(null);
  const grade = gradeInfo(player.grade).id;
  const d = dailyFor(player.id, grade);
  const log = d.log || [];
  const days = lastDays(14);
  const byDay = days.map((dt) => {
    const k = dayKey(dt);
    const sheets = log.filter((s) => s.day === k);
    return { dt, k, sheets, pct: sheets.length ? Math.round((sheets.reduce((a, s) => a + firstOf(s) / s.of, 0) / sheets.length) * 100) : null };
  });
  const week = byDay.slice(-7).flatMap((x) => x.sheets);
  const weekPct = week.length ? Math.round((week.reduce((a, s) => a + firstOf(s) / s.of, 0) / week.length) * 100) : null;
  const daysAllDone = byDay.slice(-7).filter((x) => x.sheets.length >= SHEETS_A_DAY).length;
  // Steps moved up: the highest step reached in the log, past the first one.
  const firstStep = log.length ? log[0].step : d.step;
  const movedUp = Math.max(0, d.step - firstStep);
  // Days in a row with a sheet (today counts once a sheet is done).
  let sheetStreak = 0;
  for (let k = byDay.length - (byDay[byDay.length - 1].sheets.length ? 1 : 2); k >= 0 && byDay[k].sheets.length; k--) sheetStreak++;
  // The questions missed most in the last 20 sheets.
  const missCount = {};
  for (const sh of log.slice(-20)) for (const [text, , , ok] of sh.qs || []) if (!ok) missCount[text] = (missCount[text] || 0) + 1;
  const missed = Object.entries(missCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const ws = weekSummary(player.id);
  const bests = gameBests(player.id, grade).slice(0, 6);
  const lv = levelOf(d.step);
  // Time in MathPop each day (playTime.js), in minutes.
  const played = playHistory(player.id, 14).map((x) => ({ ...x, min: Math.round(x.sec / 60) }));
  const weekMin = played.slice(-7).reduce((n, x) => n + x.min, 0);
  const topMin = Math.max(10, ...played.map((x) => x.min));
  const minText = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`);
  return (
    <div className="ps-player">
      <div className="ps-tiles">
        <div className="ps-tile">
          <b>{minText(weekMin)}</b>
          <span>playing this week</span>
        </div>
        <div className="ps-tile">
          <b>Level {lv.n}</b>
          <span>
            {lv.name} ({gradeLike(d.step)})
          </span>
        </div>
        <div className="ps-tile">
          <b>Step {d.step + 1}</b>
          <span>
            of {STEPS.length}: {stepName(d.step)}
          </span>
        </div>
        <div className="ps-tile">
          <b>{week.length}</b>
          <span>sheets this week</span>
        </div>
        <div className="ps-tile">
          <b>{weekPct === null ? '–' : `${weekPct}%`}</b>
          <span>right on sheets this week</span>
        </div>
        <div className="ps-tile">
          <b>{daysAllDone} of 7</b>
          <span>days with a sheet done</span>
        </div>
        <div className="ps-tile">
          <b>{Math.max(sheetStreak, 0)}</b>
          <span>days in a row with sheets{streakDays(player.id) ? ` · ${streakDays(player.id)} playing` : ''}</span>
        </div>
      </div>

      <section className="ps-card">
        <h3>Time playing, last 2 weeks</h3>
        <div className="ps-chart ps-time" role="img" aria-label="Minutes played each day for the last two weeks">
          {played.map((x) => (
            <div key={x.day.toDateString()} className="ps-day" title={`${x.day.toLocaleDateString()}: ${minText(x.min)}`}>
              <div className="ps-time-col">
                {x.min > 0 && <em>{x.min}</em>}
                <i style={{ height: `${Math.round((x.min / topMin) * 100)}%` }} />
              </div>
              <small>{shortDay(x.day)}</small>
            </div>
          ))}
        </div>
        <p className="ps-key">Minutes with MathPop open, each day (counted from now on, on every phone and tablet).</p>
      </section>

      <section className="ps-card">
        <h3>Daily Math sheets, last 2 weeks</h3>
        <div className="ps-chart" role="img" aria-label="Sheets each day for the last two weeks">
          {byDay.map((x) => (
            <div key={x.k} className="ps-day" title={`${x.dt.toLocaleDateString()}: ${x.sheets.length} sheets${x.pct !== null ? `, ${x.pct}% right` : ''}`}>
              <div className="ps-bars">
                {Array.from({ length: Math.max(SHEETS_A_DAY, x.sheets.length) }, (_, j) => {
                  const s = x.sheets[j];
                  return <i key={j} className={s ? (great(s) ? 'ps-great' : 'ps-done') : 'ps-none'} />;
                })}
              </div>
              <small>{shortDay(x.dt)}</small>
            </div>
          ))}
        </div>
        <p className="ps-key">
          <i className="ps-great" /> great sheet (90% right, in time) <i className="ps-done" /> done <i className="ps-none" /> not done
        </p>
        {movedUp > 0 && (
          <p className="ps-note">
            Moved up {movedUp} {movedUp === 1 ? 'step' : 'steps'} since {log.length ? 'their first saved sheet' : 'starting'}.
          </p>
        )}
      </section>

      <section className="ps-card">
        <h3>Recent sheets</h3>
        <p className="ps-note">Tap a sheet to see every question: what they answered, right or wrong.</p>
        {missed.length > 0 && (
          <p className="ps-note">
            <b>Often missed lately:</b> {missed.map(([t, n]) => `${t} (${n}×)`).join(', ')}
          </p>
        )}
        {log.length === 0 ? (
          <p className="ps-empty">No sheets yet.</p>
        ) : (
          <table className="ps-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Step</th>
                <th>Right</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {log
                .slice(-10)
                .reverse()
                .map((s, k) => [
                  <tr key={k} className={`ps-row${great(s) ? ' ps-row-great' : ''}${open === s.id ? ' ps-row-open' : ''}`} onClick={() => setOpen(open === s.id ? null : s.id)}>
                    <td>
                      {open === s.id ? '▾' : '▸'} {s.day.split('-').slice(1).join('/')}
                    </td>
                    <td>{stepName(s.step)}</td>
                    <td>
                      {firstOf(s)}/{s.of}
                    </td>
                    <td className={s.secs > s.goal ? 'ps-slow' : ''}>
                      {clock(s.secs)} <small>/ {clock(s.goal)}</small>
                    </td>
                  </tr>,
                  open === s.id && (
                    <tr key={`${k}-q`} className="ps-row-qs">
                      <td colSpan={4}>
                        <SheetHistory qs={s.qs} />
                      </td>
                    </tr>
                  ),
                ])}
            </tbody>
          </table>
        )}
      </section>

      <section className="ps-card">
        <h3>Games and practice this week</h3>
        {ws.rounds === 0 ? (
          <p className="ps-empty">No practice rounds in the last 7 days.</p>
        ) : (
          <p className="ps-note">
            {ws.rounds} {ws.rounds === 1 ? 'round' : 'rounds'} on {ws.days} {ws.days === 1 ? 'day' : 'days'}, {ws.total ? Math.round((ws.correct / ws.total) * 100) : 0}% right
            {ws.fixed ? `, ${ws.fixed} mistakes fixed` : ''}. Most played: {ws.topGames.map((g) => topicName(g.mode)).join(', ')}.
          </p>
        )}
        {bests.length > 0 && (
          <div className="ps-bests">
            {bests.map((g) => (
              <span key={g.id}>
                <b>{g.title}</b> best {g.best} {g.word}
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function PlayerStats({ players, current, topicName }) {
  const [who, setWho] = useState(current || players[0]?.id);
  const player = players.find((p) => p.id === who) || players[0];
  if (!player) return null;
  return (
    <div className="ps">
      <div className="home-tabs settings-tabs" role="tablist" aria-label="Which player">
        {players.map((p) => (
          <button key={p.id} type="button" role="tab" aria-selected={p.id === player.id} className={`home-tab${p.id === player.id ? ' home-tab-on' : ''}`} onClick={() => setWho(p.id)}>
            {p.name}
          </button>
        ))}
      </div>
      <PlayerCard key={player.id} player={player} topicName={topicName} />
    </div>
  );
}
