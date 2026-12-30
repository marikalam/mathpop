// Pip the bubble, MathPop's mascot: a flat blue bubble with a white shine
// and a friendly face. `mood` is 'wave' (one arm up) or 'cheer' (both
// arms up, mouth open, confetti). `wear` dresses Pip from Pip's Closet
// (pipCloset.js): { hat, glasses, cape, place, friend, magic }, each an
// item id or empty. The newer prizes are the same as Melo's in PitchPop
// (Melo.jsx), drawn for Melo and moved onto Pip.
const B = '#5aa9ff';
const D = '#2f7fe0';
const INK = '#173a66';

// Capes go behind Pip, from the shoulders.
const CAPES = {
  red: '#e5484d',
  purple: '#8e4fd6',
  gold: '#ffc83d',
};
const GALAXY = (
  <linearGradient id="pip-galaxy" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stopColor="#2B1E6B" />
    <stop offset="55%" stopColor="#6A3FD1" />
    <stop offset="100%" stopColor="#E35BC9" />
  </linearGradient>
);
function Cape({ id }) {
  const shape = 'M24 78 0 136h120L96 78z';
  if (id === 'rainbow') {
    const colors = ['#e5484d', '#ff9f43', '#ffd23f', '#2fae6b', '#3b8cf0', '#8e4fd6'];
    return (
      <g>
        <clipPath id="pip-cape-clip">
          <path d={shape} />
        </clipPath>
        <g clipPath="url(#pip-cape-clip)">
          {colors.map((c, i) => (
            <rect key={c} x={i * 20} y="76" width="20" height="62" fill={c} />
          ))}
        </g>
      </g>
    );
  }
  if (id === 'galaxy') {
    return (
      <g>
        <defs>{GALAXY}</defs>
        <path d={shape} fill="url(#pip-galaxy)" />
        {[[14, 120], [40, 100], [80, 112], [104, 126], [60, 128]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 2 ? 1.2 : 1.8} fill="#fff" />
        ))}
      </g>
    );
  }
  return <path d={shape} fill={CAPES[id] || CAPES.red} />;
}

// Melo's newer glasses, moved from Melo's eyes onto Pip's.
function MeloGlasses({ id }) {
  if (id === 'goggles') {
    return (
      <g>
        <path d="M2 98h100" stroke="#2E7DD6" strokeWidth="5" />
        <rect x="24" y="86" width="28" height="22" rx="11" fill="#7FD6FF" fillOpacity=".55" stroke="#2E7DD6" strokeWidth="4" />
        <rect x="54" y="86" width="28" height="22" rx="11" fill="#7FD6FF" fillOpacity=".55" stroke="#2E7DD6" strokeWidth="4" />
        <path d="M31 92h7M61 92h7" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    );
  }
  if (id === 'monocle') {
    return (
      <g>
        <circle cx="66" cy="98" r="12" fill="#fff" fillOpacity=".2" stroke="#E0A100" strokeWidth="3.5" />
        <path d="M76 106q8 14 2 26" stroke="#E0A100" strokeWidth="2" fill="none" />
        <path d="M30 90q8-5 16 0" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" />
      </g>
    );
  }
  return null;
}

function Glasses({ id }) {
  if (id === 'goggles' || id === 'monocle') {
    return (
      <g transform="translate(8 -34)">
        <MeloGlasses id={id} />
      </g>
    );
  }
  if (id === 'sun') {
    return (
      <g>
        <rect x="33" y="56" width="26" height="18" rx="7" fill={INK} />
        <rect x="61" y="56" width="26" height="18" rx="7" fill={INK} />
        <path d="M57 62h6" stroke={INK} strokeWidth="3" />
        <path d="M38 60l6 0" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity=".6" />
      </g>
    );
  }
  if (id === 'stars' || id === 'hearts') {
    const star = (cx) =>
      `M${cx} 49l4 9 10 1-7.5 7 2 10-8.5-5-8.5 5 2-10-7.5-7 10-1z`;
    const heart = (cx) => `M${cx} 78c-12-7-17-13-15-19 2-5 9-6 15 0 6-6 13-5 15 0 2 6-3 12-15 19z`;
    const d = id === 'stars' ? star : heart;
    const color = id === 'stars' ? '#ffd23f' : '#ff6b9a';
    return (
      <g fill={color} fillOpacity=".35" stroke={id === 'stars' ? '#e0a100' : '#e0457a'} strokeWidth="3.5" strokeLinejoin="round">
        <path d={d(46)} />
        <path d={d(74)} />
        <path d="M58 64h4" />
      </g>
    );
  }
  return (
    <g fill="none" stroke={INK} strokeWidth="3.5">
      <circle cx="46" cy="64" r="11" />
      <circle cx="74" cy="64" r="11" />
      <path d="M57 64h6" />
    </g>
  );
}

