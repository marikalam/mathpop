import { useEffect, useState } from 'react';
import Pip from './Pip.jsx';
import { playStickerPick, speak, stopSpeaking } from './sound.js';
import { ChessPiece, NAMES, chessPlay, inCheck, pseudo } from './BoardGames.jsx';

// Help for the board games (Chess, Checkers, Reversi): a How to play
// lesson (said out loud, with pictures; Chess has "Meet the pieces", where
// tapping a piece shows how it moves), and the words for Help me: why a
// move is good.

const SEEN_KEY = 'mathpop-howto-seen-v1';
export function howtoSeen(game) {
  try {
    return Boolean((JSON.parse(localStorage.getItem(SEEN_KEY)) || {})[game]);
  } catch {
    return false;
  }
}
function markSeen(game) {
  try {
    const all = JSON.parse(localStorage.getItem(SEEN_KEY)) || {};
    all[game] = true;
    localStorage.setItem(SEEN_KEY, JSON.stringify(all));
  } catch {
    /* private mode */
  }
}

// A small board picture: n×n cells; `cells` maps index → 'wp' (white
// chess piece p), 'bn' (black knight), 'R'/'B' (red/black checker), 'D'/'L'
// (dark/light disc), '.' (a dot: you can go here), 'x' (a ring: take).
function Mini({ n = 4, cells, checkers, reversi }) {
  return (
    <div className={`hm-board${reversi ? ' hm-rv' : ''}`} style={{ '--n': n }}>
      {Array.from({ length: n * n }, (_, i) => {
        const r = Math.floor(i / n);
        const c = i % n;
        const v = cells[i];
        const dark = (r + c) % 2 === 1;
        return (
          <span key={i} className={`hm-sq${dark ? (checkers ? ' hm-cdark' : ' hm-dark') : ''}`}>
            {v && /^[wb][prnbqk]$/.test(v) && <ChessPiece p={{ c: v[0], t: v[1] }} />}
            {(v === 'R' || v === 'B' || v === 'RK') && <i className={`hm-ck${v === 'B' ? ' hm-ck-b' : ''}`}>
                {v === 'RK' && (
                  <svg viewBox="0 0 20 14" width="60%" aria-hidden="true">
                    <path d="M2 13l1.5-9 4.5 4.5 2-7 2 7 4.5-4.5 1.5 9z" fill="#ffd23f" stroke="#b45309" strokeWidth="1" />
                  </svg>
                )}
              </i>}
            {(v === 'D' || v === 'L') && <i className={`hm-rd${v === 'L' ? ' hm-rd-l' : ''}`} />}
            {v === '.' && <i className="bg-dot" />}
            {v === 'x' && <i className="bg-take" />}
          </span>
        );
      })}
    </div>
  );
}

const PIECE_SAYS = {
  p: 'The pawn steps forward one square, or two on its first move. It takes slanting, one square forward.',
  r: 'The rook goes straight: up, down, left and right, as far as it wants.',
  n: 'The knight jumps in an L: two squares one way, then one to the side. It can jump over pieces!',
  b: 'The bishop goes slanting, as far as it wants. It always stays on its own color.',
  q: 'The queen goes straight or slanting, as far as she wants. She is the strongest piece!',
  k: 'The king steps one square any way. Keep him safe: if he can’t get away, the game is over.',
};
function PieceMoves() {
  const [t, setT] = useState('r');
  const at = t === 'p' ? 52 : 35;
  const b = Array(64).fill(null);
  b[at] = { c: 'w', t };
  const dots = pseudo(b, 'w').map((m) => m.to);
  useEffect(() => {
    speak(PIECE_SAYS[t]);
  }, [t]);
  return (
    <div className="hm-pieces">
      <div className="hm-pick">
        {['p', 'r', 'n', 'b', 'q', 'k'].map((x) => (
          <button key={x} type="button" className={`hm-pbtn${x === t ? ' hm-pon' : ''}`} onClick={() => setT(x)} aria-label={NAMES[x]}>
            <ChessPiece p={{ c: 'w', t: x }} size="34px" />
            <small>{NAMES[x]}</small>
          </button>
        ))}
      </div>
      <div className="hm-board" style={{ '--n': 8 }}>
        {b.map((p, i) => (
          <span key={i} className={`hm-sq${(Math.floor(i / 8) + (i % 8)) % 2 ? ' hm-dark' : ''}`}>
            {p && <ChessPiece p={p} />}
            {dots.includes(i) && <i className="bg-dot" />}
          </span>
        ))}
      </div>
      <p className="hm-line">{PIECE_SAYS[t]}</p>
    </div>
  );
}

