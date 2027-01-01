// Captures the raw app screens for the App Store screenshots (run with the
// dev server on :5179): node scripts/store-captures.cjs <outDir> [width height]
// Then scripts/store-frames.cjs puts them in frames with captions.
const { chromium } = require('playwright');
const out = process.argv[2];
const W = +(process.argv[3] || 440);
const H = +(process.argv[4] || 956);
const URL = process.env.URL || 'http://localhost:5179/';
const ID = 'player-store-1';
const ISLAND = ['flag', 'palm', 'turtle', 'fire', 'hut', 'dock', 'garden', 'boat', 'light', 'tree'];

async function page(br, grade, lang = 'en') {
  // A wide capture is an iPad: as a phone or tablet, so the page fills the
  // screen the way the app does there (index.html scales it up).
  const tablet = W >= 700;
  const pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: tablet ? 2 : 3, isMobile: tablet, hasTouch: tablet, screen: { width: W, height: H } });
  await pg.addInitScript(
    ({ grade, ID, ISLAND, lang }) => {
      // A Japanese voice too, so the 日本語 screen can be shown.
      const voices = [{ lang: 'en-US', name: 'Samantha', localService: true }, { lang: 'ja-JP', name: 'Kyoko', localService: true }];
      window.speechSynthesis = { speak() {}, cancel() {}, getVoices() { return voices; }, pause() {}, resume() {}, speaking: false, addEventListener() {}, removeEventListener() {}, onvoiceschanged: null };
      window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      localStorage.setItem('mathpop-signup-later-v1', String(Date.now()));
      set('mathpop-welcomed-v1', true);
      localStorage.setItem('mathpop-grade-v1', grade);
      set('mathpop-guest-players-v1', [{ id: ID, name: 'Marcus', grade }]);
      set('mathpop-active-player-v1', { guest: ID });
      set('mathpop-island-v1', { [ID]: { shells: 14, items: ISLAND } });
      // Pip's Island (3D): a little village, and plenty of blocks to build.
      set('mathpop-pip-island-v1', { [ID]: { sheets: { ids: [], n: 12 }, pipAt: 41, tiles: { 13: 'tree', 12: 'tree', 21: 'flowers', 22: 'flowers', 29: 'door,window,roof', 31: 'door,stone,window,roof', 47: 'door,glass,roof', 49: 'pond', 51: 'door,roof', 57: 'tree', 39: 'path', 48: 'path', 59: 'door,window,roof', 66: 'fence', 67: 'fence', 68: 'fence', 75: 'fence', 24: 'fence', 25: 'fence', 23: 'tree', 33: 'flowers', 15: 'stone,roof', 65: 'tree', '-1,4': 'tree', '4,9': 'tree', '2,-1': 'flowers', '9,4': 'wood,roof', '6,-1': 'tree' } } });
      set('mathpop-whats-new-v1', { [ID]: '1.17-b' });
      if (lang === 'ja') set('mathpop-settings-v1', { langBy: { [ID]: 'ja' } });
      // Stars for Pip's Closet, so there's plenty to try on.
      set('mathpop-stickers-v1', { [ID]: Array.from({ length: 30 }, (_, i) => ({ index: i % 20, at: Date.now() - i * 3600000, from: 'bubbles' })) });
      set('mathpop-pip-closet-v2', { [ID]: { seen: ['crown', 'stars', 'bow', 'cap', 'bunny', 'wizard'], wear: { hat: 'crown' } } });
      set('mathpop-howto-seen-v1', { chess: true, checkers: true, reversi: true });
    },
    { grade, ID, ISLAND, lang },
  );
  // Daytime on the island (its sky follows the clock).
  await pg.clock.setFixedTime(new Date('2027-01-04T11:00:00'));
  await pg.goto(URL);
  await pg.waitForTimeout(1500);
  // No sign-up or trial pop-ups in the screenshots.
  await pg.addStyleTag({ content: '[role=dialog][aria-labelledby=signup-title]{display:none!important}' });
  return pg;
}
const open = async (pg, title) => {
  // The home page shows one tab of games at a time: All has every game.
  const all = pg.locator('button', { hasText: /^All$/ });
  if (await all.count()) await all.first().click();
  await pg.waitForTimeout(300);
  await pg.locator('.home-game-title', { hasText: new RegExp(`^${title}$`) }).first().evaluate((el) => el.closest('button, a, [role=button]')?.click() || el.click());
  await pg.waitForTimeout(900);
};
const shot = (pg, name) => pg.screenshot({ path: `${out}/${name}.png` });

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const want = (n) => !ONLY || ONLY.includes(n);

(async () => {
  const br = await chromium.launch();
  // Pip's Closet, with something on.
  if (want('closet')) {
    const pg = await page(br, '2');
    await pg.locator('.home-island').first().click();
    await pg.waitForTimeout(1500);
    await pg.locator('.isl-full .isl-pip3').first().click({ force: true });
    await pg.waitForTimeout(1500);
    await shot(pg, '3-closet');
    await pg.close();
  }
  if (ONLY && !ONLY.some((n) => ['home', 'think', 'chess', 'lava', 'island', 'shapes'].includes(n))) return br.close();
  // 1. Home.
  let pg = await page(br, '2');
  await shot(pg, '2-home');
  await pg.close();
  // 2. Number Snake, paused on the think card with a hint.
  pg = await page(br, '1');
  await open(pg, 'Number Snake');
  const start = pg.locator('button', { hasText: /^Start/ });
  if (await start.count()) await start.first().click();
  await pg.waitForTimeout(4800);
  await pg.locator('.tk-pause').first().click({ force: true });
  await pg.waitForTimeout(500);
  const hint = pg.locator('.tk-next');
  if (await hint.count()) await hint.click();
  await pg.waitForTimeout(500);
  await shot(pg, '4-think');
  await pg.close();
  // 3. Chess with Help me.
  pg = await page(br, '2');
  await open(pg, 'Chess');
  await pg.locator('button', { hasText: /Full chess/ }).first().click();
  await pg.waitForTimeout(500);
  const play = pg.locator('button', { hasText: /^Play / });
  if (await play.count()) await play.first().click();
  await pg.waitForTimeout(800);
  await pg.locator('.bg-help').first().click();
  await pg.waitForTimeout(600);
  await shot(pg, '5-chess');
  await pg.close();
  // 4. Lava Run, on a question.
  pg = await page(br, '1');
  await open(pg, 'Lava Run');
  for (let t = 0; t < 40; t++) {
    if (await pg.locator('.lr-choice').count()) break;
    const roll = pg.locator('.lr-roll');
    if ((await roll.count()) && (await roll.isEnabled())) await roll.click();
    await pg.waitForTimeout(500);
  }
  await pg.waitForTimeout(400);
  await shot(pg, '6-lava');
  await pg.close();
  // 5. Pip's Island in 3D, with today's building job.
  pg = await page(br, '2');
  await pg.locator('.home-island').first().click();
  await pg.waitForTimeout(1200);
  // Zoomed in (as when pinching), so the island fills the screen.
  await pg.evaluate(() => {
    const svg = [...document.querySelectorAll('.isl-full .isl-stage svg')].sort((a, b) => b.clientWidth - a.clientWidth)[0];
    svg.style.transformOrigin = '50% 55%';
    svg.style.transform = 'translateY(-9%) scale(1.5)';
  });
  await pg.waitForTimeout(400);
  await shot(pg, '1-island');
  await pg.close();
  // 6. Shape Fit, with a piece on its way in.
  pg = await page(br, '3');
  await open(pg, 'Shape Fit');
  await shot(pg, '7-shapes');
  await pg.close();
  await br.close();
})();
