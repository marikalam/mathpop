import Pip from './Pip.jsx';

// The 3, 2, 1, Go! before a game, filling the screen: the game's colours
// with soft lights, a big chunky number in a glowing ring, Pip cheering,
// and how to play on a glass card.
const LIGHTS = [
  [12, 18, 90, 0],
  [78, 12, 60, -2],
  [86, 62, 120, -4],
  [8, 74, 70, -1],
  [50, 88, 50, -3],
  [30, 40, 36, -5],
];

export default function Countdown({ count, title, how, best, colors = ['#4e8ff7', '#3a6fd8'], top, go = 'Go!', onExit }) {
  const [from, to] = colors;
  return (
    <div className="cd" style={{ '--cd-a': from, '--cd-b': to }} role="timer" aria-live="assertive" aria-label={count ? String(count) : go}>
      {LIGHTS.map(([x, y, s, d], i) => (
        <i key={i} className="cd-light" aria-hidden="true" style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, animationDelay: `${d}s` }} />
      ))}
      {onExit && (
        <button type="button" className="cd-back" aria-label="Back" onClick={onExit}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
      <div className="cd-card">
        {title && <b>{title}</b>}
        {how && <p>{how}</p>}
        {top}
      </div>
      <div className="cd-stage">
        <span className="cd-ring" key={`r${count}`} aria-hidden="true" />
        <span className={`cd-num${count ? '' : ' cd-go'}`} key={count}>
          {count || go}
        </span>
      </div>
      <span className="cd-pip" aria-hidden="true">
        <Pip size={84} mood="cheer" />
      </span>
      {best && <span className="cd-best">{best}</span>}
    </div>
  );
}