// Melo's newer hats, moved from Melo's head onto Pip's.
function MeloHat({ id }) {
  switch (id) {
    case 'lei':
      return (
        <g>
          {[30, 41, 52, 63, 74].map((x, i) => (
            <g key={x} transform={`translate(${x} ${66 - Math.abs(i - 2) * -2})`}>
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse key={a} cx="0" cy="-5" rx="3.6" ry="5.5" fill={['#FF6B9A', '#FFD23F', '#FF9F43', '#B388FF', '#FF6B9A'][i]} transform={`rotate(${a})`} />
              ))}
              <circle r="2.6" fill="#FFF3B0" />
            </g>
          ))}
          <path d="M36 62q-5-6 2-9M68 62q5-6-2-9" stroke="#4C8858" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'pirate':
      return (
        <g>
          <path d="M14 66q38-14 76 0q-6-30-38-30t-38 30z" fill="#2A2238" />
          <path d="M14 66q38-14 76 0" stroke="#FFD23F" strokeWidth="3" fill="none" />
          <circle cx="52" cy="48" r="6" fill="#fff" />
          <path d="M48 56l8 4M56 56l-8 4" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="50" cy="47" r="1.4" fill="#2A2238" />
          <circle cx="54" cy="47" r="1.4" fill="#2A2238" />
        </g>
      );
    case 'chef':
      return (
        <g>
          <path d="M32 66V52c-12-2-12-20 2-20 2-12 22-14 26-2 10-8 26 2 18 16-2 2-4 4-6 4v16z" fill="#fff" stroke="#E4E0F5" strokeWidth="3" strokeLinejoin="round" />
          <path d="M32 60h40" stroke="#E4E0F5" strokeWidth="3" />
        </g>
      );
    case 'tophat':
      return (
        <g>
          <rect x="34" y="20" width="36" height="42" rx="3" fill="#1d1830" />
          <rect x="34" y="48" width="36" height="7" fill="#D6473C" />
          <path d="M20 64h64" stroke="#1d1830" strokeWidth="8" strokeLinecap="round" />
          <path d="M60 28v14" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".3" />
        </g>
      );
    case 'unicorn':
      return (
        <g>
          <path d="M44 66 52 14 60 66z" fill="#FFF3B0" stroke="#F2C94C" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M47 54l10-5M48 42l8-4M50 30l5-3" stroke="#F2C94C" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="36" cy="64" r="5" fill="#FF8FB1" />
          <circle cx="68" cy="64" r="5" fill="#B388FF" />
          <circle cx="28" cy="68" r="4" fill="#7FD6FF" />
          <circle cx="76" cy="68" r="4" fill="#FFD23F" />
        </g>
      );
    default:
      return null;
  }
}
const MELO_HATS = ['lei', 'pirate', 'chef', 'tophat', 'unicorn'];

