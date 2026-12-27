import { totalStars, useStars } from './levels.js';

// Pip's projects: stars from the game levels (levels.js) build them, a
// piece every STARS_PER_PIECE stars. A treehouse, then a rocket, then a
// castle; each drawing grows as pieces are added. Pieces not built yet
// show as a faint outline, so a child can see what's coming.
export const STARS_PER_PIECE = 3;
export const PIECES = 10;

const TREEHOUSE = [
  // trunk
  <path key="1" d="M92 160 L96 70 L108 70 L112 160 Z" fill="#9a6a3f" />,
  // leaves
  <g key="2" fill="#4cbf6b">
    <circle cx="70" cy="58" r="26" />
    <circle cx="102" cy="38" r="30" />
    <circle cx="136" cy="58" r="26" />
  </g>,
  // floor
  <rect key="3" x="62" y="96" width="80" height="8" rx="2" fill="#b7814c" />,
  // walls
  <rect key="4" x="70" y="66" width="64" height="30" fill="#e8b878" />,
  // roof
  <path key="5" d="M64 68 L102 42 L140 68 Z" fill="#e5484d" />,
  // door
  <rect key="6" x="96" y="76" width="14" height="20" rx="3" fill="#7a4d26" />,
  // window
  <g key="7">
    <rect x="76" y="74" width="14" height="12" fill="#bfe6ff" stroke="#7a4d26" strokeWidth="2" />
    <rect x="116" y="74" width="12" height="12" fill="#bfe6ff" stroke="#7a4d26" strokeWidth="2" />
  </g>,
  // ladder
  <g key="8" stroke="#7a4d26" strokeWidth="3">
    <line x1="122" y1="104" x2="128" y2="158" />
    <line x1="134" y1="104" x2="140" y2="158" />
    <line x1="123" y1="116" x2="135" y2="116" />
    <line x1="125" y1="130" x2="137" y2="130" />
    <line x1="126" y1="144" x2="138" y2="144" />
  </g>,
  // flag
  <g key="9">
    <line x1="102" y1="42" x2="102" y2="18" stroke="#555" strokeWidth="2" />
    <path d="M102 18 L120 23 L102 28 Z" fill="#ffcc33" />
  </g>,
  // swing
  <g key="10">
    <line x1="52" y1="72" x2="52" y2="128" stroke="#555" strokeWidth="1.5" />
    <line x1="68" y1="76" x2="68" y2="128" stroke="#555" strokeWidth="1.5" />
    <rect x="48" y="128" width="24" height="5" rx="2" fill="#e5484d" />
  </g>,
];

const ROCKET = [
  // launch pad
  <rect key="1" x="56" y="146" width="88" height="10" rx="3" fill="#8a93a8" />,
  // body
  <rect key="2" x="84" y="60" width="32" height="80" rx="6" fill="#e9eef7" />,
  // nose
  <path key="3" d="M84 62 Q100 18 116 62 Z" fill="#e5484d" />,
  // fins
  <g key="4" fill="#3b6fef">
    <path d="M84 110 L66 140 L84 136 Z" />
    <path d="M116 110 L134 140 L116 136 Z" />
  </g>,
  // window
  <circle key="5" cx="100" cy="82" r="9" fill="#7cc4ff" stroke="#3b6fef" strokeWidth="3" />,
  // stripes
  <g key="6" fill="#ffb347">
    <rect x="84" y="104" width="32" height="5" />
    <rect x="84" y="116" width="32" height="5" />
  </g>,
  // flame
  <path key="7" d="M90 140 Q100 168 110 140 Z" fill="#ff8a3d" />,
  // stars
  <g key="8" fill="#ffd34d">
    <circle cx="40" cy="30" r="3" />
    <circle cx="160" cy="46" r="3" />
    <circle cx="150" cy="16" r="2" />
    <circle cx="52" cy="88" r="2" />
  </g>,
  // moon
  <g key="9">
    <circle cx="160" cy="100" r="16" fill="#f5e6a8" />
    <circle cx="154" cy="96" r="3" fill="#e2cf85" />
  </g>,
  // flag on the pad
  <g key="10">
    <line x1="62" y1="146" x2="62" y2="122" stroke="#555" strokeWidth="2" />
    <path d="M62 122 L78 127 L62 132 Z" fill="#2fae6b" />
  </g>,
];

const CASTLE = [
  // hill
  <path key="1" d="M0 160 Q100 120 200 160 Z" fill="#7fd08a" />,
  // wall
  <rect key="2" x="56" y="90" width="88" height="50" fill="#c9c3d9" />,
  // left tower
  <rect key="3" x="40" y="64" width="26" height="76" fill="#b5aecb" />,
  // right tower
  <rect key="4" x="134" y="64" width="26" height="76" fill="#b5aecb" />,
  // gate
  <path key="5" d="M88 140 L88 116 Q100 102 112 116 L112 140 Z" fill="#6b4a2f" />,
  // roofs
  <g key="6" fill="#8e4fd6">
    <path d="M36 66 L53 38 L70 66 Z" />
    <path d="M130 66 L147 38 L164 66 Z" />
  </g>,
  // windows
  <g key="7" fill="#ffe07a">
    <rect x="48" y="80" width="10" height="14" rx="5" />
    <rect x="142" y="80" width="10" height="14" rx="5" />
    <rect x="70" y="100" width="10" height="12" rx="5" />
    <rect x="120" y="100" width="10" height="12" rx="5" />
  </g>,
  // flags
  <g key="8">
    <line x1="53" y1="38" x2="53" y2="22" stroke="#555" strokeWidth="2" />
    <path d="M53 22 L67 26 L53 30 Z" fill="#e5484d" />
    <line x1="147" y1="38" x2="147" y2="22" stroke="#555" strokeWidth="2" />
    <path d="M147 22 L161 26 L147 30 Z" fill="#e5484d" />
  </g>,
  // moat
  <path key="9" d="M30 150 Q100 136 170 150 L170 156 Q100 144 30 156 Z" fill="#5ab8f5" />,
  // rainbow
  <g key="10" fill="none" strokeWidth="4">
    <path d="M14 70 Q100 -20 186 70" stroke="#ff6b6b" />
    <path d="M20 72 Q100 -10 180 72" stroke="#ffd34d" />
    <path d="M26 74 Q100 0 174 74" stroke="#5fd38d" />
  </g>,
];

