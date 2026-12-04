// Desktop smoke for Space Riders: Stardust Match.
// Headless. Run: node test.cjs [url]
const { chromium } = require('playwright-core');
const URL = process.argv[2] || 'https://sanyziahj.github.io/stardust-match/';
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
let pass = 0, fail = 0;
const bad = [];
const ok = (c, m) => { if (c) pass++; else { fail++; bad.push(m); } console.log((c ? 'PASS ' : 'FAIL ') + m); };

(async () => {
  const b = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
  await p.goto(URL, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__SD && __SD.G && __SD.G.scr === 'title');
  ok(await p.locator('#tPlay').innerText().then((t) => /PLAY/.test(t)), 'title offers PLAY');
  await p.click('#tPlay');
  if (await p.evaluate(() => document.getElementById('how').classList.contains('on'))) await p.click('#hOk');
  await p.waitForFunction(() => __SD.G.scr === 'play' && __SD.G.phase === 'idle');
  const started = await p.evaluate(() => ({ moves: __SD.G.moves, lvl: __SD.G.lvl, n: __SD.G.grid.length, move: !!__SD.findMove() }));
  ok(started.lvl === 1 && started.moves === 24 && started.n === 8 && started.move, 'level 1 starts with 24 moves and a legal swap ' + JSON.stringify(started));
  await p.evaluate(() => { __SD.G.moves = 0; __SD.G.score = 100; __SD.G.got = 0; __SD.G.phase = 'fall'; });
  await p.waitForFunction(() => document.getElementById('lose').classList.contains('on'));
  const card = await p.evaluate(() => ({
    h: document.querySelector('#lose h2').textContent,
    txt: document.getElementById('lTxt').textContent,
  }));
  ok(card.h === 'OUT OF MOVES' && /more points/.test(card.txt) && /Red Sheriff/.test(card.txt), 'out of moves names the shortfall ' + card.txt);
  await p.click('#lRetry');
  await p.waitForFunction(() => __SD.G.scr === 'play' && __SD.G.moves === 24 && __SD.G.score === 0 && !document.getElementById('lose').classList.contains('on'));
  ok(true, 'TRY AGAIN restarts level 1 with 24 moves');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join(' | '));
  console.log(pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
