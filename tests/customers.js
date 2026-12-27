// 15 made-up customers use the real website, then we check that the Yard Book got exactly what each one sent.
const { chromium } = require('playwright');
const U = process.argv[2], PASS = process.argv[3], PICS = process.argv[4];
const MED = 'Chamaerops humilis (Mediterranean Fan Palm)', DRA = 'Dracaena draco (Dragon Tree)', BIS = 'Bismarckia nobilis (Bismarck Palm)';
const OWN = { 'Bismarck palm': BIS, 'Mediterranean fan': MED, 'Dragon tree': DRA };
const S = ['Any size', 'Nursery can', 'Mid-size', 'Large, field-grown'];
const C = [
  { name: 'Maria Lopez', want: 'Palms', buyer: 'Homeowner', cart: [[BIS, 1, S[3]]], msg: 'How long does a Bismarck take to reach full size?' },
  { name: 'Dan O’Brien & Sons', want: 'Palms', buyer: 'Landscape contractor', phone: '(626) 555-0111', cart: [[MED, 24, S[2]], [BIS, 6, S[3]]], msg: 'Need 24 fan palms by March 3.\nCan you deliver to Pasadena?\nWhat is the trade price?' },
  { name: 'José Ñúñez', want: 'Cycads', msg: '¿Tienen cícadas grandes? Mi jardín es pequeño. ¡Gracias!' },
  { name: 'Kim 김민지 🌴', want: 'Bamboo', phone: '+1 213-555-0144', msg: 'Bamboo that won’t spread to my neighbor? 🙏' },
  { name: 'Casa Azul Hotel', want: 'Landscape design', buyer: 'Restaurant, hotel or venue', design: { place: 'Pool or courtyard', plants: ['Bismarck palm', 'Queen palm', 'Blue agave'] }, msg: 'Opening in May. Do you install too?' },
  { name: 'Priya Shah', want: 'Trees, shrubs or flowers', buyer: 'Homeowner', design: { place: 'Home garden', plants: ['Olive tree', 'Lavender', 'Lavender', 'Lemon tree'] }, msg: 'Is this too much for full sun?' },
  { name: 'Tom Baker', want: 'Palms', phone: '626.555.0177', cart: [[DRA, 2, S[1]]], design: { place: 'Home garden', plants: ['Bamboo', 'Bamboo', 'Bismarck palm'] }, msg: '' },
  { name: 'Westside Plaza LLC', want: 'Palms', buyer: 'Developer or property manager', design: { place: 'Street or commercial site', plants: ['Mexican fan palm', 'Mexican fan palm', 'Canary date palm'] }, msg: 'Quote for 3 storefronts, please. Who pays for the crane?' },
  { name: 'Ana', want: 'Not sure yet', quiz: ['Hotel', 'Screen for privacy', 'Mid-size', 'Blue wall, afternoon sun'], msg: '' },
  { name: 'Robert "Bob" Green', want: 'Palms', quiz: ['Home garden', 'Fill a patio corner', 'Nursery can', ''], cart: [[DRA, 1, S[0]]], msg: 'Dog friendly plants only.' },
  { name: '<img src=x onerror=alert(1)>', want: 'Palms', msg: '<script>document.title="hacked"</script> 5 < 6 & 7 > 2', cart: [[MED, 1, S[0]]] },
  { name: 'Green Valley Nursery', want: 'Soil, mulch or rock', buyer: 'Nursery or reseller', cart: [[MED, 9999, S[1]], [DRA, 350, S[1]], [BIS, 120, S[1]]], msg: 'Bulk pricing? ' + 'We need a lot of detail. '.repeat(60).trim() },
  { name: 'Changed My Mind', want: 'Palms', cart: [[MED, 3, S[2]], [BIS, 2, S[2]]], drop: [BIS], msg: 'I took the Bismarck off my list.' },
  { name: 'Phone Only Pat', phoneSize: true, want: 'Palms', phone: '5625550199', cart: [[BIS, 2, S[2]]], msg: 'Call me after 5pm' },
  { name: 'Landscape It Lucy', want: 'Learning landscape design', buyer: 'Landscape designer or architect', design: { place: 'Office building', plants: ['Cycad', 'Boxwood ball', 'Aloe', 'Dragon tree'] }, msg: 'Can I visit on Saturday?' },
];
const TAB = { 'Olive tree': 'Trees', 'Lemon tree': 'Trees', 'Boxwood ball': 'Shrubs', Lavender: 'Flowers', 'Blue agave': 'Desert', Aloe: 'Desert' };
// Places to tap, each used once per customer. The site refuses roads, hedges and buildings, so a customer tries the next spot.
const SPOTS = [[.5, .86], [.2, .72], [.33, .8], [.1, .62], [.62, .9], [.25, .9], [.05, .78], [.42, .7], [.7, .72], [.55, .76], [.85, .62], [.14, .86], [.78, .85], [.3, .64], [.92, .74], [.06, .92], [.47, .94], [.66, .64], [.18, .56], [.38, .9], [.88, .9], [.58, .6], [.27, .74], [.75, .58]];
let fails = 0; const ok = (n, v, more = '') => { if (!v) fails++; console.log((v ? 'pass ' : 'FAIL ') + n + (v || !more ? '' : ' -> ' + more)); return v; };