export const PROJECTS = [
  { id: 'treehouse', name: "Pip's Treehouse", sky: '#dff3ff', parts: TREEHOUSE },
  { id: 'rocket', name: "Pip's Rocket", sky: '#1d2450', parts: ROCKET },
  { id: 'castle', name: "Pip's Castle", sky: '#fde9f5', parts: CASTLE },
];

// Where a player is: the project being built, pieces built, stars to the next.
export function projectState(stars) {
  const piecesAll = Math.floor(stars / STARS_PER_PIECE);
  const done = piecesAll >= PROJECTS.length * PIECES;
  const index = Math.min(PROJECTS.length - 1, Math.floor(piecesAll / PIECES));
  const built = done ? PIECES : piecesAll - index * PIECES;
  return { project: PROJECTS[index], index, built, done, toNext: done ? 0 : STARS_PER_PIECE - (stars % STARS_PER_PIECE), stars };
}

export function ProjectDrawing({ project, built, size = 120 }) {
  return (
    <svg className="proj-svg" viewBox="0 0 200 160" width={size} height={(size * 160) / 200} role="img" aria-label={`${project.name}: ${built} of ${PIECES} pieces`}>
      <rect width="200" height="160" rx="14" fill={project.sky} />
      {project.parts.map((part, i) => (
        <g key={i} className={i < built ? 'proj-on' : 'proj-off'}>
          {part}
        </g>
      ))}
    </svg>
  );
}

function nextText(s) {
  if (s.done) return 'Everything built! You are a Math Legend.';
  if (s.stars === 0) return 'Win stars in the game levels to build it!';
  return `${s.toNext} more ★ for the next piece`;
}

// The small button on the home page, next to Pip's Closet.
export function ProjectPill({ playerId, onOpen }) {
  useStars();
  const s = projectState(totalStars(playerId));
  return (
    <button type="button" className="home-closet home-closet-sm proj-pill" onClick={onOpen}>
      {s.project.name}{' '}
      <span className="home-closet-stars">
        {s.built}/{PIECES}
      </span>
    </button>
  );
}

// On each game's level map, where the stars are won: what they build.
export function ProjectStrip({ playerId }) {
  useStars();
  const s = projectState(totalStars(playerId));
  return (
    <div className="proj-strip">
      <ProjectDrawing project={s.project} built={s.built} size={64} />
      <div className="proj-text">
        <b>Win stars here to build {s.project.name}</b>
        <small>
          {s.built} of {PIECES} pieces · {nextText(s)}
        </small>
      </div>
    </div>
  );
}

// The project's own page (from the home button): the big drawing, how far
// along, how to earn stars, and the projects still to come.
export function ProjectPage({ playerId }) {
  useStars();
  const s = projectState(totalStars(playerId));
  return (
    <div className="proj-page">
      <div className="proj-big">
        <ProjectDrawing project={s.project} built={s.built} size={300} />
      </div>
      <p className="proj-page-count">
        <b>
          {s.built} of {PIECES} pieces built
        </b>
        <span>{nextText(s)}</span>
        <span className="proj-total">★ {s.stars} stars so far</span>
      </p>
      <div className="proj-how">
        <b>How to build it</b>
        <span>Play the levels in Pop the Bubbles, Number Snake, Fruit Slice, Number Run, Garden Guard and Dig Down. Every {STARS_PER_PIECE} stars you win add a new piece.</span>
      </div>
      <div className="proj-all">
        {PROJECTS.map((p, i) => {
          const built = i < s.index || s.done ? PIECES : i === s.index ? s.built : 0;
          return (
            <div key={p.id} className={`proj-all-one${i > s.index ? ' proj-all-later' : ''}`}>
              <ProjectDrawing project={p} built={built} size={90} />
              <small>{i < s.index || (s.done && i === s.index) ? `${p.name} ✓` : i === s.index ? `${p.name} (now)` : `${p.name} (next)`}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// The home page card: the project, how far along, stars to the next piece.
export default function ProjectCard({ playerId }) {
  useStars();
  const s = projectState(totalStars(playerId));
  return (
    <div className="proj-card">
      <ProjectDrawing project={s.project} built={s.built} size={110} />
      <div className="proj-text">
        <b>{s.project.name}</b>
        <span>
          {s.built} of {PIECES} pieces built
        </span>
        <small>
          {s.done
            ? 'Everything built! You are a Math Legend.'
            : s.stars === 0
              ? 'Win stars in the game levels to build it!'
              : `${s.toNext} more ★ for the next piece`}
        </small>
        <small className="proj-total">★ {s.stars} stars</small>
      </div>
    </div>
  );
}