function Hat({ id }) {
  if (MELO_HATS.includes(id)) {
    return (
      <g transform="translate(8 -38)">
        <MeloHat id={id} />
      </g>
    );
  }
  switch (id) {
    case 'party':
      return (
        <g>
          <path d="M44 26 62 -16 78 26z" fill="#ff8fb1" />
          <path d="M50 14h22M55 2h13" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="62" cy="-17" r="6" fill="#ffd23f" />
        </g>
      );
    case 'bow':
      return (
        <g>
          <path d="M80 22 62 10v24z" fill="#ff6b9a" />
          <path d="M80 22 98 10v24z" fill="#ff6b9a" />
          <circle cx="80" cy="22" r="6" fill="#e0457a" />
        </g>
      );
    case 'cap':
      return (
        <g>
          <path d="M18 40c3-22 20-34 42-34s39 12 42 34z" fill="#2fae6b" />
          <path d="M92 38h24c5 0 5 8 0 8H92z" fill="#238a54" />
          <circle cx="60" cy="6" r="4" fill="#238a54" />
        </g>
      );
    case 'crown':
      return (
        <path
          d="M36 28 40 -2l11 14 9-20 9 20 11-14 4 30z"
          fill="#ffd23f"
          stroke="#e0a100"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      );
    case 'bunny':
      return (
        <g>
          <ellipse cx="42" cy="0" rx="10" ry="26" fill="#fff" stroke="#dfe3ee" strokeWidth="2.5" transform="rotate(-12 42 0)" />
          <ellipse cx="78" cy="0" rx="10" ry="26" fill="#fff" stroke="#dfe3ee" strokeWidth="2.5" transform="rotate(12 78 0)" />
          <ellipse cx="42" cy="2" rx="4.5" ry="17" fill="#ffb3c6" transform="rotate(-12 42 2)" />
          <ellipse cx="78" cy="2" rx="4.5" ry="17" fill="#ffb3c6" transform="rotate(12 78 2)" />
        </g>
      );
    case 'wizard':
      return (
        <g>
          <path d="M34 28 64 -28 88 28z" fill="#8e4fd6" />
          <path d="M26 28h70" stroke="#6f35b8" strokeWidth="7" strokeLinecap="round" />
          <circle cx="62" cy="0" r="4" fill="#ffd23f" />
          <circle cx="72" cy="14" r="3" fill="#ffd23f" />
          <circle cx="54" cy="18" r="2.5" fill="#ffd23f" />
        </g>
      );
    default:
      return null;
  }
}