async function visit(b, c, i) {
  const ctx = await b.newContext({ viewport: c.phoneSize ? { width: 390, height: 844 } : { width: 1000, height: 700 }, isMobile: !!c.phoneSize, hasTouch: !!c.phoneSize, extraHTTPHeaders: { 'cf-connecting-ip': '10.1.0.' + (i + 1) } });
  const p = await ctx.newPage(), errors = []; p.setDefaultTimeout(12000); p.setDefaultNavigationTimeout(20000); p.on('pageerror', e => errors.push(e.message.slice(0, 120))); p.on('dialog', d => { errors.push('popup: ' + d.message()); d.dismiss(); });
  c.email = `customer${i + 1}@example.com`; c.made = [];
  try {
    if (c.quiz) { await p.goto(U + '/#plan'); for (const a of c.quiz.slice(0, 3)) await p.getByRole('button', { name: a, exact: true }).click(); await p.fill('#planNote', c.quiz[3]); await p.getByRole('button', { name: 'Show my palm' }).click(); await p.getByRole('button', { name: 'Send this with my quote' }).click(); }
    if (c.design) {
      await p.goto(U + '/#lab'); await p.getByText('Skip', { exact: true }).first().click(); await p.getByRole('button', { name: c.design.place }).first().click(); await p.waitForTimeout(1200); await p.click('#lgSkip'); await p.waitForTimeout(1000);
      const box = await p.locator('#yCanvas').boundingBox(); let spot = 0;
      for (const n of c.design.plants) { const tab = p.locator('#page-lab button', { hasText: new RegExp('^' + (TAB[n] || 'Palms') + '$') }).first(); await tab.click(); const before = await p.evaluate(() => mckee.yard.plants().length); let now = before;
        for (let t = 0; t < 24 && spot < SPOTS.length && now === before; t++) { const pick = p.locator('#page-lab button', { hasText: n }).first(); if (await pick.getAttribute('aria-pressed') !== 'true') await pick.click(); /* tapping a picked plant un-picks it */ const [fx, fy] = SPOTS[spot++]; await p.mouse.click(box.x + box.width * fx, box.y + box.height * fy); now = await p.waitForFunction(n => mckee.yard.plants().length > n, before, { timeout: 1800 }).then(() => before + 1, () => before); }
        if (now === before) errors.push('could not plant ' + n); }
      c.made = await p.evaluate(() => mckee.yard.plants().filter(x => !x.old).map(x => mckee.yard.PLANTS[x.s].name)); if (PICS && i === 4) await p.screenshot({ path: PICS + '/design.png' });
      await p.click('#lQuote'); await p.waitForTimeout(400);
    }
    if (c.cart) { await p.goto(U + '/#plants'); for (const [k] of c.cart) await p.locator(`.tag-add[data-plant="${k}"]`).click(); }
    await p.goto(U + '/#contact'); await p.waitForTimeout(300);
    for (const [k, n, size] of c.cart || []) { const r = p.locator('#selRows .sel-row', { hasText: k }); await r.locator('input').fill(String(n)); await r.locator('input').press('Tab'); await r.locator('select').selectOption(size); }
    for (const k of c.drop || []) await p.locator('#selRows .sel-row', { hasText: k }).locator('.sel-x').click();
    c.list = await p.evaluate(() => [...document.querySelectorAll('#selRows .sel-row')].map(r => `${r.querySelector('input').value} × ${r.querySelector('.sel-name').textContent}, ${r.querySelector('select').value.toLowerCase()}`));
    const was = await p.inputValue('#message'); await p.fill('#message', [c.msg, was].filter(Boolean).join('\n\n')); c.sent = (await p.inputValue('#message')).trim();
    await p.selectOption('#interest', c.want); if (c.buyer) await p.selectOption('#buyer', c.buyer); if (c.phone) await p.fill('#phone', c.phone);
    if (i === 0) { await p.fill('#name', c.name); await p.click('.submit-btn'); await p.waitForTimeout(300); ok('no email address: the form does not send', !/has been sent/.test(await p.locator('#formStatus').innerText())); }
    await p.fill('#name', c.name); await p.fill('#email', c.email); await p.click('.submit-btn'); await p.waitForFunction(() => /has been sent|go through/.test(document.querySelector('#formStatus').innerText)); c.status = await p.locator('#formStatus').innerText();
  } catch (e) { errors.push(e.message.split('\n')[0].slice(0, 160)); }
  c.errors = errors; await ctx.close();
}

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), all = C.map((c, i) => [c, i]), lanes = [all.filter(([c]) => c.design), all.filter(([c]) => !c.design)];
  // At most two 3D gardens at once: with no graphics card, four at once made pages take 12 seconds to open
  await Promise.all([0, 0, 1, 1].map(async l => { while (lanes[l].length) { const [c, i] = lanes[l].shift(); await visit(b, c, i); } }));
  const y = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(), yErr = []; y.setDefaultTimeout(12000); y.setDefaultNavigationTimeout(20000); y.on('pageerror', e => yErr.push(e.message)); y.on('dialog', d => { yErr.push('popup'); d.dismiss(); });
  await y.goto(U + '/yard/'); await y.fill('#pw', PASS); await y.click('.door button'); await y.waitForFunction(() => fresh.size === COLS.length); await y.click('#nav [data-v=asks]');
  const got = await y.evaluate(() => D.asks); ok(`Yard Book has all ${C.length} inquiries, none twice`, got.length === C.length && new Set(got.map(a => a.email)).size === C.length, String(got.length)); ok('the number on the Inquiries button is right', await y.locator('#nA').innerText() === String(C.length));
  for (const c of C) {
    const a = got.find(a => a.email === c.email), bad = [...c.errors]; if (!a) { ok(c.name, false, ['not received', c.status, ...bad].join('; ')); continue; }
    const extra = {}; for (const n of c.made) if (!OWN[n]) extra[n] = (extra[n] || 0) + 1;
    const count = L => { const m = {}; for (const l of L) { const [, n, k] = /^(\d+) × (.+?)(?:, (?:any size|nursery can|mid-size|large, field-grown))?$/.exec(l) || []; m[k || l] = (m[k || l] || 0) + Number(n || 0); } return JSON.stringify(Object.entries(m).sort()); };
    const want = count([...c.list, ...Object.entries(extra).map(([k, n]) => `${n} × ${k}, any size`)]);
    if (a.name !== c.name) bad.push('name ' + a.name); if ((a.phone || '') !== (c.phone || '')) bad.push('phone ' + a.phone); if (a.want !== c.want) bad.push('interest ' + a.want); if ((a.buyer || '') !== (c.buyer || '')) bad.push('buyer ' + a.buyer);
    if (a.note !== c.sent) bad.push('message changed'); if (count(a.list) !== want) bad.push('plants ' + count(a.list) + ' should be ' + want); for (const l of c.list) if (!a.list.includes(l)) bad.push('missing ' + l);
    if (a.n !== a.list.reduce((s, l) => s + parseInt(l, 10), 0)) bad.push('total ' + a.n); if (c.cart && !c.design) for (const [k, n] of c.cart) if (!(c.drop || []).includes(k) && !a.list.some(l => l.startsWith(`${n} × ${k}`))) bad.push('wrong amount of ' + k); if ((c.drop || []).some(k => a.list.some(l => l.includes(k)))) bad.push('a removed plant came back');
    if (!!c.design !== !!a.code) bad.push('3D design ' + (a.code ? 'should not be there' : 'missing'));
    if (a.code) { const back = await y.evaluate(async code => { const d = await unpack(code); return d.p.flatMap(([id, , ...v]) => Array(v.length >> 1).fill(window.mckee.yard.PLANTS.find(p => p.id === id).name)); }, a.code); if (JSON.stringify(back.sort()) !== JSON.stringify([...c.made].sort())) bad.push('3D design has ' + back + ' not ' + c.made); if (!c.design.plants.every(n => c.made.includes(n))) bad.push('planted only ' + c.made); }
    await y.evaluate(id => show('ask', D.asks.find(a => a.id === id)), a.id); const t = await y.locator('#sheet').innerText(); if (!t.includes(c.name) || !c.list.every(l => t.includes(l))) bad.push('not shown right in the book'); if (await y.locator('#sheet img[src="x"]').count()) bad.push('unsafe text ran'); await y.evaluate(() => shut());
    ok(`${c.name}: ${[c.cart && 'cart', c.design && `3D design (${c.made.length} plants)`, c.quiz && 'four questions', c.msg && 'message'].filter(Boolean).join(', ')}`, !bad.length, bad.join('; '));
  }
  const d = got.find(a => a.name === 'Casa Azul Hotel'); if (d?.code) { await y.waitForTimeout(600); await y.getByText('Casa Azul Hotel').first().click(); const drawn = await y.waitForFunction(() => document.querySelector('#pA')?.src.startsWith('data:image/jpeg') && document.querySelector('#pB')?.src.startsWith('data:image/jpeg'), null, { timeout: 40000 }).then(() => true, () => false); ok('the book draws a picture of a customer’s design', drawn); if (PICS) await y.screenshot({ path: PICS + '/book.png' }); }
  ok('no errors in the Yard Book', !yErr.length, yErr.join('; ')); await b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL the test stopped: ' + e.message.slice(0, 300)); process.exit(1); });
