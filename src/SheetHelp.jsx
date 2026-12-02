// Picture help for a Daily Math question: the question drawn as something to
// count (never the answer), the way Singapore math shows it. Small adding
// and taking away: dots in ten frames; times: groups; dividing: sharing into
// groups; bigger numbers: base-ten blocks (hundreds, tens, ones).

const num = (s) => Number(String(s).replace(/,/g, ''));

// What the question is: { kind, a, b, c }.
export function parseQ(text) {
  let m;
  if ((m = text.match(/^(\d+), \?$/))) return { kind: 'next', a: num(m[1]) };
  if ((m = text.match(/^\?, (\d+)$/))) return { kind: 'before', a: num(m[1]) };
  if ((m = text.match(/^(\d+) \+ \? = (\d+)$/))) return { kind: 'missing', a: num(m[1]), c: num(m[2]) };
  if ((m = text.match(/^\? × (\d+) = (\d+)$/))) return { kind: 'factor', b: num(m[1]), c: num(m[2]) };
  if ((m = text.match(/^(\d+) \+ (\d+)$/))) return { kind: 'add', a: num(m[1]), b: num(m[2]) };
  if ((m = text.match(/^(\d+) − (\d+)$/))) return { kind: 'sub', a: num(m[1]), b: num(m[2]) };
  if ((m = text.match(/^(\d+) × (\d+)$/))) return { kind: 'mul', a: num(m[1]), b: num(m[2]) };
  if ((m = text.match(/^(\d+) ÷ (\d+)$/))) return { kind: 'div', a: num(m[1]), b: num(m[2]) };
  return null;
}

// Whether a question has picture help.
export const hasHelp = (text) => Boolean(parseQ(text));