const GOALS = {
  pawns: 'Pawn Wars: win by getting a pawn to the other side first, by taking all of Pip’s pawns, or when Pip has no moves.',
  rooks: 'Get a pawn to the other side first, or take all of Pip’s pieces!',
  minor: 'Get a pawn to the other side first, or take all of Pip’s pieces!',
  full: 'Checkmate! Attack Pip’s king so it can’t get away. When your king is attacked, that’s “check”: keep him safe.',
};
function steps(game, variant) {
  if (game === 'chess') {
    return [
      { say: 'You are white and Pip is black. You take turns: one move each.', pic: <Mini cells={{ 1: 'bp', 2: 'bp', 13: 'wp', 14: 'wp' }} /> },
      { say: 'Tap one of your pieces. Green dots show where it can go. A red ring means you can take Pip’s piece there.', pic: <Mini cells={{ 13: 'wr', 9: '.', 5: '.', 1: 'x', 12: '.', 14: '.', 15: '.', 0: 'bp' }} /> },
      { say: 'Meet the pieces! Tap each one to see how it moves.', pieces: true },
      { say: GOALS[variant] || GOALS.full, pic: variant === 'full' ? <Mini cells={{ 1: 'bk', 13: 'wq', 9: '.', 5: '.' }} /> : <Mini cells={{ 1: 'wp', 5: 'bp', 13: 'wp' }} /> },
      { say: 'Stuck? Tap Help me, and Pip shows you a good move and why. Oops? Tap Take back to try again.', help: true },
    ];
  }
  if (game === 'checkers') {
    return [
      { say: 'You are red. Move one step forward, slanting, on the dark squares.', pic: <Mini checkers cells={{ 13: 'R', 8: '.', 10: '.' }} /> },
      { say: 'Jump over Pip’s piece into the empty square behind it to take it. If you can jump, you must jump! Those pieces glow.', pic: <Mini checkers cells={{ 13: 'R', 10: 'B', 7: '.' }} /> },
      { say: 'Get a piece all the way to the other side and it becomes a king with a crown. Kings can go backward too!', pic: <Mini checkers cells={{ 1: 'RK', 4: '.', 6: '.' }} /> },
      { say: 'You win when Pip can’t move: no pieces left, or every piece is stuck.' },
      { say: 'Stuck? Tap Help me, and Pip shows you a good move and why. Oops? Tap Take back.', help: true },
    ];
  }
  if (game === 'chineseCheckers') {
    return [
      { say: 'You are blue, at the bottom point of the star. Get all your marbles into the top point, where Pip starts. Pip races the other way!', pic: <CCPic star /> },
      { say: 'Tap one of your marbles, then a hole with a dot. You can step into an empty hole right next to it.', pic: <CCPic row="y.p.." from={0} to={1} /> },
      { say: 'Or jump over one marble, yours or Pip’s, into the empty hole just behind it.', pic: <CCPic row="yp..." from={0} to={2} hop={1} /> },
      { say: 'After a jump you can keep jumping, as many times as you like in one turn. Big jumps go far!', pic: <CCPic row="yp.p." from={0} to={4} hop={2} /> },
      { say: 'Stuck? Tap Help me, and Pip shows you a good move. Oops? Tap Take back.', help: true },
    ];
  }
  if (game === 'go') {
    return [
      { say: 'You are black and go first. Put a stone where the lines cross. Then Pip puts a white stone.', pic: <GoPic stones={{ 12: 'b', 13: 'w' }} ring={12} /> },
      { say: 'Stones next to each other on a line are a team. The empty spots touching a team are its breathing spaces (the green dots).', pic: <GoPic stones={{ 11: 'b', 12: 'b' }} dots={[6, 7, 10, 13, 16, 17]} /> },
      { say: 'Fill every breathing space around Pip’s stones and you capture them: they come off the board!', pic: <GoPic stones={{ 7: 'b', 11: 'b', 13: 'b', 17: 'b', 12: 'w' }} ring={17} x={[12]} /> },
      { say: 'You can’t put a stone where it would have no space at all, unless it captures.', pic: <GoPic stones={{ 7: 'w', 11: 'w', 13: 'w', 17: 'w' }} x={[12]} /> },
      { say: 'When you have nothing good left, tap Pass. If Pip passes too, count: your stones plus the empty space only you surround. The most points wins!', pic: <GoPic stones={{ 2: 'b', 7: 'b', 12: 'b', 17: 'b', 22: 'b', 3: 'w', 8: 'w', 13: 'w', 18: 'w', 23: 'w' }} area={[0, 1, 5, 6, 10, 11, 15, 16, 20, 21]} /> },
      { say: 'Stuck? Tap Help me, and Pip shows you a good move and why. Oops? Tap Take back.', help: true },
    ];
  }
  return [
    { say: 'You are dark. Put a disc where it traps Pip’s light discs in a line between your discs.', pic: <Mini reversi cells={{ 4: 'D', 5: 'L', 6: 'L', 7: '.' }} /> },
    { say: 'All the trapped discs flip to your color!', pic: <Mini reversi cells={{ 4: 'D', 5: 'D', 6: 'D', 7: 'D' }} /> },
    { say: 'The dots show where you can play. Corners are the best spots: they can never be flipped back.', pic: <Mini reversi cells={{ 0: '.', 5: 'L', 10: 'D' }} /> },
    { say: 'When nobody can play, count the discs. The most discs wins!' },
    { say: 'Stuck? Tap Help me, and Pip shows you a good move and why. Oops? Tap Take back.', help: true },
  ];
}

