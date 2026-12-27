// Two phones change the Yard Book at the same time, hundreds of times. After each round the book, the website and our own sums must all agree.
const { chromium } = require('playwright');
const U = process.argv[2], PASS = process.argv[3], ROUNDS = 12; let seed = Number(process.argv[4]) || Date.now() % 1e6; console.log('seed ' + seed);
const rnd = n => (seed = (seed * 48271 + 11) % 2147483647) % n, KIND = ['bismarck', 'medfan', 'dragon', 'bamboo', 'olive', 'agave'];
let fails = 0; const ok = (n, v, more = '') => { if (!v) fails++; console.log((v ? 'pass ' : 'FAIL ') + n + (v || !more ? '' : ' -> ' + more)); };
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(), errs = [], phone = async () => { const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); p.setDefaultTimeout(10000); p.setDefaultNavigationTimeout(45000); /* a freshly started computer opens pages slowly */ p.on('pageerror', e => errs.push(e.message)); await p.goto(U + '/yard/'); await p.fill('#pw', PASS); await p.click('.door button'); await p.waitForFunction(() => fresh.size === COLS.length); return p; };
  const P = [await phone(), await phone()], lots = {}, jobs = {}; let made = 0, wrong = [], n = 0;
  const gone = id => Object.values(jobs).filter(j => j.stage === 'planted').reduce((a, j) => a + (j.items.find(i => i.lot === id)?.n || 0), 0), held = id => Object.values(jobs).filter(j => j.stage !== 'planted').reduce((a, j) => a + (j.items.find(i => i.lot === id)?.n || 0), 0);
  const here = id => Math.max(0, lots[id].qty - gone(id)), free = id => lots[id].ready ? Math.max(0, here(id) - held(id)) : 0;
  const act = async (i, path, op, data) => { made++; await P[i].evaluate(([p, o, d]) => write(p, o, d), [path, op, data]); };
  for (let r = 0; r < ROUNDS; r++) {
    for (let k = 0; k < 22; k++) { const ids = Object.keys(lots), js = Object.keys(jobs), side = rnd(2), c = rnd(10);
      if (ids.length < 6 || c === 0) { const id = 'L' + ++n, l = { kind: KIND[rnd(KIND.length)], name: '', row: 'ABC'[rnd(3)], spot: rnd(9), height: rnd(20), size: '', ready: rnd(5) > 0, note: '', sample: false, qty: rnd(12) }; lots[id] = { ...l }; l.side = side; lots[id].side = side; await act(side, 'lots/' + id, 'set', l); }
      else if (c < 4) { const id = ids[rnd(ids.length)], v = rnd(15); lots[id].qty = v + gone(id); await act(lots[id].side, 'lots/' + id, 'update', { qty: lots[id].qty }); }
      else if (c === 4) { const id = ids[rnd(ids.length)]; lots[id].ready = !lots[id].ready; await act(lots[id].side, 'lots/' + id, 'update', { ready: lots[id].ready }); }
      else if (c < 8) { const id = ids[rnd(ids.length)], f = free(id); if (!f) continue; const j = 'J' + ++n, x = { name: 'Job ' + n, stage: ['new', 'quoted', 'yes', 'scheduled'][rnd(4)], items: [{ lot: id, n: 1 + rnd(f), name: '' }], next: '', date: '', note: '', side }; jobs[j] = structuredClone(x); await act(side, 'jobs/' + j, 'set', x); }
      else if (c === 8 && js.length) { const j = js[rnd(js.length)]; jobs[j].stage = 'planted'; await act(jobs[j].side, 'jobs/' + j, 'update', { stage: 'planted' }); }
      else if (js.length) { const j = js[rnd(js.length)]; const s = jobs[j].side; delete jobs[j]; await act(s, 'jobs/' + j, 'delete'); } }
    for (const p of P) await p.waitForFunction(() => !box.length && !sending); await wait(150); for (const p of P) { await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); } await wait(500);
    const want = JSON.stringify(Object.keys(lots).sort().map(id => [id, here(id), held(id), free(id)])), site = await (await fetch(U + '/api/stock?r=' + r)).json(), kinds = {}; for (const id in lots) kinds[lots[id].kind] = !!kinds[lots[id].kind] || free(id) > 0;
    for (const [i, p] of P.entries()) { const got = await p.evaluate(() => JSON.stringify(D.lots.map(l => [l.id, here(l), held(l), free(l)]).sort((a, b) => a[0] < b[0] ? -1 : 1))); if (got !== want) wrong.push(`round ${r + 1}, phone ${i + 1}`); }
    if (JSON.stringify(Object.entries(site).sort()) !== JSON.stringify(Object.entries(kinds).sort())) wrong.push(`round ${r + 1}, website`); }
  ok(`${made} changes from two phones: both phones, the website and our own sums agree after all ${ROUNDS} rounds`, !wrong.length, wrong.join(', '));
  // Losing signal in the yard: the change waits on the phone, then goes through
  const id = Object.keys(lots)[0], ctx = P[0].context(); await ctx.setOffline(true); await P[0].evaluate(p => write(p, 'update', { qty: 77 }), 'lots/' + id); await wait(600); const waiting = await P[0].locator('#bar').innerText(); await ctx.setOffline(false); await P[0].evaluate(() => send()); await P[0].waitForFunction(() => !box.length); await P[1].evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await wait(700);
  ok('a change made with no signal is kept, then saved', /1 change is/.test(waiting) && await P[1].evaluate(id => D.lots.find(l => l.id === id).qty, id) === 77, waiting);
  // A change must not flip back on the screen, even for a moment
  const flips = await P[0].evaluate(async id => { let bad = 0; for (let v = 1; v <= 25; v++) { write('lots/' + id, 'update', { qty: v }); for (let t = 0; t < 8; t++) { await new Promise(r => setTimeout(r, 12)); if (D.lots.find(l => l.id === id).qty !== v) bad++; } } return bad; }, id); ok('a new count never flips back on screen', !flips, flips + ' times');
  // Holding more than there are, through the real buttons
  await P[0].waitForFunction(() => !box.length); await P[0].evaluate(async () => { write('lots/Lmax', 'set', { kind: 'medfan', name: 'Hold test', row: 'Z', qty: 3, ready: true, sample: false }); show('hold', D.lots.find(l => l.id === 'Lmax')); }); await P[0].fill('#sN', '4'); await P[0].selectOption('#sJob', '+'); await P[0].fill('#sName', 'Too many'); await P[0].click('#save'); await wait(300);
  ok('the book refuses to hold more plants than are free', await P[0].evaluate(() => !D.jobs.some(j => j.name === 'Too many'))); ok('no page errors', !errs.length, errs.slice(0, 3).join('; '));
  await b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL the test stopped: ' + e.message.slice(0, 300)); process.exit(1); });