// Places: a scene behind Pip (drawn for Melo's frame, fitted to Pip's).
function MeloPlace({ id, square = false }) {
  const frame = { x: -18, y: -43, width: 146, height: 191, rx: square ? 0 : 22 };
  switch (id) {
    case 'stage':
      return (
        <g>
          <rect {...frame} fill="#2A1F4D" />
          <path d="M30 -43h44l34 191H-4z" fill="#FFF3B0" opacity=".28" />
          <rect x="-18" y="132" width="146" height="16" fill="#7A4A2A" />
          <path d="M-18 -43h30v120q-14-30-30-30zM128 -43H98v120q14-30 30-30z" fill="#C2185B" />
        </g>
      );
    case 'beach':
      return (
        <g>
          <rect {...frame} fill="#8FD3FF" />
          <circle cx="104" cy="-14" r="16" fill="#FFD23F" />
          <path d="M-18 88q40-10 146 0v60H-18z" fill="#2E9BD6" />
          <path d="M-18 120q60-14 146 4v24H-18z" fill="#F7DFA5" />
          <path d="M-6 120q2-46 10-62" stroke="#7A5238" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M4 58q-16-6-24 6M4 58q-2-14-16-16M4 58q12-10 24-4M4 58q14 0 18 12" stroke="#4C8858" strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'space':
      return (
        <g>
          <rect {...frame} fill="#1B1440" />
          {[[-4, -30], [20, 4], [112, 20], [100, -36], [8, 60], [118, 96], [-8, 128], [60, -38], [86, 132]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i % 3 ? 1.6 : 2.4} fill="#fff" />
          ))}
          <circle cx="108" cy="-10" r="14" fill="#FF9F43" />
          <path d="M90 -6q18-10 38 6" stroke="#FFD23F" strokeWidth="3" fill="none" />
          <circle cx="-2" cy="36" r="8" fill="#7FD6FF" opacity=".9" />
        </g>
      );
    case 'concert':
      return (
        <g>
          <rect {...frame} fill="#5B2333" />
          {[-10, 14, 38, 62, 86, 110].map((x) => (
            <rect key={x} x={x} y="-43" width="6" height="150" fill="#7A2E44" />
          ))}
          <rect x="-18" y="120" width="146" height="28" fill="#3B1520" />
          <path d="M-18 -43h146v14q-73 18-146 0z" fill="#C9302C" />
          {[-6, 18, 42, 66, 90, 114].map((x) => (
            <circle key={x} cx={x} cy="134" r="7" fill="#1d1830" />
          ))}
        </g>
      );
    case 'sea':
      return (
        <g>
          <rect {...frame} fill="#1F7FB8" />
          <path d="M-18 128q30-8 60 0t86 0v20H-18z" fill="#F2D49B" />
          {/* Coral (pink, so the green little dragon friend stands out). */}
          <path d="M-6 128q-8-20 2-38t-2-30M118 128q8-24-2-40t4-24" stroke="#FF7FA8" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M-2 104q8-6 10-14M116 96q-8-6-8-14" stroke="#FF7FA8" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          {[[10, 20, 4], [118, 40, 3], [4, -20, 3], [110, -26, 5]].map(([x, y, rr], i) => (
            <circle key={i} cx={x} cy={y} r={rr} fill="none" stroke="#CDEFFF" strokeWidth="1.6" />
          ))}
          <path d="M100 74q10-8 20 0q-10 8-20 0zM120 74l6-5v10z" fill="#FF9F43" />
        </g>
      );
    case 'clouds':
      return (
        <g>
          <rect {...frame} fill="#BFE6FF" />
          {['#FF6B6B', '#FFA94D', '#FFD23F', '#69DB7C', '#4DABF7', '#9775FA'].map((c, i) => (
            <path key={c} d={`M-18 ${70 + i * 7}Q55 ${-60 + i * 7} 128 ${70 + i * 7}`} stroke={c} strokeWidth="7" fill="none" opacity=".75" />
          ))}
          {[[-6, 72, 16], [112, 76, 18], [20, 134, 22], [96, 136, 22], [58, 142, 20]].map(([x, y, r], i) => (
            <g key={i} fill="#fff">
              <circle cx={x} cy={y} r={r} />
              <circle cx={x + r * 0.9} cy={y + 4} r={r * 0.75} />
              <circle cx={x - r * 0.9} cy={y + 4} r={r * 0.7} />
            </g>
          ))}
        </g>
      );
    case 'forest':
      return (
        <g>
          <rect {...frame} fill="#CFEFD8" />
          <circle cx="98" cy="-18" r="12" fill="#FFE08A" />
          {[[-12, 40], [8, 22], [104, 28], [124, 46]].map(([x, y]) => (
            <g key={x}>
              <rect x={x - 3} y={y + 44} width="6" height="40" fill="#7A5238" />
              <path d={`M${x} ${y}l20 34h-10l14 24h-48l14-24h-10z`} fill="#2F8A4C" />
            </g>
          ))}
          <rect x="-18" y="122" width="146" height="26" fill="#6CBF5A" />
          <path d="M84 124l14-26 14 26z" fill="#FF9F43" />
          <path d="M98 98v26" stroke="#B5651D" strokeWidth="2" />
          <path d="M-2 130l12-4 12 4" stroke="#7A5238" strokeWidth="4" strokeLinecap="round" />
          <path d="M10 126q-6-10 0-16q4 6 0 16zM10 126q6-8 2-14" fill="#FF7A3D" />
        </g>
      );
    case 'farm':
      return (
        <g>
          <rect {...frame} fill="#9ED8FF" />
          <circle cx="-2" cy="-20" r="14" fill="#FFD23F" />
          <path d="M-18 96q73-24 146 0v52H-18z" fill="#7BC657" />
          <path d="M84 96V60l20-16 20 16v36z" fill="#D9473E" />
          <path d="M80 62l24-20 24 20" stroke="#fff" strokeWidth="4" fill="none" />
          <rect x="96" y="74" width="16" height="22" fill="#fff" />
          <path d="M96 74l16 22M112 74l-16 22" stroke="#D9473E" strokeWidth="2" />
          {[-14, -2, 10, 22].map((x) => (
            <rect key={x} x={x} y="104" width="4" height="22" fill="#fff" />
          ))}
          <rect x="-18" y="110" width="44" height="4" fill="#fff" />
          {[[0, 132], [30, 138], [100, 132]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="3" fill="#FFD23F" />
          ))}
        </g>
      );
    case 'snow':
      return (
        <g>
          <rect {...frame} fill="#A9D4F5" />
          <path d="M-18 100L18 30l30 50 26-40 54 70v38H-18z" fill="#E7F0FA" />
          <path d="M18 30l-10 20 10-6 8 8zM74 40l-12 18 12-6 10 8z" fill="#fff" />
          <path d="M-18 120q73-18 146 0v28H-18z" fill="#fff" />
          {[[0, -20], [30, 0], [112, -30], [90, 10], [-8, 60], [120, 70], [50, -36]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.4" fill="#fff" />
          ))}
          <circle cx="110" cy="122" r="9" fill="#fff" stroke="#D6E4F0" />
          <circle cx="110" cy="106" r="7" fill="#fff" stroke="#D6E4F0" />
          <path d="M110 106l6 2-6 1z" fill="#FF9F43" />
        </g>
      );
    case 'candy':
      return (
        <g>
          <rect {...frame} fill="#FFD6EC" />
          {[[-8, 20, '#FF6FB1'], [116, 34, '#8C7BFF']].map(([x, y, c]) => (
            <g key={x}>
              <rect x={x - 2} y={y + 14} width="4" height="80" fill="#fff" />
              <circle cx={x} cy={y} r="16" fill={c} />
              <path d={`M${x} ${y}m-10 0a10 10 0 0 1 20 0a6 6 0 0 1 -12 0a3 3 0 0 1 6 0`} stroke="#fff" strokeWidth="3" fill="none" />
            </g>
          ))}
          <path d="M-18 118q20-12 36 0t36 0t36 0t38 0v30H-18z" fill="#A86B4C" />
          <path d="M-18 118q20-12 36 0t36 0t36 0t38 0v8q-18 10-36 0t-36 0t-36 0t-36 0z" fill="#FFF3F8" />
          {[[4, 136, '#FF4D6D'], [38, 140, '#4DABF7'], [80, 136, '#FFD23F'], [110, 140, '#69DB7C']].map(([x, y, c]) => (
            <rect key={x} x={x} y={y} width="8" height="4" rx="2" fill={c} />
          ))}
          {[[20, -30], [90, -20], [60, -36]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="3" fill="#fff" />
          ))}
        </g>
      );
    case 'city':
      return (
        <g>
          <rect {...frame} fill="#1E2A5A" />
          <circle cx="100" cy="-18" r="12" fill="#FFF3B0" />
          <circle cx="106" cy="-22" r="11" fill="#1E2A5A" />
          {[[-18, 54, 20], [2, 34, 18], [20, 74, 16], [86, 60, 16], [102, 30, 14], [116, 66, 14]].map(([x, y, w], i) => (
            <g key={i}>
              <rect x={x} y={y} width={w} height={148 - y} fill={i % 2 ? '#2D3B78' : '#36458A'} />
              {Array.from({ length: 6 }, (_, k) => (
                <rect key={k} x={x + 3 + (k % 2) * (w / 2 - 1)} y={y + 6 + Math.floor(k / 2) * 14} width="4" height="5" fill={(i + k) % 3 ? '#FFD86B' : '#4A5A9A'} />
              ))}
            </g>
          ))}
          {[[10, -30], [40, -10], [70, -36], [60, 6]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="1.6" fill="#fff" />
          ))}
          <rect x="-18" y="134" width="146" height="14" fill="#24244A" />
        </g>
      );
    case 'jungle':
      return (
        <g>
          <rect {...frame} fill="#6FCF97" />
          <rect x="-18" y="-43" width="146" height="60" fill="#3FA46A" opacity=".5" />
          {[[-18, -43, 1], [128, -43, -1]].map(([x, y, s]) => (
            <g key={x}>
              <path d={`M${x} ${y + 20}q${30 * s} 10 ${44 * s} 40q${-26 * s} -6 ${-44 * s} -10z`} fill="#1F7A45" />
              <path d={`M${x} ${y + 70}q${34 * s} 4 ${40 * s} 36q${-22 * s} -4 ${-40 * s} -14z`} fill="#2E9459" />
              <path d={`M${x + 22 * s} ${y}v110`} stroke="#5A8F3E" strokeWidth="2" fill="none" />
            </g>
          ))}
          <path d="M-18 126q73-10 146 0v22H-18z" fill="#3D7A3A" />
          <circle cx="104" cy="58" r="5" fill="#FF6B6B" />
          <path d="M104 58l-4-6h8z" fill="#FFD23F" />
          <circle cx="2" cy="110" r="5" fill="#FF9F43" />
        </g>
      );
    case 'volcano':
      return (
        <g>
          <rect {...frame} fill="#FFB98A" />
          <path d="M-18 -43h146v50q-73 20-146 0z" fill="#FF9466" opacity=".6" />
          <path d="M8 98l30-60h34l30 60z" fill="#7A4E3A" />
          <path d="M38 38q17-14 34 0q-6 14-17 10q-11 4-17-10z" fill="#FF5A36" />
          <path d="M44 40q4-30 12-40M60 40q6-24 18-30" stroke="#FF7A3D" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M-18 98h146v50H-18z" fill="#8CC152" />
          <path d="M96 126q0-14 12-16q10-2 12 8l6-2-4 10h-26z" fill="#4CAF7A" />
          <circle cx="116" cy="114" r="1.6" fill={INK} />
          <path d="M100 116l-4-4M106 112l-2-5" stroke="#3B8F5F" strokeWidth="3" strokeLinecap="round" />
          <path d="M-6 132q-4-14 4-22M-4 120l-6-4M-2 116l6-6" stroke="#2F7A3A" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    default:
      return null;
  }
}

