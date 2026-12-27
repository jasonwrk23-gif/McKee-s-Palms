// The part that runs on the server: takes inquiries from the website, says what is in stock,
// and keeps the Yard Book's records behind a password (YARD_PASSWORD, set in Cloudflare, never in this file).
const COLS = ['lots', 'jobs', 'tasks', 'know', 'asks'], ALL = [...COLS, 'shots'], WEEKS = 8 * 7 * 864e5;
const IN_LIST = ['Bismarck palm', 'Mediterranean fan', 'Dragon tree'];
const enc = new TextEncoder();
const json = (b, status = 200, h = {}) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h } });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const hash = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const sign = async (key, s) => hex(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', enc.encode('yard:' + key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(s)));
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return !d; };

let ready;
const setup = db => ready ||= db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS docs (path TEXT PRIMARY KEY, col TEXT NOT NULL, data TEXT, rev INTEGER NOT NULL)'),
  db.prepare('CREATE INDEX IF NOT EXISTS docs_rev ON docs (rev)'),
  db.prepare('CREATE INDEX IF NOT EXISTS docs_col ON docs (col)'),
  db.prepare('CREATE TABLE IF NOT EXISTS hits (who TEXT NOT NULL, at INTEGER NOT NULL)'),
  db.prepare('CREATE INDEX IF NOT EXISTS hits_who ON hits (who, at)'),
]).catch(e => { ready = null; throw e; });

const NEXT = '(SELECT COALESCE(MAX(rev), 0) + 1 FROM docs)';
const put = (db, path, data) => db.prepare(`INSERT INTO docs (path, col, data, rev) VALUES (?1, ?2, ?3, ${NEXT}) ON CONFLICT (path) DO UPDATE SET data = ?3, rev = ${NEXT}`).bind(path, path.split('/')[0], data).run();

// Counts tries from one visitor, so nobody can flood the book or guess the password. The address itself is not kept.
const tooMany = async (db, req, what, max, minutes) => {
  const now = Date.now(), who = what + ':' + (await hash(what + (req.headers.get('cf-connecting-ip') || 'local'))).slice(0, 24);
  await db.batch([db.prepare('DELETE FROM hits WHERE at < ?').bind(now - 864e5), db.prepare('INSERT INTO hits (who, at) VALUES (?, ?)').bind(who, now)]);
  return (await db.prepare('SELECT COUNT(*) AS n FROM hits WHERE who = ? AND at > ?').bind(who, now - minutes * 6e4).first()).n > max;
};
const body = async (req, max) => {
  if (!(req.headers.get('content-type') || '').startsWith('application/json')) return null;
  const t = await req.text(); if (t.length > max) return null;
  try { const v = JSON.parse(t); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; }
};
const text = (v, n) => typeof v === 'string' ? v.replace(/\u0000/g, '').trim().slice(0, n) : '';

async function inquiry(req, db) {
  const b = await body(req, 80000); if (!b) return json({ error: 'bad request' }, 400);
  if (text(b.website, 10)) return json({ ok: true }); // the hidden box that only robots fill in
  const name = text(b.name, 200), email = text(b.email, 200);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'name and email are needed' }, 400);
  if (await tooMany(db, req, 'ask', 6, 30)) return json({ error: 'too many' }, 429);
  const list = text(b.plants, 8000).split('\n').map(l => l.replace(/^[•*·-]\s*/, '').trim().slice(0, 200)).filter(Boolean).slice(0, 100);
  // Plants that are only in the 3D design (the other three are already in the customer's list)
  const line = /3D design: .*/.exec(text(b.message, 8000))?.[0] || '';
  for (const [, n, plant, size] of line.matchAll(/(\d+) × ([^(),]+) \(([^)]*)\)/g)) if (!IN_LIST.includes(plant)) list.push(`${n} × ${plant}, ${size}`);
  const code = text(b.design, 60000), ask = {
    name, email, phone: text(b.phone, 60), want: text(b.interest, 100), buyer: text(b.buyer, 100), list,
    note: text(b.message, 4000), code: /^\[MP1[\s\S]+MP1\]$/.test(code) ? code : '',
    n: list.reduce((a, l) => a + (parseInt(l, 10) || 0), 0), done: false, from: 'website', at: new Date().toISOString(),
  };
  await put(db, 'asks/' + Date.now().toString(36) + crypto.randomUUID().slice(0, 8), JSON.stringify(ask));
  return json({ ok: true });
}

