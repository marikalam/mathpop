import { useEffect, useRef, useState } from 'react';
import Pip from './Pip.jsx';
import { Confetti } from './Celebrate.jsx';
import { playCorrectChime, playStickerPick, playStickerStick, speak } from './sound.js';
import { finishExplore } from './dailyMath.js';

// Tap & learn: a Daily Math sheet for the littlest (about 2 to 4). Every
// tap is right: each one shows the next bit of a number idea and says it.
// The ideas are the classic first ones from Montessori and Singapore math:
//   count    one tap, one thing, one number (Montessori 1-to-1 counting)
//   rods     Montessori number rods: red and blue parts, "this rod is 4"
//   cards    Montessori cards and counters: the numeral, then that many
//            counters in pairs (so odd numbers have one left over)
//   frame    Singapore ten frame: fill it, "5 and 2 make 7"
//   bond     Singapore number bond: two parts make the whole
//   more     comparing two groups: which has more
const CARDS = 8;
const THINGS = ['🍎', '🦆', '⭐', '🐟', '🍓', '🐞', '🚗', '🌸'];
const NAMES = { '🍎': 'apples', '🦆': 'ducks', '⭐': 'stars', '🐟': 'fish', '🍓': 'strawberries', '🐞': 'ladybugs', '🚗': 'cars', '🌸': 'flowers' };
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];

function makeCards() {
  const kinds = ['count', 'rods', 'frame', 'bond', 'cards', 'more', 'count', 'frame'];
  return kinds.map((kind) => {
    const thing = pick(THINGS);
    if (kind === 'frame') return { kind, thing, n: rand(3, 10) };
    if (kind === 'bond') {
      const a = rand(1, 3);
      return { kind, thing, a, b: rand(1, 5 - a) };
    }
    if (kind === 'more') {
      const a = rand(1, 5);
      let b = rand(1, 5);
      while (b === a) b = rand(1, 5);
      return { kind, thing, a, b };
    }
    return { kind, thing, n: rand(kind === 'count' ? 2 : 1, 5) };
  });
}

// How many taps each card takes, and what each tap says.
function stepsOf(c) {
  const nm = NAMES[c.thing];
  if (c.kind === 'count') return [...Array.from({ length: c.n }, (_, k) => `${k + 1}`), `${c.n} ${c.n === 1 ? 'one' : nm}!`];
  if (c.kind === 'rods') return [...Array.from({ length: c.n }, (_, k) => `${k + 1}`), `This rod is ${c.n}!`];
  if (c.kind === 'cards') return [`This is ${c.n}.`, ...Array.from({ length: c.n }, (_, k) => `${k + 1}`), `${c.n}!${c.n > 1 ? (c.n % 2 ? ' One is left over.' : ' Every one has a partner.') : ''}`];
  if (c.kind === 'frame')
    return [...Array.from({ length: c.n }, (_, k) => `${k + 1}`), c.n === 10 ? 'Ten! The ten frame is full!' : c.n > 5 ? `5 and ${c.n - 5} make ${c.n}!` : c.n === 5 ? 'Five! One full row.' : `${c.n}!`];
  if (c.kind === 'bond') return [`${c.a}`, `and ${c.b}`, `${c.a} and ${c.b} make ${c.a + c.b}!`];
  return [`${c.a}`, `${c.b}`, `${Math.max(c.a, c.b)} is more than ${Math.min(c.a, c.b)}!`];
}
const TITLES = { count: 'Count with me', rods: 'Number rod', cards: 'Number and counters', frame: 'Ten frame', bond: 'Number bond', more: 'Which is more?' };

function Things({ thing, n, shown, className = '', badge = false }) {
  return (
    <div className={`tl-things ${className}`}>
      {Array.from({ length: n }, (_, k) => (
        <span key={k} className={`tl-thing${k < shown ? ' tl-on' : ''}`}>
          {thing}
          {badge && k < shown && k === shown - 1 && <i className="tl-num">{k + 1}</i>}
        </span>
      ))}
    </div>
  );
}