// Friends: a little buddy beside Pip, bottom left.
function Friend({ id }) {
  const at = 'translate(3 92)';
  switch (id) {
    case 'birdie':
      return (
        <g transform={at}>
          <g className="melo-friend">
          <ellipse cx="14" cy="26" rx="14" ry="12" fill="#54A0FF" />
          <path d="M8 26q6 8 14 0" fill="#9CCBFF" />
          <circle cx="18" cy="20" r="2.4" fill={INK} />
          <path d="M26 22l8 2-8 3z" fill="#FF9F43" />
          <path d="M2 18q-6-6 2-8" stroke="#54A0FF" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
        </g>
      );
    case 'kitty':
      return (
        <g transform={at}>
          <g className="melo-friend">
          <path d="M2 14 4 0l9 8M30 14 28 0l-9 8" fill="#FFB347" />
          <ellipse cx="16" cy="22" rx="15" ry="13" fill="#FFB347" />
          <circle cx="11" cy="20" r="2.2" fill={INK} />
          <circle cx="21" cy="20" r="2.2" fill={INK} />
          <path d="M14 26q2 2 4 0" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M2 24h-6M2 28h-6M30 24h6M30 28h6" stroke={INK} strokeWidth="1.2" />
        </g>
        </g>
      );
    case 'puppy':
      return (
        <g transform={at}>
          <g className="melo-friend">
          <ellipse cx="16" cy="22" rx="15" ry="13" fill="#C8996A" />
          <ellipse cx="3" cy="16" rx="5" ry="10" fill="#7A5238" />
          <ellipse cx="29" cy="16" rx="5" ry="10" fill="#7A5238" />
          <circle cx="11" cy="19" r="2.2" fill={INK} />
          <circle cx="21" cy="19" r="2.2" fill={INK} />
          <ellipse cx="16" cy="25" rx="3" ry="2.2" fill={INK} />
          <path d="M16 28v3" stroke="#FF6B9A" strokeWidth="2.5" strokeLinecap="round" />
        </g>
        </g>
      );
    case 'babypip':
      return (
        <g transform={at}>
          <g className="melo-friend">
            <circle cx="16" cy="24" r="14" fill={B} />
            <path d="M8 18a9 9 0 0 1 6-6" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
            <ellipse cx="12" cy="24" rx="2" ry="2.6" fill={INK} />
            <ellipse cx="21" cy="24" rx="2" ry="2.6" fill={INK} />
            <path d="M13 30q3.5 3 7 0" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>
        </g>
      );
    case 'dragon':
      return (
        <g transform="translate(3 84)">
          <g className="melo-friend">
          {/* A dark outline keeps the dragon clear on green places too. */}
          <path d="M30 30q14 4 10 16" stroke="#1E6B4C" strokeWidth="8" fill="none" strokeLinecap="round" />
          <path d="M6 18 0 4l12 8M18 12l4-12 6 12" fill="#3FBF8A" stroke="#1E6B4C" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M30 30q14 4 10 16" stroke="#3FBF8A" strokeWidth="5" fill="none" strokeLinecap="round" />
          <ellipse cx="18" cy="30" rx="16" ry="14" fill="#3FBF8A" stroke="#1E6B4C" strokeWidth="1.8" />
          <path d="M30 18q12-10 14 4-6-2-10 4" fill="#9CE6C2" />
          <circle cx="12" cy="26" r="2.4" fill={INK} />
          <circle cx="22" cy="26" r="2.4" fill={INK} />
          <path d="M14 34q3 3 6 0" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M8 36q10 6 20 0" stroke="#9CE6C2" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
        </g>
      );
    default:
      return null;
  }
}