// A small Go board for the how-to pictures: stones { i: 'b' | 'w' },
// dots (breathing spaces), x (can't play / captured), area (counted for black).
function GoPic({ n = 5, stones = {}, dots = [], x = [], area = [], ring = null }) {
  const step = 100 / (n + 1);
  const at = (i) => [step * ((i % n) + 1), step * (Math.floor(i / n) + 1)];
  return (
    <svg className="hm-go" viewBox="0 0 100 100" aria-hidden="true">
      <rect x="0" y="0" width="100" height="100" rx="8" fill="#e3b96b" />
      {area.map((i) => {
        const [cx, cy] = at(i);
        return <rect key={`a${i}`} x={cx - step / 2} y={cy - step / 2} width={step} height={step} fill="rgba(29,42,82,0.22)" />;
      })}
      {Array.from({ length: n }, (_, k) => (
        <g key={k} stroke="#6b4a2b" strokeWidth="0.8">
          <line x1={step} x2={step * n} y1={step * (k + 1)} y2={step * (k + 1)} />
          <line y1={step} y2={step * n} x1={step * (k + 1)} x2={step * (k + 1)} />
        </g>
      ))}
      {dots.map((i) => {
        const [cx, cy] = at(i);
        return <circle key={`d${i}`} cx={cx} cy={cy} r={step * 0.17} fill="#2fae6b" />;
      })}
      {Object.entries(stones).map(([i, c]) => {
        const [cx, cy] = at(Number(i));
        return <circle key={`s${i}`} cx={cx} cy={cy} r={step * 0.42} fill={c === 'b' ? '#1f2433' : '#fff'} stroke={c === 'b' ? '#0b0d14' : '#c9c3b5'} strokeWidth="0.8" />;
      })}
      {ring !== null &&
        (() => {
          const [cx, cy] = at(ring);
          return <circle cx={cx} cy={cy} r={step * 0.5} fill="none" stroke="#ffd23f" strokeWidth="2.2" />;
        })()}
      {x.map((i) => {
        const [cx, cy] = at(i);
        const d = step * 0.22;
        return <path key={`x${i}`} d={`M${cx - d} ${cy - d} L${cx + d} ${cy + d} M${cx + d} ${cy - d} L${cx - d} ${cy + d}`} stroke="#e5484d" strokeWidth="2.4" strokeLinecap="round" />;
      })}
    </svg>
  );
}

