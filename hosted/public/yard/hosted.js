'use strict';
/* Connects the Yard Book to the website's own database. book.js keeps working as it always has: this file gives it the same kind of "db" it had before. */
(() => {
  const docs = new Map(), subs = []; let rev = 0, loaded = false, asking = false;
  const call = async (url, opt) => { const r = await fetch(url, opt), b = await r.json().catch(() => ({})); if (r.status === 401 || r.status === 503) { door(r.status); throw { code: 'signed_out' }; } if (!r.ok) throw { code: b.code || 'unavailable' }; return b; };
  const post = b => call('/api/book', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  const snap = (id, d) => ({ id, exists: !!d, data: () => d });
  const tell = only => { for (const [c, cb] of subs) if (!only || only.has(c)) cb({ docs: [...docs].filter(([p]) => p.startsWith(c + '/')).map(([p, d]) => snap(p.slice(c.length + 1), d)), metadata: { fromCache: false } }); };
  let busy = false, again = false;
  const pull = async () => { if (asking) return; if (busy) { again = true; return; } busy = true; try { const { docs: L } = await call('/api/book?since=' + rev), hit = new Set(); for (const d of L) { rev = Math.max(rev, d.rev); hit.add(d.path.split('/')[0]); if (d.data) docs.set(d.path, d.data); else docs.delete(d.path); } if (!loaded) { loaded = true; tell(); } else if (hit.size) tell(hit); } catch (e) { if (e?.code !== 'signed_out') console.error(e); } finally { busy = false; if (again) { again = false; pull(); } } };
  /* A change made here shows at once, and an older answer still on its way cannot undo it */
  const mine = (path, d) => { if (path.startsWith('shots/')) return; if (d) docs.set(path, d); else docs.delete(path); };
  const db = {
    doc: path => ({ set: async data => { await post({ path, op: 'set', data }); mine(path, data); pull(); }, update: async data => { await post({ path, op: 'update', data }); if (docs.has(path)) mine(path, { ...docs.get(path), ...data }); pull(); }, delete: async () => { await post({ path, op: 'delete' }); mine(path); pull(); }, get: async () => snap(path.split('/')[1], (await call('/api/book?path=' + encodeURIComponent(path))).data) }),
    collection: c => ({ onSnapshot: cb => { subs.push([c, cb]); if (loaded) tell(new Set([c])); } }),
  };
  /* The password page */
  const door = status => { if (asking) return; asking = true; const d = document.createElement('dialog'); d.className = 'door'; d.setAttribute('aria-labelledby', 'doorT');
    d.innerHTML = `<form><h1 id="doorT">Yard Book</h1>${status === 503 ? '<p>The password has not been set up yet.</p>' : '<label class="f">Password<input id="pw" type="password" autocomplete="current-password" required></label><p id="pwE" role="alert"></p><button class="btn save">Open the book</button>'}</form>`;
    d.addEventListener('cancel', e => e.preventDefault()); document.body.append(d); d.showModal(); const f = d.querySelector('form');
    f.onsubmit = async e => { e.preventDefault(); const E = d.querySelector('#pwE'); E.textContent = ''; try { const r = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: d.querySelector('#pw').value }) }); if (r.ok) { d.remove(); asking = false; pull(); return; } E.textContent = r.status === 429 ? 'Too many tries. Wait 15 minutes, then try again.' : 'That is not the password.'; } catch { E.textContent = 'No signal. Try again in a moment.'; } }; };
  window.claude = { use: async n => n === 'db' ? db : null };
  pull(); setInterval(() => { if (!document.hidden) pull(); }, 15000); document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
})();