// Same sums as the Yard Book: planted ones are gone, ones on an open job are held, growing ones are not for sale
async function stock(db) {
  const { results } = await db.prepare("SELECT path, col, data FROM docs WHERE col IN ('lots', 'jobs') AND data IS NOT NULL").all(), num = v => Math.max(0, Math.round(Number(v) || 0)), used = {}, out = {};
  for (const r of results) if (r.col === 'jobs') for (const i of JSON.parse(r.data).items || []) used[i.lot] = (used[i.lot] || 0) + num(i.n);
  for (const r of results) if (r.col === 'lots') { const l = JSON.parse(r.data); if (l.sample || !/^[a-z]{2,20}$/.test(l.kind || '') || l.kind === 'other') continue; out[l.kind] = !!out[l.kind] || (l.ready !== false && num(l.qty) > (used[r.path.slice(5)] || 0)); }
  return json(out, 200, { 'cache-control': 'public, max-age=60' });
}

async function login(req, db, key) {
  const b = await body(req, 2000); if (await tooMany(db, req, 'key', 10, 15)) return json({ error: 'too many' }, 429);
  if (!b || !same(await hash(text(b.password, 500)), await hash(key))) return json({ error: 'wrong' }, 401);
  const until = String(Date.now() + WEEKS);
  return json({ ok: true }, 200, { 'set-cookie': `yard=${until}.${await sign(key, until)}; Path=/; Max-Age=${WEEKS / 1000}; HttpOnly; Secure; SameSite=Strict` });
}
const allowed = async (req, key) => { const m = /(?:^|;\s*)yard=(\d+)\.([0-9a-f]{64})(?:;|$)/.exec(req.headers.get('cookie') || ''); return !!m && +m[1] > Date.now() && same(m[2], await sign(key, m[1])); };

async function book(req, url, db) {
  if (req.method === 'GET') {
    const path = url.searchParams.get('path');
    if (path) { const r = await db.prepare('SELECT data FROM docs WHERE path = ?').bind(path).first(); return json({ data: r?.data ? JSON.parse(r.data) : null }); }
    const { results } = await db.prepare("SELECT path, data, rev FROM docs WHERE rev > ? AND col != 'shots' ORDER BY rev").bind(Number(url.searchParams.get('since')) || 0).all();
    return json({ docs: results.map(r => ({ path: r.path, rev: r.rev, data: r.data ? JSON.parse(r.data) : null })) });
  }
  if (req.method !== 'POST') return json({ error: 'not allowed' }, 405);
  const b = await body(req, 1500000), m = /^([a-z]+)\/[A-Za-z0-9_-]{1,64}$/.exec(b?.path || '');
  if (!m || !ALL.includes(m[1])) return json({ code: 'invalid_argument' }, 400);
  if (b.op === 'delete') { await db.prepare(`UPDATE docs SET data = NULL, rev = ${NEXT} WHERE path = ?`).bind(b.path).run(); return json({ ok: true }); }
  if (!b.data || typeof b.data !== 'object' || Array.isArray(b.data)) return json({ code: 'invalid_argument' }, 400);
  if (b.op === 'set') { await put(db, b.path, JSON.stringify(b.data)); return json({ ok: true }); }
  if (b.op !== 'update') return json({ code: 'invalid_argument' }, 400);
  const r = await db.prepare(`UPDATE docs SET data = json_patch(data, ?), rev = ${NEXT} WHERE path = ? AND data IS NOT NULL`).bind(JSON.stringify(b.data), b.path).run();
  return r.meta.changes ? json({ ok: true }) : json({ code: 'invalid_argument' }, 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (!p.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      // Changes are accepted only from our own pages
      if (req.method !== 'GET' && req.headers.get('origin') !== url.origin) return json({ error: 'not allowed' }, 403);
      await setup(env.DB);
      if (p === '/api/inquiries') return req.method === 'POST' ? await inquiry(req, env.DB) : json({ error: 'not allowed' }, 405);
      if (p === '/api/stock') return await stock(env.DB);
      const key = env.YARD_PASSWORD || '';
      if (key.length < 10) return json({ error: 'no password set' }, 503);
      if (p === '/api/login' && req.method === 'POST') return await login(req, env.DB, key);
      if (p === '/api/logout' && req.method === 'POST') return json({ ok: true }, 200, { 'set-cookie': 'yard=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict' });
      if (p === '/api/book') return await allowed(req, key) ? await book(req, url, env.DB) : json({ error: 'sign in' }, 401);
      return json({ error: 'not found' }, 404);
    } catch (e) { console.error(e); return json({ error: 'something went wrong' }, 500); }
  },
};