// Chinese Checkers how-to pictures: a short line of holes (marbles 'y'
// blue, 'p' red, '.' empty), with an arrow for a step or a jump.
function CCPic({ row, from, to, hop, star }) {
  if (star) {
    return (
      <svg className="hm-go" viewBox="0 0 100 100" aria-hidden="true">
        <rect width="100" height="100" rx="10" fill="#f3e3c3" />
        <polygon points="50,8 88,74 12,74" fill="#e9d2a6" />
        <polygon points="50,92 12,26 88,26" fill="#e9d2a6" />
        <polygon points="50,8 62,29 38,29" fill="#f7b3b3" />
        <polygon points="50,92 38,71 62,71" fill="#a9c8ff" />
        {[[50, 18], [45, 26], [55, 26]].map(([x, y]) => <circle key={`p${x}${y}`} cx={x} cy={y} r="3.6" fill="#e5484d" />)}
        {[[50, 82], [45, 74], [55, 74]].map(([x, y]) => <circle key={`y${x}${y}`} cx={x} cy={y} r="3.6" fill="#3b6fef" />)}
        <path d="M30 70 Q22 50 34 32" stroke="#3b6fef" strokeWidth="3" fill="none" strokeLinecap="round" markerEnd="url(#cc-arr)" />
        <defs>
          <marker id="cc-arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto">
            <path d="M0 0L10 5L0 10z" fill="#3b6fef" />
          </marker>
        </defs>
      </svg>
    );
  }
  const x = (k) => 14 + k * 18;
  return (
    <svg className="hm-go" viewBox="0 0 100 54" aria-hidden="true">
      <rect width="100" height="54" rx="10" fill="#f3e3c3" />
      <defs>
        <marker id="cc-arr2" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto">
          <path d="M0 0L10 5L0 10z" fill="#2fae6b" />
        </marker>
      </defs>
      {row.split('').map((c, k) => (
        <g key={k}>
          <circle cx={x(k)} cy="36" r="6.5" fill="#d8bf8f" />
          {c !== '.' && <circle cx={x(k)} cy="36" r="7" fill={c === 'y' ? '#3b6fef' : '#e5484d'} />}
          {k === to && c === '.' && <circle cx={x(k)} cy="36" r="3" fill="#2fae6b" />}
        </g>
      ))}
      {hop ? (
        <path d={`M${x(from)} 27 Q${(x(from) + x(to)) / 2} ${hop === 2 ? 2 : 8} ${x(to)} 27`} stroke="#2fae6b" strokeWidth="2.6" fill="none" strokeLinecap="round" markerEnd="url(#cc-arr2)" />
      ) : (
        <path d={`M${x(from) + 8} 22 L${x(to) - 4} 22`} stroke="#2fae6b" strokeWidth="2.6" fill="none" strokeLinecap="round" markerEnd="url(#cc-arr2)" />
      )}
    </svg>
  );
}