// Dots in ten frames (2 rows of 5). `marks`: one per dot: 'a', 'b', 'x' (crossed out), 'o' (empty).
function TenFrames({ marks }) {
  const frames = [];
  for (let i = 0; i < marks.length; i += 10) frames.push(marks.slice(i, i + 10));
  return (
    <div className="sh-frames">
      {frames.map((f, k) => (
        <div key={k} className="sh-frame">
          {Array.from({ length: 10 }, (_, j) => (
            <span key={j} className="sh-cell">
              {f[j] && <i className={`sh-dot sh-${f[j]}`} />}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
// Groups: `groups` boxes of `each` dots.
function Groups({ groups, each, empty = false }) {
  return (
    <div className="sh-groups">
      {Array.from({ length: groups }, (_, g) => (
        <span key={g} className={`sh-group${empty ? ' sh-group-empty' : ''}`} style={{ '--cols': Math.min(each, 5) }}>
          {Array.from({ length: each }, (_, k) => (
            <i key={k} className={`sh-dot ${g % 2 ? 'sh-b' : 'sh-a'}`} />
          ))}
        </span>
      ))}
    </div>
  );
}
// Base-ten blocks for a number up to 999: squares (100), rods (10), cubes (1).
function Blocks({ n, tone = 'a' }) {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const o = n % 10;
  return (
    <div className={`sh-blocks sh-tone-${tone}`}>
      <b className="sh-blocks-n">{n}</b>
      <div className="sh-blocks-row">
        {Array.from({ length: h }, (_, k) => (
          <span key={`h${k}`} className="sh-hundred" />
        ))}
        {Array.from({ length: t }, (_, k) => (
          <span key={`t${k}`} className="sh-ten" />
        ))}
        <span className="sh-ones">
          {Array.from({ length: o }, (_, k) => (
            <span key={`o${k}`} className="sh-one" />
          ))}
        </span>
      </div>
      <small>
        {h ? `${h} hundred${h === 1 ? '' : 's'}, ` : ''}
        {t} ten{t === 1 ? '' : 's'}, {o} one{o === 1 ? '' : 's'}
      </small>
    </div>
  );
}
function Strip({ cells }) {
  return (
    <div className="sh-strip">
      {cells.map((c, k) => (
        <span key={k} className={c === '?' ? 'sh-ask' : ''}>
          {c}
        </span>
      ))}
    </div>
  );
}

// The picture and what Pip says (the "say" is read out when Help is tapped).
export function helpFor(text) {
  const p = parseQ(text);
  if (!p) return null;
  const { kind, a, b, c } = p;
  if (kind === 'next') return { say: `Count up: ${a}, then what comes next?`, pic: <Strip cells={[a - 1 >= 0 ? a - 1 : '', a, '?']} /> };
  if (kind === 'before') return { say: `Count back: what comes just before ${a}?`, pic: <Strip cells={['?', a, a + 1]} /> };
  if (kind === 'missing' && c <= 20)
    return { say: `${a} dots are filled. How many empty spots make ${c}? Count the empty ones.`, pic: <TenFrames marks={[...Array(a).fill('a'), ...Array(c - a).fill('o')]} /> };
  if (kind === 'add' && a + b <= 20)
    return { say: `${a} blue dots and ${b} orange dots. Count them all! Tip: fill up the ten first.`, pic: <TenFrames marks={[...Array(a).fill('a'), ...Array(b).fill('b')]} /> };
  if (kind === 'sub' && a <= 20)
    return { say: `Start with ${a}. Take away ${b}: they are crossed out. How many are left?`, pic: <TenFrames marks={[...Array(a - b).fill('a'), ...Array(b).fill('x')]} /> };
  if (kind === 'add' && a + b <= 999)
    return {
      say: `Put the blocks together. Add the ${a + b >= 100 ? 'hundreds, then the ' : ''}tens, then the ones. Ten ones make a new ten!`,
      pic: (
        <div className="sh-pair">
          <Blocks n={a} />
          <b className="sh-op">+</b>
          <Blocks n={b} tone="b" />
        </div>
      ),
    };
  if (kind === 'sub' && a <= 999)
    return {
      say: `Start with ${a}. Take away ${b}: first the ones, then the tens. Not enough ones? Trade a ten for 10 ones!`,
      pic: (
        <div className="sh-pair">
          <Blocks n={a} />
          <b className="sh-op">−</b>
          <b className="sh-take">take away {b}</b>
        </div>
      ),
    };
  if (kind === 'mul' && a <= 10 && b <= 10) {
    // a × b: a groups of b. Count by b's.
    // Count by b's, stopping before the answer.
    const by = Array.from({ length: Math.min(a - 1, 3) }, (_, k) => b * (k + 1)).join(', ');
    return { say: `${a} ${a === 1 ? 'group' : 'groups'} of ${b}.${by ? ` Count by ${b}s: ${by}, and keep going!` : ' Count them!'}`, pic: <Groups groups={a} each={b} /> };
  }
  if (kind === 'mul' && b <= 9) {
    // Two- or three-digit × one digit: break the big number into place values.
    const parts = String(a)
      .split('')
      .map((d, k, all) => Number(d) * 10 ** (all.length - 1 - k))
      .filter(Boolean);
    return {
      say: `Break ${a} into ${parts.join(' and ')}. Times each part by ${b}, then add them up.`,
      pic: (
        <div className="sh-area">
          {parts.map((x) => (
            <span key={x} className="sh-area-part" style={{ flex: Math.max(1, Math.log10(x + 1)) }}>
              <b>
                {x} × {b}
              </b>
            </span>
          ))}
        </div>
      ),
    };
  }
  if (kind === 'mul')
    return {
      say: `Break ${b} into ${Math.floor(b / 10) * 10} and ${b % 10}. Times ${a} by each part, then add them up.`,
      pic: (
        <div className="sh-area">
          <span className="sh-area-part" style={{ flex: 2 }}>
            <b>
              {a} × {Math.floor(b / 10) * 10}
            </b>
          </span>
          <span className="sh-area-part" style={{ flex: 1 }}>
            <b>
              {a} × {b % 10}
            </b>
          </span>
        </div>
      ),
    };
  if (kind === 'factor' && c <= 90) return { say: `How many groups of ${b} make ${c}? Count the groups.`, pic: <Groups groups={c / b} each={b} empty /> };
  if (kind === 'div' && a <= 100) return { say: `Share ${a} into groups of ${b}. How many groups?`, pic: <Groups groups={a / b} each={b} /> };
  if (kind === 'div') {
    // A first step that doesn't give the answer away.
    const q = a / b;
    let tens = Math.floor(q / 10) * 10;
    if (tens === q) tens = q % 20 === 0 ? q / 2 : tens - 10;
    return {
      say: `How many ${b}s fit in ${a}? Try ${b} times ${tens || 10} first, then count on.`,
      pic: (
        <div className="sh-area">
          <span className="sh-area-part">
            <b>
              {b} × {tens || 10} = {b * (tens || 10)}
            </b>
          </span>
          <span className="sh-area-part">
            <b>then {b} × ?</b>
          </span>
        </div>
      ),
    };
  }
  return null;
}