function Card({ c, t }) {
  const steps = stepsOf(c);
  const done = t >= steps.length;
  if (c.kind === 'count') return <>
    <Things thing={c.thing} n={c.n} shown={Math.min(t, c.n)} className="tl-big" badge />
    {done || t > c.n ? <div className="tl-numeral">{c.n}</div> : null}
  </>;
  if (c.kind === 'rods')
    return (
      <>
        <div className="tl-rod" style={{ '--n': c.n }}>
          {Array.from({ length: c.n }, (_, k) => (
            <span key={k} className={`tl-seg ${k % 2 ? 'tl-blue' : 'tl-red'}${k < t ? ' tl-on' : ''}`}>{k < t ? k + 1 : ''}</span>
          ))}
        </div>
        {t > c.n && <div className="tl-numeral">{c.n}</div>}
      </>
    );
  if (c.kind === 'cards') {
    const placed = Math.max(0, Math.min(t - 1, c.n));
    return (
      <>
        <div className={`tl-numeral${t >= 1 ? ' tl-in' : ' tl-ghost'}`}>{c.n}</div>
        <div className="tl-pairs">
          {Array.from({ length: Math.ceil(c.n / 2) }, (_, r) => (
            <div key={r} className="tl-pair">
              {[0, 1].map((s) => {
                const k = r * 2 + s;
                if (k >= c.n) return null;
                return <span key={s} className={`tl-dot${k < placed ? ' tl-on' : ''}`} />;
              })}
            </div>
          ))}
        </div>
      </>
    );
  }
  if (c.kind === 'frame') {
    const filled = Math.min(t, c.n);
    return (
      <>
        <div className="tl-frame">
          {Array.from({ length: 10 }, (_, k) => (
            <span key={k} className="tl-cell">
              {k < filled && <i className={`tl-counter${k >= 5 ? ' tl-second' : ''}`}>{c.thing}</i>}
            </span>
          ))}
        </div>
        {t > c.n && <div className="tl-numeral">{c.n}</div>}
      </>
    );
  }
  if (c.kind === 'bond')
    return (
      <div className="tl-bond">
        <div className={`tl-whole${t >= 3 ? ' tl-in' : ''}`}>
          {t >= 3 ? <><b>{c.a + c.b}</b><Things thing={c.thing} n={c.a + c.b} shown={c.a + c.b} /></> : <b>?</b>}
        </div>
        <svg className="tl-lines" viewBox="0 0 200 40" aria-hidden="true">
          <line x1="100" y1="0" x2="45" y2="40" />
          <line x1="100" y1="0" x2="155" y2="40" />
        </svg>
        <div className="tl-parts">
          <div className={`tl-part${t >= 1 ? ' tl-in' : ''}`}>
            <b>{c.a}</b>
            <Things thing={c.thing} n={c.a} shown={t >= 1 ? c.a : 0} />
          </div>
          <div className={`tl-part${t >= 2 ? ' tl-in' : ''}`}>
            <b>{c.b}</b>
            <Things thing={c.thing} n={c.b} shown={t >= 2 ? c.b : 0} />
          </div>
        </div>
      </div>
    );
  const winner = c.a > c.b ? 0 : 1;
  return (
    <div className="tl-more">
      {[c.a, c.b].map((n, s) => (
        <div key={s} className={`tl-side${t > s ? ' tl-in' : ''}${t >= 3 && s === winner ? ' tl-win' : ''}`}>
          <Things thing={c.thing} n={n} shown={t > s ? n : 0} />
          <b>{t > s ? n : ''}</b>
          {t >= 3 && s === winner && <span className="tl-crown">More!</span>}
        </div>
      ))}
    </div>
  );
}

export default function TapLearn({ playerId, grade, onExit, onDone }) {
  const [cards] = useState(makeCards);
  const [i, setI] = useState(0);
  const [t, setT] = useState(0);
  const [over, setOver] = useState(false);
  const start = useRef(Date.now());
  const wait = useRef(false);
  const c = cards[i];
  const steps = c ? stepsOf(c) : [];
  useEffect(() => {
    if (!over) speak(`${TITLES[c.kind]}. Tap anywhere!`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);
  function tap() {
    if (over || wait.current) return;
    const nt = t + 1;
    setT(nt);
    speak(steps[t]);
    if (nt < steps.length) {
      playStickerPick();
      return;
    }
    // The card is done: a chime, then the next one.
    playCorrectChime();
    wait.current = true;
    setTimeout(() => {
      wait.current = false;
      if (i + 1 < cards.length) {
        setI(i + 1);
        setT(0);
      } else {
        finishExplore(playerId, grade, { of: cards.length, secs: (Date.now() - start.current) / 1000 });
        setOver(true);
        playStickerStick();
        speak('You did it! Great learning today!');
        onDone?.(cards.length, cards.length);
      }
    }, 2200);
  }
  if (over)
    return (
      <div className="game game-pz dm-sheet tl-sheet">
        <Confetti pieces={60} />
        <div className="dm-result dm-win">
          <Pip size={100} mood="cheer" className="dm-pip-dance" />
          <h2>You did it!</h2>
          <p className="dm-why">Great learning today! Today’s sheet is done.</p>
          <div className="dm-actions">
            <button type="button" className="mi-sail" onClick={() => onExit('again')}>
              Another one
            </button>
            <button type="button" className="bakery-btn" onClick={() => onExit('home')}>
              Done
            </button>
          </div>
        </div>
      </div>
    );
  return (
    <div className="game game-pz dm-sheet tl-sheet">
      <div className="tl-progress" aria-label={`${i + 1} of ${cards.length}`}>
        {cards.map((_, k) => (
          <span key={k} className={k < i ? 'tl-p-done' : k === i ? 'tl-p-now' : ''} />
        ))}
      </div>
      <button type="button" className={`tl-card tl-k-${c.kind}`} onClick={tap} aria-label={`${TITLES[c.kind]}. Tap to keep going.`}>
        <span className="tl-title">{TITLES[c.kind]}</span>
        <Card c={c} t={t} />
        <span className="tl-say" aria-live="polite">
          {t > 0 ? steps[t - 1] : 'Tap anywhere!'}
        </span>
        {t === 0 && <span className="tl-hand" aria-hidden="true">👆</span>}
      </button>
    </div>
  );
}

export const TAP_LEARN_CARDS = CARDS;