export function HowTo({ game, variant, onDone }) {
  const list = steps(game, variant);
  const [k, setK] = useState(0);
  const st = list[k];
  useEffect(() => {
    if (!st.pieces) speak(st.say);
    else speak(st.say);
  }, [k]); // eslint-disable-line react-hooks/exhaustive-deps
  function done() {
    stopSpeaking();
    markSeen(game);
    onDone();
  }
  return (
    <div className="hm-wrap" role="dialog" aria-label="How to play">
      <div className="hm-card">
        <div className="hm-head">
          <Pip size={36} />
          <b>How to play</b>
          <span className="hm-count">
            {k + 1} of {list.length}
          </span>
        </div>
        {st.pieces ? <PieceMoves /> : st.pic}
        {!st.pieces && (
          <button type="button" className="hm-say" onClick={() => speak(st.say)}>
            {st.say}
          </button>
        )}
        {st.help && (
          <div className="hm-helpbtns" aria-hidden="true">
            <span className="bakery-btn">Help me</span>
            <span className="bakery-btn">Take back</span>
          </div>
        )}
        <div className="tk-btns">
          {k > 0 && (
            <button type="button" className="tk-next" onClick={() => setK(k - 1)}>
              Back
            </button>
          )}
          {k < list.length - 1 ? (
            <button
              type="button"
              className="tk-ready"
              onClick={() => {
                playStickerPick();
                setK(k + 1);
              }}
            >
              Next
            </button>
          ) : (
            <button type="button" className="tk-ready" onClick={done}>
              Let’s play!
            </button>
          )}
        </div>
        <button type="button" className="hm-skip" onClick={done}>
          Skip
        </button>
      </div>
    </div>
  );
}

// Why a move is good, in words.
export function chessWhy(b, m, variant) {
  const p = b[m.from];
  const tgt = b[m.to];
  const nb = chessPlay(b, m, variant);
  const name = NAMES[p.t];
  if (tgt) return `Take Pip’s ${NAMES[tgt.t]} with your ${name}!`;
  if (variant === 'full' && inCheck(nb, 'b')) return `Check! Your ${name} attacks Pip’s king.`;
  const wasAttacked = pseudo(b, 'b').some((x) => x.to === m.from);
  const safe = !pseudo(nb, 'b').some((x) => x.to === m.to);
  if (wasAttacked && safe) return `Move your ${name} away: Pip could take it where it was!`;
  if (p.t === 'p' && variant !== 'full') return 'Push this pawn closer to the other side!';
  return safe ? `Move your ${name} here. It’s safe from Pip.` : `Try your ${name} here.`;
}
// After your move: is the piece you moved in danger (Pip can take it and
// you can't take back)?
export function chessDanger(nb, to) {
  if (!pseudo(nb, 'b').some((x) => x.to === to)) return null;
  const test = [...nb];
  const mine = test[to];
  test[to] = { c: 'b', t: 'p' };
  const guarded = pseudo(test, 'w').some((x) => x.to === to);
  if (guarded && mine.t === 'p') return null;
  return `Careful! Pip can take your ${NAMES[mine.t]} there. Tap Take back to try another move.`;
}
export function checkersWhy(m, crowned) {
  if (m.caps.length > 1) return `Double jump! You take ${m.caps.length} of Pip’s pieces!`;
  if (m.caps.length) return 'Jump over Pip’s piece to take it!';
  if (crowned) return 'Get to the end and make a king!';
  return 'Step here: Pip can’t jump this piece.';
}
export function reversiWhy(m) {
  const corner = [0, 7, 56, 63].includes(m.to);
  if (corner) return `Take the corner! Corners never flip back, and you flip ${m.flips.length}.`;
  return `Put it here: you flip ${m.flips.length} of Pip’s ${m.flips.length === 1 ? 'disc' : 'discs'}!`;
}