// Magic: things floating around Pip (Golden and Rainbow Pip change Pip
// itself, in the main drawing).
function MeloMagic({ id }) {
  if (id === 'notes') {
    return (
      <g className="melo-magic">
        {[[-10, 10, '#8E6CFF'], [118, 40, '#FF6B9A'], [110, -24, '#54A0FF'], [-6, 66, '#1DD1A1']].map(([x, y, c], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g className={`melo-float melo-float-${i}`}>
            <path d="M6 -14v14" stroke={c} strokeWidth="2.6" />
            <ellipse cx="2" cy="0" rx="5" ry="4" fill={c} transform="rotate(-20 2 0)" />
            <path d="M6 -14q6 2 6 8" stroke={c} strokeWidth="2.6" fill="none" />
            </g>
          </g>
        ))}
      </g>
    );
  }
  if (id === 'bubbles') {
    return (
      <g className="melo-magic" fill="#CDEFFF" fillOpacity=".35" stroke="#7FC8F0" strokeWidth="1.8">
        {[[-8, 30, 7], [118, 60, 9], [112, -10, 6], [0, -20, 5], [124, 100, 5]].map(([x, y, rr], i) => (
          <circle key={i} cx={x} cy={y} r={rr} className={`melo-float melo-float-${i % 4}`} />
        ))}
      </g>
    );
  }
  if (id === 'sparkles' || id === 'golden' || id === 'rainbowmelo') {
    const star = (x, y, k) => `M${x} ${y - k}l${k * 0.3} ${k * 0.7} ${k * 0.7} ${k * 0.3}-${k * 0.7} ${k * 0.3}-${k * 0.3} ${k * 0.7}-${k * 0.3}-${k * 0.7}-${k * 0.7}-${k * 0.3} ${k * 0.7}-${k * 0.3}z`;
    const colors = id === 'golden' ? ['#FFD23F', '#FFE680', '#FFC107'] : ['#FFD23F', '#FF6B9A', '#54A0FF'];
    return (
      <g className="melo-magic">
        {[[-10, 20, 8], [120, 50, 7], [108, -30, 6], [2, -24, 5], [122, 120, 5], [-14, 96, 6]].map(([x, y, k], i) => (
          <path key={i} d={star(x, y, k)} fill={colors[i % 3]} className={`melo-twinkle melo-twinkle-${i % 3}`} />
        ))}
      </g>
    );
  }
  return null;
}

