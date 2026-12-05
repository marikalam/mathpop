import { useEffect, useState } from 'react';
import Pip from './Pip.jsx';
import { speak } from './sound.js';
import { LOCK_MODES, lockFor, setLock, useLocks } from './gameLock.js';
import { LIMITS, SESSION_MINUTES, earning, SESSION_NOTES, clockText, dailyLeft, endSession, limitFor, minutesText, session, sessionLeft, setLimit, startSession, usedSeconds, usePlayTimes } from './playTime.js';

// Players & grades: a daily play time limit for each player. Every change
// goes through the parental gate (`gated`), so only a grown-up can set it.
export function PlayTimeCard({ players, gated, onAdd, onTimer }) {
  usePlayTimes();
  const s = session();
  const sLeft = sessionLeft();
  return (
    <section className="sgm-card pt-card" aria-labelledby="pt-title">
      <div className="sgm-head">
        <h3 id="pt-title">Play time</h3>
        <p>A daily limit for each player. Time counts while MathPop is open, and starts again each morning.</p>
      </div>
      <div className="pt-row">
        <div className="pt-who">
          <b>Session timer</b>
          <small>{s.on ? (sLeft > 0 ? `${clockText(sLeft)} left, then: ${s.note}` : `Time's up: ${s.note}`) : 'Play for a set time, then a message like "Time for your worksheet!"'}</small>
        </div>
        <button type="button" className="pt-more" onClick={onTimer}>
          {s.on ? 'Change or stop the timer' : 'Start a timer'}
        </button>
      </div>
      {players.map((p) => {
        const lim = limitFor(p.id);
        const used = Math.floor(usedSeconds(p.id) / 60);
        const left = dailyLeft(p.id);
        return (
          <div key={p.id} className="pt-row">
            <div className="pt-who">
              <b>{p.name}</b>
              <small>{lim ? `${used} min played today · ${left > 0 ? `${minutesText(left)} left` : "time's up"}` : 'No limit'}</small>
            </div>
            <div className="pt-opts" role="group" aria-label={`Daily limit for ${p.name}`}>
              {LIMITS.map((m) => (
                <button key={m} type="button" className={`pt-opt${lim === m ? ' pt-on' : ''}`} aria-pressed={lim === m} onClick={() => lim !== m && gated(() => setLimit(p.id, m))}>
                  {m ? `${m} min` : 'Off'}
                </button>
              ))}
            </div>
            {lim > 0 && (
              <button type="button" className="pt-more" onClick={() => onAdd(p.id)}>
                + 15 minutes today
              </button>
            )}
          </div>
        );
      })}
    </section>
  );
}

