// Phone smoke for Stardust Match. Touch emulation, not a physical phone.
// Upright 390x844 and sideways 844x390.
// Run: node mobile.cjs [url]
const { chromium } = require('playwright-core');
const URL = process.argv[2] || 'https://sanyziahj.github.io/stardust-match/';
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
let pass = 0, fail = 0;
const bad = [];
const ok = (c, m) => { if (c) pass++; else { fail++; bad.push(m); } console.log((c ? 'PASS ' : 'FAIL ') + m); };

function inside(r, w, h) {
  return r.width > 40 && r.height > 28 && r.top >= -1 && r.left >= -1 && r.bottom <= h + 1 && r.right <= w + 1;
}

(async () => {
  const b = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  for (const [w, h, name] of [[390, 844, 'upright'], [844, 390, 'sideways']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await ctx.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
    await p.goto(URL, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__SD && __SD.G);
    await p.tap('#tPlay');
    if (await p.evaluate(() => document.getElementById('how').classList.contains('on'))) await p.tap('#hOk');
    await p.waitForFunction(() => __SD.G.scr === 'play' && __SD.G.phase === 'idle');
    const board = await p.evaluate(() => {
      const c = document.getElementById('game').getBoundingClientRect();
      return { moves: __SD.G.moves, w: c.width, h: c.height, x: c.x, y: c.y };
    });
    ok(board.moves === 24 && board.w > 80 && board.h > 80 && board.x >= -1 && board.y >= -1, name + ' touch emulation: board is on screen with 24 moves');
    await p.evaluate(() => { __SD.G.moves = 0; __SD.G.score = 50; __SD.G.got = 0; __SD.G.phase = 'fall'; });
    await p.waitForFunction(() => document.getElementById('lose').classList.contains('on'));
    const fit = await p.evaluate(({ w, h }) => {
      const card = document.querySelector('#lose .card').getBoundingClientRect();
      const retry = document.getElementById('lRetry').getBoundingClientRect();
      const menu = document.getElementById('lMenu').getBoundingClientRect();
      const box = (r) => ({ top: r.top, left: r.left, bottom: r.bottom, right: r.right, width: r.width, height: r.height });
      return { card: box(card), retry: box(retry), menu: box(menu), h2: document.querySelector('#lose h2').textContent };
    }, { w, h });
    ok(fit.h2 === 'OUT OF MOVES' && inside(fit.card, w, h) && inside(fit.retry, w, h) && inside(fit.menu, w, h), name + ' touch emulation: out-of-moves card and both buttons fit');
    await p.tap('#lRetry');
    await p.waitForFunction(() => __SD.G.moves === 24 && __SD.G.score === 0 && !document.getElementById('lose').classList.contains('on'));
    ok(true, name + ' touch emulation: TRY AGAIN restarts the level');
    ok(errs.length === 0, name + ' touch emulation: no page errors ' + errs.slice(0, 2).join(' | '));
    await ctx.close();
  }
  console.log(pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