// A place filling a whole card (the home page's top card), stretched to
// fit it. DARK_PLACES need light text on top.
export const DARK_PLACES = ['stage', 'space', 'concert', 'sea'];
export function PlaceBackdrop({ id }) {
  return (
    <svg className="place-backdrop" viewBox="-18 -43 146 191" preserveAspectRatio="none" aria-hidden="true">
      <MeloPlace id={id} square />
    </svg>
  );
}

// Melo's frame (x -18 to 128, y -43 to 148) fitted into Pip's.
function Place({ id, top }) {
  const h = 132 - top;
  return (
    <g transform={`translate(0 ${top}) scale(${120 / 146} ${h / 191}) translate(18 43)`}>
      <MeloPlace id={id} />
    </g>
  );
}
function Magic({ id, top }) {
  const h = 132 - top;
  return (
    <g transform={`translate(0 ${top}) scale(${120 / 146} ${h / 191}) translate(18 43)`}>
      <MeloMagic id={id} />
    </g>
  );
}

export default function Pip({ size = 110, mood = 'wave', wear = {}, className = '', scene = false }) {
  const cheer = mood === 'cheer';
  // Room above Pip for a hat (and always with a place behind, so every
  // place fills the same frame).
  const place = scene && wear.place;
  const top = place ? -32 : wear.hat ? (wear.hat === 'wizard' || wear.hat === 'unicorn' ? -32 : -24) : 0;
  const golden = wear.magic === 'golden';
  const rainbow = wear.magic === 'rainbowpip';
  const body = golden ? 'url(#pip-gold-body)' : rainbow ? 'url(#pip-rainbow-body)' : B;
  const height = 132 - top;
  return (
    <svg
      className={`pip ${className}`}
      width={size}
      height={(size * height) / 120}
      viewBox={`0 ${top} 120 ${height}`}
      aria-hidden="true"
    >
      <defs>
        {golden && (
          <radialGradient id="pip-gold-body" cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#FFF3B0" />
            <stop offset="55%" stopColor="#FFC83D" />
            <stop offset="100%" stopColor="#D99A00" />
          </radialGradient>
        )}
        {rainbow && (
          <linearGradient id="pip-rainbow-body" x1="0" y1="0" x2="1" y2="1">
            {['#FF5E7E', '#FF9F43', '#FECA57', '#1DD1A1', '#54A0FF', '#8E6CFF'].map((c, i) => (
              <stop key={c} offset={`${(i / 5) * 100}%`} stopColor={c} />
            ))}
          </linearGradient>
        )}
      </defs>
      {place && <Place id={wear.place} top={top} />}
      {wear.magic && <Magic id={wear.magic === 'rainbowpip' ? 'rainbowmelo' : wear.magic} top={top} />}
      {wear.cape && <Cape id={wear.cape} />}
      {cheer && (
        <>
          <circle cx="106" cy="22" r="5" fill="#ffd166" />
          <circle cx="14" cy="30" r="4" fill="#ff7b6b" />
          <circle cx="110" cy="44" r="3" fill="#5cc28b" />
        </>
      )}
      <g className="pip-arm-left">
        <path d={cheer ? 'M24 76 12 52' : 'M24 82 12 66'} stroke={D} strokeWidth="8" strokeLinecap="round" />
      </g>
      <g className={cheer ? 'pip-arm-right' : 'pip-arm-right pip-wave'}>
        <path d={cheer ? 'M96 76l12-24' : 'M96 70l14-16'} stroke={D} strokeWidth="8" strokeLinecap="round" />
      </g>
      <ellipse cx="60" cy="126" rx="28" ry="4" fill={INK} opacity=".1" />
      <circle cx="60" cy="68" r="48" fill={body} />
      <path d="M30 50a32 32 0 0 1 22-22" stroke="#fff" strokeWidth="8" strokeLinecap="round" fill="none" />
      <circle cx="84" cy="36" r="5" fill="#fff" />
      <ellipse cx="46" cy="64" rx="6" ry="8" fill={INK} />
      <ellipse cx="74" cy="64" rx="6" ry="8" fill={INK} />
      <circle cx="48" cy="61" r="2.2" fill="#fff" />
      <circle cx="76" cy="61" r="2.2" fill="#fff" />
      {cheer ? (
        <>
          <path d="M46 76h28q-2 18-14 18t-14-18z" fill={INK} />
          <path d="M52 88q8 5 16 0q-2 6-8 6t-8-6z" fill="#ff8a8a" />
        </>
      ) : (
        <path d="M50 80q10 9 20 0" stroke={INK} strokeWidth="4.5" fill="none" strokeLinecap="round" />
      )}
      <circle cx="33" cy="78" r="6" fill="#ff9ec4" opacity=".8" />
      <circle cx="87" cy="78" r="6" fill="#ff9ec4" opacity=".8" />
      {wear.glasses && <Glasses id={wear.glasses} />}
      {wear.hat && <Hat id={wear.hat} />}
      {wear.friend && <Friend id={wear.friend} />}
    </svg>
  );
}