// Shown when time is up: the session timer (with the grown-up's message,
// until a grown-up starts another timer) or today's limit (until tomorrow,
// or a grown-up adds 15 minutes).
export function TimesUp({ name, ja, onAdd, onTimer, onSheet, onHome }) {
  const s = session();
  const timer = s.on && sessionLeft() <= 0;
  const earn = timer && earning() && onSheet;
  useEffect(() => {
    speak(
      earn
        ? `Great playing, ${name}! Do a math sheet to play ${s.earnMinutes || s.minutes} more minutes.`
        : timer
          ? `${s.note} Great playing, ${name}!`
          : ja
            ? `${name}、きょうは ここまで！`
            : `Time's up for today! Great playing, ${name}!`,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="pt-back" role="dialog" aria-modal="true" aria-labelledby="pt-up-title">
      <div className="pt-up">
        <Pip size={110} mood="wave" />
        {earn ? (
          <>
            <h2 id="pt-up-title">Math sheet time!</h2>
            <p>Great playing, {name}! Finish a math sheet to play {s.earnMinutes || s.minutes} more minutes.</p>
            <button type="button" className="mi-sail pt-go pt-earn" onClick={onSheet}>
              Do a math sheet
            </button>
            {onHome && (
              <button type="button" className="hm-skip" onClick={onHome}>
                Go to the main page
              </button>
            )}
          </>
        ) : (
          <>
        <h2 id="pt-up-title">{timer ? s.note : ja ? 'きょうは ここまで！' : "Time's up for today!"}</h2>
        <p>
          {timer
            ? `Great playing, ${name}! When you're done, a grown-up can start another timer.`
            : ja
              ? `${name}、たくさん あそんだね！ また あした あそぼう。`
              : `Great playing, ${name}! MathPop will be ready again tomorrow.`}
        </p>
        <button type="button" className="pt-grown" onClick={timer ? onTimer : onAdd}>
          {timer ? 'Grown-up: start another timer' : ja ? 'おとなの かた: 15ふん ふやす' : 'Grown-up: add 15 minutes'}
        </button>
        {onHome && (
          <button type="button" className="hm-skip" onClick={onHome}>
            {ja ? 'ホームへ' : 'Go to the main page'}
          </button>
        )}
          </>
        )}
      </div>
    </div>
  );
}

// The grown-up's timer sheet (opened after the parental gate): how long,
// and what to say when it's up.
// The grown-up's timer: one question. A math sheet comes first, and each
// finished sheet unlocks this many minutes of games (for whoever is
// playing; switch players with the name at the top).
export function TimerSheet({ onClose }) {
  const s = session();
  const running = s.on && s.earn;
  const [minutes, setMinutes] = useState(running ? s.earnMinutes || s.minutes || 5 : 5);
  const left = sessionLeft();
  return (
    <div className="pt-back pt-sheet-back" role="dialog" aria-modal="true" aria-labelledby="pt-sheet-title">
      <div className="pt-up pt-sheet pt-simple">
        <h2 id="pt-sheet-title">Game time</h2>
        <p className="pt-lead">Math sheet first. Each sheet unlocks:</p>
        <div className="pt-opts pt-mins" role="group" aria-label="Minutes of games for each math sheet">
          {SESSION_MINUTES.map((m) => (
            <button key={m} type="button" className={`pt-opt${minutes === m ? ' pt-on' : ''}`} aria-pressed={minutes === m} onClick={() => setMinutes(m)}>
              {m}
            </button>
          ))}
        </div>
        <p className="pt-lead pt-lead-small">minutes of games</p>
        {running && <p className="pt-now">{left > 0 ? `Now: ${clockText(left)} of games left` : 'Now: waiting for a math sheet'}</p>}
        <button
          type="button"
          className="mi-sail pt-go"
          onClick={() => {
            startSession(minutes, SESSION_NOTES[0], true, minutes);
            onClose();
          }}
        >
          {running ? 'Start over' : 'Start'}
        </button>
        {s.on && (
          <button
            type="button"
            className="pt-grown"
            onClick={() => {
              endSession();
              onClose();
            }}
          >
            Turn off
          </button>
        )}
        <button type="button" className="hm-skip" onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  );
}

// Players & grades (the owner only): lock the games for a player, so only
// Daily Math sheets are open (or the games unlock after today's sheets).
export function GameLockCard({ players, gated }) {
  useLocks();
  return (
    <section className="sgm-card pt-card" aria-labelledby="gl-title">
      <div className="sgm-head">
        <h3 id="gl-title">Game lock</h3>
        <p>Lock the games so only the Daily Math sheets are open, or open the games once today’s 3 sheets are done.</p>
      </div>
      {players.map((p) => {
        const mode = lockFor(p.id);
        return (
          <div key={p.id} className="pt-row">
            <div className="pt-who">
              <b>{p.name}</b>
              <small>{LOCK_MODES.find((m) => m[0] === mode)[2]}</small>
            </div>
            <div className="pt-opts" role="group" aria-label={`Game lock for ${p.name}`}>
              {LOCK_MODES.map(([id, name]) => (
                <button key={id} type="button" className={`pt-opt${mode === id ? ' pt-on' : ''}`} aria-pressed={mode === id} onClick={() => mode !== id && gated(() => setLock(p.id, id))}>
                  {name}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}
