import { Thing } from './Drawings.jsx';

// Friend stickers drawn in MathPop's own style, not keyboard emoji. Each is
// saved with the account under a short code (the emoji it used to be, so
// older versions of the app still show something); here every code gets a
// drawing. New codes: 🧁 🎈 🦋 🐱 🐰 👑.
const AS_THING = { '⭐': 'star', '🌸': 'flower', '🐶': 'dog', '🧁': 'cupcake', '🎈': 'balloon', '🦋': 'butterfly', '🐱': 'cat', '🐰': 'bunny',
  // Stickers from before (still in kids' lists): the closest drawing.
  '🎉': 'balloon', '👏': 'star', '😄': 'sun', '🍕': 'cookie', '🦄': 'bunny' };

function Heart() {
  return (
    <g>
      <path d="M50 88C20 66 8 50 8 33 8 20 18 10 31 10c8 0 15 4 19 11 4-7 11-11 19-11 13 0 23 10 23 23 0 17-12 33-42 55Z" fill="#ff5c8a" stroke="#e23d6d" strokeWidth="4" strokeLinejoin="round" />
      <ellipse cx="30" cy="30" rx="8" ry="11" fill="#fff" opacity=".45" transform="rotate(-30 30 30)" />
    </g>
  );
}
function Rainbow() {
  const bands = ['#ff5c5c', '#ffa53d', '#ffd43b', '#4cd37a', '#4ea8ff', '#9b6bff'];
  return (
    <g fill="none" strokeLinecap="round">
      {bands.map((c, i) => (
        <path key={c} d={`M${12 + i * 5} 74a${38 - i * 5} ${38 - i * 5} 0 0 1 ${76 - i * 10} 0`} stroke={c} strokeWidth="6" />
      ))}
      <ellipse cx="18" cy="76" rx="14" ry="9" fill="#fff" stroke="#dfe7f3" strokeWidth="2" />
      <ellipse cx="82" cy="76" rx="14" ry="9" fill="#fff" stroke="#dfe7f3" strokeWidth="2" />
    </g>
  );
}
function Rocket() {
  return (
    <g>
      <path d="M38 70 26 86l4-20Zm24 0 12 16-4-20Z" fill="#4ea8ff" />
      <path d="M50 92c-6-6-8-12-6-20h12c2 8 0 14-6 20Z" fill="#ffa53d" />
      <path d="M50 6c14 12 20 30 16 64H34C30 36 36 18 50 6Z" fill="#f4f7fc" stroke="#c9d3e4" strokeWidth="3" strokeLinejoin="round" />
      <path d="M40 18h20C56 11 53 8 50 6c-3 2-6 5-10 12Z" fill="#ef476f" />
      <circle cx="50" cy="38" r="9" fill="#4ea8ff" stroke="#2f6bff" strokeWidth="3" />
      <circle cx="47" cy="35" r="3" fill="#fff" opacity=".7" />
    </g>
  );
}
function Trophy() {
  return (
    <g>
      <path d="M26 18c-14 0-16 22 4 26M74 18c14 0 16 22-4 26" fill="none" stroke="#f0a500" strokeWidth="6" strokeLinecap="round" />
      <path d="M26 12h48v18c0 16-10 26-24 26S26 46 26 30Z" fill="#ffc83d" stroke="#f0a500" strokeWidth="4" strokeLinejoin="round" />
      <rect x="44" y="55" width="12" height="14" fill="#f0a500" />
      <rect x="30" y="68" width="40" height="10" rx="3" fill="#8a5a2b" />
      <rect x="24" y="78" width="52" height="12" rx="4" fill="#6e4422" />
      <ellipse cx="38" cy="26" rx="4" ry="9" fill="#fff" opacity=".5" />
    </g>
  );
}
function Crown() {
  return (
    <g>
      <path d="M12 70 8 28l22 20 20-32 20 32 22-20-4 42Z" fill="#ffc83d" stroke="#f0a500" strokeWidth="4" strokeLinejoin="round" />
      <rect x="12" y="70" width="76" height="14" rx="4" fill="#f0a500" />
      <circle cx="30" cy="77" r="4" fill="#ef476f" />
      <circle cx="50" cy="77" r="4" fill="#4ea8ff" />
      <circle cx="70" cy="77" r="4" fill="#4cd37a" />
      <circle cx="50" cy="16" r="5" fill="#ff5c8a" />
    </g>
  );
}
// A sticker still wrapped: a soap bubble to pop.
function Bubble() {
  return (
    <g>
      <circle cx="50" cy="50" r="40" fill="rgba(170,220,255,.35)" stroke="#8fd0ff" strokeWidth="4" />
      <path d="M26 40a26 26 0 0 1 18-18" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" />
      <circle cx="66" cy="68" r="5" fill="#fff" opacity=".7" />
    </g>
  );
}
const DRAWN = { '💖': Heart, '🌈': Rainbow, '🚀': Rocket, '🏆': Trophy, '👑': Crown, bubble: Bubble };

export default function StickerArt({ id, size = 28 }) {
  const Drawing = DRAWN[id];
  if (Drawing)
    return (
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className="sticker-art">
        <Drawing />
      </svg>
    );
  return <Thing id={AS_THING[id] || 'star'} size={size} inline />;
}
