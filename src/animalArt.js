// The animals in Balance the Animals (BalanceAnimals.jsx): ten that go on
// the seesaw, each always the same weight, and twelve that move into the
// park. Each is a round little body in a 100 x 80 box with its own ears
// and face, written as SVG text so the same parts can be dressed up with a
// weight, a party hat, sleepy eyes, or drawn as a plain shadow.
// Each animal always weighs the same, so kids get to know them.
export const WEIGHT = { mouse: 1, frog: 2, turtle: 3, duck: 4, cat: 5, dog: 6, pig: 7, cow: 8, bear: 9, elephant: 10 };
export const ANIMAL_COLOR = {
  mouse: '#b9b3d9',
  frog: '#63c74d',
  turtle: '#a9764a',
  duck: '#ffd23f',
  cat: '#f79a3e',
  dog: '#d9ab74',
  pig: '#ff9dbb',
  cow: '#fff',
  bear: '#96613c',
  elephant: '#8fa9cf',
};
const I = '#173a66',
  c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`,
  p = (d, f, s = '') => `<path d="${d}" fill="${f}" ${s}/>`,
  ln = (d, s = I, w = 3) => p(d, 'none', `stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`);
const both = (f) => f(1) + `<g transform="translate(100 0) scale(-1 1)">${f(1)}</g>`;
const EARS = {
  mouse: () => both(() => c(20, 10, 17, '#b9b3d9') + c(20, 10, 10, '#f7b9cd')),
  frog: () => both(() => c(30, 15, 13, '#63c74d')),
  turtle: () => '',
  duck: () => ln('M50 12q-4-12-12-12M50 12q2-13 10-14', '#e0a800', 5),
  cat: () => both(() => p('M10 34 14-2 44 16z', '#f79a3e') + p('M18 20 20 8 32 15z', '#ffd0a3')),
  dog: () => '',
  pig: () => both(() => p('M14 26 14 0 42 14z', '#f27fa5')),
  cow: () => both(() => p('M26 16Q10 12 14-6 24 6 38 10z', '#e8cf9a') + p('M16 24Q-6 14-4 30 4 40 18 34z', '#3c3c4a')),
  bear: () => both(() => c(21, 13, 14, '#96613c') + c(21, 13, 7, '#c99363')),
  elephant: () => both(() => p('M20 14Q-22 4-16 40-8 64 20 54z', '#7b96be') + p('M16 22Q-10 16-6 38 0 52 16 46z', '#f3b7c9')),
};
const BITS = {
  mouse: ln('M22 46 6 42M22 51 6 53M78 46 94 42M78 51 94 53', '#7f78a8', 2.5) + c(50, 44, 4, '#e8638b'),
  frog: c(30, 15, 8, '#fff') + c(70, 15, 8, '#fff') + ln('M34 42q16 13 32 0'),
  turtle:
    p('M8 40Q12 10 50 10T92 40Q80 50 50 50T8 40', '#7d5230') +
    [
      [26, 24],
      [50, 20],
      [74, 24],
    ]
      .map((q) => c(...q, 7, '#a9764a'))
      .join('') +
    p('M24 40q0-16 26-16t26 16-26 17-26-17', '#8fd18a') +
    ln('M43 47q7 6 14 0'),
  duck: p('M34 43q16-9 32 0-4 12-16 12T34 43', '#ff8a1f') + ln('M36 45h28', '#cf6300', 2.5),
  cat: ln('M50 14v9M41 16v6M59 16v6', '#cf6e14', 4) + ln('M20 44 6 40M20 49 6 51M80 44 94 40M80 49 94 51', '#a8560d', 2.5) + c(50, 42, 3.5, '#e8638b') + ln('M42 47q4 4 8 0 4 4 8 0'),
  dog: both(() => p('M18 14Q-4 14 0 42 8 52 18 40z', '#8a5a30')) + p('M58 12q24 0 22 24-14 8-24-4z', '#8a5a30') + c(50, 42, 6, I) + ln('M50 47q-2 6-10 4M50 47q2 6 10 4'),
  pig: '<ellipse cx="50" cy="43" rx="14" ry="10" fill="#f27fa5"/>' + c(45, 43, 2.8, '#a83c63') + c(55, 43, 2.8, '#a83c63'),
  cow:
    p('M12 30Q10 10 34 11 36 30 22 38z', '#3c3c4a') +
    p('M90 56q-16-4-14 10 4 10 13 8z', '#3c3c4a') +
    '<ellipse cx="50" cy="45" rx="19" ry="9" fill="#ffb7c8"/>' +
    c(43, 44, 2.6, '#a83c63') +
    c(57, 44, 2.6, '#a83c63'),
  bear: '<ellipse cx="50" cy="44" rx="15" ry="11" fill="#d9ab74"/>' + '<ellipse cx="50" cy="39" rx="5.5" ry="4" fill="#173a66"/>' + ln('M43 47q7 6 14 0'),
  elephant: ln('M50 36Q50 54 66 53T80 42', '#6f8ab4', 13) + ln('M50 36Q50 54 66 53T80 42', '#8fa9cf', 9),
};
// Park animals: these move in, one for every five apples.
Object.assign(ANIMAL_COLOR, {
  fox: '#f2793a',
  bunny: '#f3e9f7',
  penguin: '#35456e',
  panda: '#fff',
  koala: '#a9b4c4',
  lion: '#f7c04a',
  tiger: '#ff9f3d',
  monkey: '#9a6a45',
  owl: '#a77bc9',
  hippo: '#b59ad6',
  unicorn: '#fff',
  dragon: '#4cc3a5',
});
Object.assign(EARS, {
  fox: () => both(() => p('M8 34 10-8 44 14z', '#f2793a') + p('M15 18 16 2 30 12z', '#5b3320')),
  bunny: () => both(() => '<ellipse cx="32" cy="-8" rx="10" ry="28" fill="#f3e9f7"/><ellipse cx="32" cy="-6" rx="5" ry="20" fill="#ffb3cf"/>'),
  penguin: () => both(() => p('M10 40Q-8 52-4 68 8 66 16 56z', '#35456e')),
  panda: () => both(() => c(20, 12, 13, '#3c3c4a')),
  koala: () => both(() => c(12, 18, 20, '#a9b4c4') + c(12, 18, 12, '#f3d3dd')),
  lion: () => [...Array(12)].map((_, i) => c(50 + 44 * Math.cos(i * 0.5236), 38 + 40 * Math.sin(i * 0.5236), 15, '#c8702a')).join(''),
  tiger: () => both(() => c(21, 12, 13, '#ff9f3d') + c(21, 12, 6, '#ffe0b8')),
  monkey: () => both(() => c(6, 34, 14, '#9a6a45') + c(6, 34, 8, '#f0c9a0')),
  owl: () => both(() => p('M12 30 12-4 42 12z', '#a77bc9')),
  hippo: () => both(() => c(24, 10, 10, '#b59ad6') + c(24, 10, 5, '#f3b7c9')),
  unicorn: () => p('M42 12 50-26 58 12z', '#ffc83d') + both(() => p('M14 24 16-2 36 12z', '#fff')) + c(84, 18, 13, '#ff8fc0') + c(94, 36, 12, '#a98bf0') + c(96, 54, 10, '#6cc8f5'),
  dragon: () => both(() => p('M16 40Q-16 14-20 44-8 44-6 56 4 52 14 60z', '#8fe0c8')) + p('M28 14 34-6 42 10 50-12 58 10 66-6 72 14z', '#ffb03a'),
});
const bun = c(50, 42, 4, '#e8638b') + ln('M42 47q4 4 8 0 4 4 8 0');
Object.assign(BITS, {
  fox: both(() => p('M8 44Q30 40 51 52V79H28Q8 79 8 60z', '#fff')) + c(50, 44, 5, I) + ln('M44 51q6 4 12 0'),
  bunny: both(() => c(22, 44, 7, '#ffc9dc')) + bun,
  penguin: both(() => p('M51 20Q16 8 18 42 18 78 51 78z', '#fff')) + p('M42 40h16l-8 10z', '#ffa62b'),
  panda: both(() => '<ellipse cx="32" cy="32" rx="12" ry="13" fill="#3c3c4a"/>' + c(33, 31, 7.5, '#fff')) + c(50, 43, 4.5, I) + ln('M43 49q7 6 14 0'),
  koala: '<ellipse cx="50" cy="40" rx="8" ry="11" fill="#3c4763"/>' + ln('M42 54q8 6 16 0'),
  lion: c(50, 42, 5, '#a8560d') + ln('M50 47q-2 6-10 4M50 47q2 6 10 4'),
  tiger: ln('M50 11v11M40 13v7M60 13v7M10 44l11 2M10 54l10 0M90 44l-11 2M90 54l-10 0', '#6b3410', 4) + bun,
  monkey: both(() => p('M51 20Q20 10 20 34 20 62 51 62z', '#f0c9a0')) + c(46, 42, 1.8, I) + c(54, 42, 1.8, I) + ln('M38 48q12 11 24 0'),
  owl: both(() => c(33, 31, 15, '#fff')) + p('M43 38h14l-7 12z', '#ffa62b') + ln('M34 62q5 5 10 0 6 5 12 0 5 5 10 0', '#7d52a3'),
  hippo: '<ellipse cx="50" cy="50" rx="32" ry="17" fill="#cdb8e8"/>' + c(38, 44, 3.5, '#7b5fa6') + c(62, 44, 3.5, '#7b5fa6') + ln('M34 55q16 9 32 0'),
  unicorn: both(() => c(22, 45, 7, '#ffc9dc')) + ln('M40 45q10 9 20 0') + p('M34 12Q50 30 62 10z', '#ff8fc0'),
  dragon: both(() => p('M51 54Q28 54 28 79H51z', '#d8f5ea')) + c(45, 42, 2, I) + c(55, 42, 2, I) + ln('M40 48q10 8 20 0'),
});
const eyesAt = { frog: [30, 15], turtle: [38, 34], elephant: [34, 32] };

const WHITE = ['cow', 'panda', 'unicorn', 'bunny'];
const FEET = { duck: '#ff8a1f', penguin: '#ff8a1f', cow: '#3c3c4a', panda: '#3c3c4a' };

// One animal as SVG: weight (a number on its tummy), hat, asleep, or
// shadow (a color: the whole animal as one flat shape).
export function animalSvg(k, { weight = 0, hat = false, asleep = false, shadow = '' } = {}) {
  const [x, y] = eyesAt[k] || [33, 31];
  const eye = (cx) => c(cx, y, 5.2, I) + c(cx + 1.7, y - 1.8, 1.8, '#fff');
  const edge = WHITE.includes(k) ? 'stroke="#c9d3e6" stroke-width="2"' : '';
  const open = asleep ? both(() => ln(`M${x - 6} ${y}q6 6 12 0`)) : eye(x) + eye(100 - x);
  const svg =
    EARS[k]() +
    both(() => `<ellipse cx="28" cy="78" rx="13" ry="6" fill="${FEET[k] || ANIMAL_COLOR[k]}"/>`) +
    p('M8 46Q8 8 50 8T92 46V60Q92 79 72 79H28Q8 79 8 60z', ANIMAL_COLOR[k], edge) +
    BITS[k] +
    `<g class="ba-open">${open}</g><g class="ba-shut">${ln(`M${x - 5} ${y - 5}l9 5-9 5M${105 - x} ${y - 5}l-9 5 9 5`)}</g>` +
    (weight ? c(50, 65, 15, '#fff') + `<text x="50" y="73" text-anchor="middle" font-family="Fredoka, ui-rounded, sans-serif" font-size="23" font-weight="700" fill="${I}">${weight}</text>` : '') +
    (hat ? p('M32 12 50-26 68 12q-18 7-36 0z', '#e5484d') + p('M38 0 60-5 64 4 35 10z', '#ffc83d') + c(50, -26, 6, '#fff') : '');
  return shadow ? svg.replace(/(fill|stroke)="#[0-9a-f]+"/gi, `$1="${shadow}"`) : svg;
}