// The top of every board game screen: what kind of game or lesson it is
// (a real chess rule, a tactic, how a piece moves...) and which side the
// player is (tap it to hear both).
export const modeKind = (mode) => (MODE_INFO[mode] || [])[1] || '';
const MODE_INFO = {
  pawns: ['Pawn Wars', 'Mini chess game', 'Only pawns. Get a pawn to the other side first!'],
  rooks: ['Rooks & pawns', 'Mini chess game', 'Rooks and pawns only. Get a pawn across, or take all of Pip’s pieces.'],
  minor: ['Knights & bishops', 'Mini chess game', 'Knights, bishops and pawns. Get a pawn across, or take all of Pip’s pieces.'],
  full: ['Full chess', 'Real chess game', 'All the pieces. Checkmate Pip’s king to win.'],
  check: ['Check!', 'Chess rule', 'Check means the king is being attacked. The king must get safe right away.'],
  tactics: ['Puzzles', 'Real puzzles', 'These puzzles come from real games. Pip makes a move, then you find the best answer: a checkmate, a fork that attacks two pieces, or a piece you can win. Solve them on the first try and your puzzle rating goes up!'],
  mate: ['Checkmate!', 'Checkmate puzzle', 'Checkmate means the king is in check and can’t get away: no safe square to run to, and nothing can block or take your piece. That wins the game!'],
  walk: ['Safe King Walk', 'Chess rule', 'A king may never step onto a square where it could be taken.'],
  rookHunt: ['Rook Hunt', 'How pieces move', 'Rooks go straight, up, down, left and right.'],
  bishopHunt: ['Bishop Hunt', 'How pieces move', 'Bishops go slanting and stay on their own color.'],
  knights: ['Knight Feast', 'How pieces move', 'Knights jump in an L, and can jump over pieces.'],
  queenPawns: ['Queen vs Pawns', 'Practice game', 'A pawn that reaches the other side becomes a queen, so catch them first!'],
  magic: ['Pawn Magic', 'Chess rule: en passant', 'En passant means in passing: a pawn can take a pawn that just jumped two squares past it.'],
  skewer: ['Skewer', 'Chess tactic', 'A tactic is a trick. Attack a piece so it has to move, and take the piece behind it.'],
  ladder: ['Two-Rook Checkmate', 'Checkmate pattern', 'A pattern to win: the two rooks take turns pushing the king to the edge.'],
  checkers: ['Checkers', 'Real checkers game', 'Jump Pip’s pieces. Reach the end to make a king.'],
  reversi: ['Reversi', 'Real Reversi game', 'Trap Pip’s discs in a line to flip them. Most discs wins.'],
  chineseCheckers: ['Chinese Checkers', 'Real Chinese Checkers game', 'Hop and jump all your marbles across the star before Pip does.'],
  go: ['Go', 'Real Go game', 'Surround Pip’s stones to capture them, and surround empty space. Most points wins.'],
};
const SIDES = {
  chess: ['White', 'You play White. You move first.'],
  checkers: ['Red', 'You play Red. You move first.'],
  reversi: ['Dark', 'You play the dark discs. You go first.'],
  go: ['Black', 'You play the black stones. You go first.'],
  chineseCheckers: ['Blue', 'You play the blue marbles. You go first.'],
};
export function ModeHeader({ mode, game = 'chess' }) {
  const [name, kind, about] = MODE_INFO[mode] || [mode, '', ''];
  const [side, sayside] = SIDES[game];
  return (
    <button type="button" className="bg-mode" onClick={() => speak(`${name}. ${kind}. ${about} ${sayside}`)}>
      <span className="bg-mode-what">
        <b>{name}</b>
        <small>{kind}</small>
      </span>
      <span className={`bg-side bg-side-${game}`}>
        <span className="bg-side-icon" aria-hidden="true">
          {game === 'chess' ? <ChessPiece p={{ c: 'w', t: 'k' }} size="26px" /> : <i />}
        </span>
        You play {side}
      </span>
    </button>
  );
}
