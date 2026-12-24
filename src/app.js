(function(){
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer:coarse)').matches;

  // ---------- SETTINGS: put the real details here ----------
  const PHONE = '(805) 555-1234';                 // placeholder number
  const NURSERY_EMAIL = 'info@mckeespalms.com';   // confirm this inbox exists
  // To send inquiries silently, create a form at formspree.io and paste its
  // endpoint here. While empty, the form opens the visitor's email app.
  const FORM_ENDPOINT = '';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  $$('[data-tel]').forEach(a => { a.href = 'tel:+1' + PHONE.replace(/\D/g, ''); a.textContent = a.dataset.tel || PHONE; });
  $$('[data-mail]').forEach(a => { a.href = 'mailto:' + NURSERY_EMAIL; a.textContent = NURSERY_EMAIL; });
  $$('[data-copy]').forEach(i => { i.src = $('#' + i.dataset.copy).src; });

  // ---------- Menu ----------
  const menuBtn = $('#menuBtn'), navLinks = $('#navLinks');
  const closeMenu = () => { navLinks.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.innerHTML = '&#9776;'; };
  menuBtn.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open); menuBtn.innerHTML = open ? '&#10005;' : '&#9776;';
  });
  $$('#navLinks a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  document.addEventListener('click', e => { if (!e.target.closest('#siteHeader')) closeMenu(); });

  // ---------- Pages: one short page at a time, each with its own #link ----------
  const PAGES = { home:'Home', plants:'Plants', plan:'Plan yours', work:'Our work', story:'Our story', how:'How it works', contact:'Contact' };
  const order = Object.keys(PAGES), mainEl = $('#main'), nextPage = $('#nextPage'), mbar = $('#mbar'), siteTitle = document.title;
  let page = '';
  function show(name, moved){
    if (!PAGES[name]) name = 'home';
    page = name; closeMenu();
    $$('main > section').forEach(s => { s.hidden = s.dataset.page !== name; });
    $$('.nav-link, .foot-nav a').forEach(a => { const on = a.getAttribute('href') === '#' + name; a.classList.toggle('active', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    const nx = order[(order.indexOf(name) + 1) % order.length];
    nextPage.href = '#' + nx; $('span', nextPage).textContent = PAGES[nx]; nextPage.parentElement.classList.toggle('last', name === 'contact');
    mbar.classList.toggle('show', !['home', 'plan', 'contact'].includes(name));
    document.title = name === 'home' ? siteTitle : PAGES[name] + ' \u00B7 McKee\u2019s Palms';
    window.scrollTo(0, 0);
    if (moved){ mainEl.classList.remove('turn'); void mainEl.offsetWidth; mainEl.classList.add('turn'); mainEl.focus({ preventScroll:true }); }
  }
  const fromHash = () => location.hash.slice(1);
  const openPage = name => { if (page === name) return; if (fromHash() !== name) location.hash = name; show(name, true); };
  window.addEventListener('hashchange', () => { const h = fromHash() || 'home'; if (h === 'main'){ mainEl.focus(); return; } if (h !== page) show(h, true); });

  // ---------- Reveal ----------
  if (reduce || !('IntersectionObserver' in window)) $$('.rv').forEach(e => e.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: .1, rootMargin: '0px 0px -6% 0px' });
    $$('.rv').forEach(e => io.observe(e));
  }

  // ---------- Specimens: data ----------
  const tags = $$('.tag'), cards = $$('.col-card');
  const grid = $('#tagGrid'), emptyState = $('#emptyState'), interest = $('#interest'), message = $('#message'), nameField = $('#name');
  const seg = $$('#seg button');
  let filter = 'all';
  const FAMILY = {
    all: 'Three families, chosen and grown as individual specimens.',
    palms: 'Fan and feather palms in clumping and solitary forms, from tidy patio accents to towering crown specimens.',
    bamboo: 'Clumping and screening varieties for privacy hedges, courtyards and architectural framing.',
    cycads: 'Ancient, sculptural forms that hold their shape for decades, built for focal points.'
  };
  $('#famText').textContent = FAMILY.all;

  function setFilter(cat, scrollTo){
    filter = cat;
    seg.forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === cat));
    let n = 0;
    tags.forEach(t => {
      const show = cat === 'all' || t.dataset.category === cat;
      t.hidden = !show;
      if (show){ n++; t.classList.remove('pop'); void t.offsetWidth; if (!reduce) t.classList.add('pop'); t.classList.add('in'); }
    });
    cards.forEach(c => c.classList.toggle('active', c.dataset.category === cat));
    grid.scrollLeft = 0; $('#famText').textContent = FAMILY[cat];
    emptyState.hidden = n > 0;
    if (!n){
      $('#emptyTitle').textContent = cap(cat); $('#emptyAsk').textContent = 'Ask about ' + cat;
      $$('[data-art]').forEach(i => { i.hidden = i.dataset.art !== cat; });
    }
    if (scrollTo) openPage('plants');
  }
  seg.forEach(b => b.addEventListener('click', () => setFilter(b.dataset.filter)));
  cards.forEach(c => c.addEventListener('click', () => setFilter(c.dataset.category, true)));

  // ---------- Inquiry list: plant -> { qty, size } ----------
  const SIZES = ['Any size', 'Nursery can', 'Mid-size', 'Large, field-grown'];
  const FIELDS = ['name', 'email', 'phone', 'interest', 'buyer', 'message'];
  const store = (box, key, val) => { try { if (val === undefined) return JSON.parse(window[box].getItem(key)); window[box].setItem(key, JSON.stringify(val)); } catch (e) { return null; } };
  const selected = new Map();
  const listChip = $('#listChip'), listCount = $('#listCount'), selBox = $('#selBox'), selRows = $('#selRows'), mbarQuote = $('#mbarQuote'), toastEl = $('#toast');
  const keyCat = {}; tags.forEach(t => { keyCat[$('.tag-add', t).dataset.plant] = t.dataset.category; });
  const saveList = () => store('localStorage', 'mckee-list', [...selected]);
  const listLines = () => [...selected].map(([k, o]) => '\u2022 ' + o.qty + ' \u00D7 ' + k + ', ' + o.size.toLowerCase());

  let toastT;
  function toast(m){ toastEl.textContent = m; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2200); }

  function autosize(){ message.style.height = 'auto'; message.style.height = Math.max(96, Math.min(message.scrollHeight + 2, 320)) + 'px'; }
  message.addEventListener('input', autosize);

  function el(tag, props, ...kids){ const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; }
  function listRow(k, o){
    const qty = el('input', { type:'number', min:1, max:9999, value:o.qty, inputMode:'numeric', ariaLabel:'Quantity of ' + k });
    const set = v => { o.qty = Math.min(9999, Math.max(1, parseInt(v, 10) || 1)); qty.value = o.qty; saveList(); };
    qty.addEventListener('change', () => set(qty.value));
    const btn = (txt, label, fn, cls) => { const b = el('button', { type:'button', textContent:txt, ariaLabel:label, className:cls || '' }); b.addEventListener('click', fn); return b; };
    const size = el('select', { ariaLabel:'Size of ' + k }, ...SIZES.map(s => new Option(s, s, false, s === o.size)));
    size.addEventListener('change', () => { o.size = size.value; saveList(); });
    return el('div', { className:'sel-row' }, el('span', { className:'sel-name', textContent:k }), btn('\u00D7', 'Remove ' + k, () => toggle(k, false), 'sel-x'),
      el('div', { className:'sel-opts' }, el('div', { className:'step-qty' }, btn('\u2212', 'Fewer', () => set(o.qty - 1)), qty, btn('+', 'More', () => set(o.qty + 1))), size));
  }
  function renderList(){
    const n = selected.size;
    tags.forEach(t => {
      const b = $('.tag-add', t), on = selected.has(b.dataset.plant);
      b.setAttribute('aria-pressed', on); b.textContent = on ? 'In your list' : 'Add to list'; b.classList.toggle('on', on);
    });
    listChip.hidden = selBox.hidden = !n; listCount.textContent = n;
    mbarQuote.textContent = n ? 'Quote my list (' + n + ')' : 'Request a quote';
    selRows.replaceChildren(...[...selected].map(([k, o]) => listRow(k, o)));
    syncViewerButtons();
  }
  function toggle(key, force){
    const on = force === undefined ? !selected.has(key) : force;
    if (on === selected.has(key)) return;
    if (on) selected.set(key, { qty:1, size:SIZES[0] }); else selected.delete(key);
    const cats = new Set([...selected.keys()].map(k => keyCat[k]));
    if (cats.size === 1) interest.value = cap([...cats][0]);
    saveList(); renderList(); toast(on ? 'Added to your list' : 'Removed from your list');
  }
  $$('.tag-add').forEach(b => b.addEventListener('click', () => toggle(b.dataset.plant)));
  listChip.addEventListener('click', goContact);

  function goContact(){
    openPage('contact'); autosize();
    if (!coarse) nameField.focus({ preventScroll:true });
  }
  $$('.tag-ask').forEach(b => b.addEventListener('click', () => { toggle(b.dataset.plant, true); goContact(); }));
  $('#emptyAsk').addEventListener('click', () => { interest.value = cap(filter); goContact(); });
  $$('.goto-contact').forEach(a => a.addEventListener('click', e => { e.preventDefault(); closeMenu(); if (a.dataset.buyer) $('#buyer').value = a.dataset.buyer; goContact(); }));

  // ---------- Specimen viewer ----------
  const viewer = $('#viewer');
  let vItems = [], vIdx = 0, vOpener = null;
  function fillViewer(i){
    vIdx = (i + vItems.length) % vItems.length;
    const t = vItems[vIdx], img = $('img', t);
    $('#vImg').src = img.src; $('#vImg').alt = img.alt;
    $('#vTitle').textContent = $('h3', t).textContent; $('#vCommon').textContent = $('.common', t).textContent;
    $('#vDesc').textContent = $('.desc', t).textContent; $('#vSpecs').innerHTML = $('.specs', t).innerHTML;
    $('#vCount').textContent = $('.tag-id', t).textContent + ' \u00B7 ' + (vIdx + 1) + ' of ' + vItems.length;
    viewer.dataset.plant = $('.tag-add', t).dataset.plant; viewer.classList.toggle('single', vItems.length < 2);
    syncViewerButtons();
  }
  function syncViewerButtons(){
    const k = viewer.dataset.plant, on = k && selected.has(k);
    const b = $('#vAdd'); b.textContent = on ? 'In your list \u2713' : 'Add to inquiry list'; b.classList.toggle('ghost', !!on);
  }
  function openViewer(tag, opener){
    vItems = tags.filter(t => !t.hidden); vOpener = opener;
    fillViewer(vItems.indexOf(tag));
    viewer.classList.add('open'); viewer.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    $('#vClose').focus();
  }
  function closeViewer(){
    viewer.classList.remove('open'); viewer.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
    if (vOpener) vOpener.focus();
  }
  $$('.tag .plate').forEach(p => {
    const t = p.closest('.tag');
    p.addEventListener('click', () => openViewer(t, p));
    p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); openViewer(t, p); } });
  });
  $$('.tag h3').forEach(h => { h.style.cursor = 'pointer'; h.addEventListener('click', () => openViewer(h.closest('.tag'), $('.plate', h.closest('.tag')))); });
  $('#vClose').addEventListener('click', closeViewer);
  $('#vPrev').addEventListener('click', () => fillViewer(vIdx - 1));
  $('#vNext').addEventListener('click', () => fillViewer(vIdx + 1));
  $('#vAdd').addEventListener('click', () => toggle(viewer.dataset.plant));
  $('#vAsk').addEventListener('click', () => { toggle(viewer.dataset.plant, true); closeViewer(); goContact(); });
  viewer.addEventListener('click', e => { if (e.target === viewer) closeViewer(); });
  document.addEventListener('keydown', e => {
    if (!viewer.classList.contains('open')) return;
    if (e.key === 'Escape') closeViewer();
    if (e.key === 'ArrowLeft' && vItems.length > 1) fillViewer(vIdx - 1);
    if (e.key === 'ArrowRight' && vItems.length > 1) fillViewer(vIdx + 1);
    if (e.key === 'Tab'){
      const f = $$('button', viewer).filter(b => b.offsetParent !== null), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a){ e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z){ e.preventDefault(); a.focus(); }
    }
  });
  let tx = null, ty = 0;
  viewer.addEventListener('touchstart', e => { tx = e.changedTouches[0].clientX; ty = e.changedTouches[0].clientY; }, { passive:true });
  viewer.addEventListener('touchend', e => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(e.changedTouches[0].clientY - ty) && vItems.length > 1) fillViewer(vIdx + (dx < 0 ? 1 : -1)); tx = null; }, { passive:true });

  // ---------- Our Story ----------
  const tabs = $$('.tab'), panels = $$('.panel'), arts = $$('.engrave .art'), capEl = $('#plateCaption');
  const caps = ['A Highland glen at dusk. An illustration.', 'Etched in the manner of the book\u2019s plates. An illustration.', 'Dusk over Southern California. An illustration.'];
  function runCounters(p){
    $$('[data-count]', p).forEach(el => {
      const target = +el.dataset.count; if (reduce){ el.textContent = target; return; }
      const t0 = performance.now();
      (function tick(now){ const k = Math.min((now - t0) / 1000, 1); el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); })(t0);
    });
  }
  function selectTab(i, focus){
    tabs.forEach((t, n) => { t.setAttribute('aria-selected', n === i); t.tabIndex = n === i ? 0 : -1; });
    panels.forEach((p, n) => p.hidden = n !== i);
    arts.forEach((a, n) => a.classList.toggle('on', n === i));
    capEl.textContent = caps[i]; runCounters(panels[i]); if (focus) tabs[i].focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(i));
    t.addEventListener('keydown', e => {
      let n = null;
      if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') n = (i + tabs.length - 1) % tabs.length;
      if (n !== null){ e.preventDefault(); selectTab(n, true); }
    });
  });
  const nameDisplay = $('#nameDisplay');
  $$('.chip').forEach(c => c.addEventListener('click', () => {
    $$('.chip').forEach(x => x.setAttribute('aria-pressed', x === c));
    nameDisplay.textContent = c.textContent; nameDisplay.classList.remove('swap'); void nameDisplay.offsetWidth; nameDisplay.classList.add('swap');
  }));

  // ---------- Quote form ----------
  const status = $('#formStatus');
  const setStatus = (m, err) => { status.innerHTML = m; status.classList.toggle('error', !!err); };
  $('#quoteForm').addEventListener('submit', async function(e){
    e.preventDefault();
    if ($('#gotcha').value) return;
    const buyer = $('#buyer').value, list = listLines();
    const name = nameField.value.trim(), email = $('#email').value.trim(), phone = $('#phone').value.trim(), kind = interest.value;
    const msg = message.value.trim();
    if (!name || !email){ setStatus('Please add your name and email so we can reply.', true); (name ? $('#email') : nameField).focus(); return; }
    const subject = 'Quote Request: ' + kind + ' \u2014 ' + name;
    const body = 'Name: ' + name + '\nEmail: ' + email + '\nPhone: ' + (phone || 'Not provided') + '\nInterested in: ' + kind + (buyer ? '\nBuying as: ' + buyer : '') + (list.length ? '\n\nPlants:\n' + list.join('\n') : '') + '\n\n' + (msg || 'No additional details provided.');
    const mailto = 'mailto:' + NURSERY_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    if (!FORM_ENDPOINT){
      setStatus('Opening your email app\u2026'); window.location.href = mailto;
      setTimeout(() => {
        setStatus('If nothing opened, copy your inquiry and email it to <a href="mailto:' + NURSERY_EMAIL + '">' + NURSERY_EMAIL + '</a>.<br>');
        const c = el('button', { type:'button', className:'copy-btn', textContent:'Copy inquiry' });
        c.addEventListener('click', async () => { try { await navigator.clipboard.writeText(body); c.textContent = 'Copied'; } catch (e) { c.textContent = 'Copying is blocked in this browser'; } });
        status.append(c);
      }, 1200);
      return;
    }
    const btn = this.querySelector('.submit-btn'), label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Sending\u2026'; setStatus('');
    try {
      const r = await fetch(FORM_ENDPOINT, { method:'POST', headers:{ 'Content-Type':'application/json', 'Accept':'application/json' }, body: JSON.stringify({ name, email, phone, interest: kind, buyer, plants: list.join('\n'), message: msg, _subject: subject }) });
      if (!r.ok) throw new Error('failed');
      this.reset(); selected.clear(); saveList(); store('sessionStorage', 'mckee-draft', {}); renderList(); setStatus('Thank you \u2014 your inquiry has been sent.');
    } catch (err) { setStatus('That didn\u2019t go through. Please <a href="' + mailto + '">send it by email</a> instead.', true); }
    finally { btn.disabled = false; btn.textContent = label; }
  });

  // ---------- Planner: four questions that light up a palm ----------
  const STEPS = [
    { tag:'The site', q:'Where will it', em:'take root?', help:'This tells us how much room it has, and who will be walking past it.', opts:['Home garden', 'Restaurant or hotel', 'Pool or courtyard', 'Street or commercial site', 'Nursery stock'] },
    { tag:'The job', q:'What should it', em:'do for the space?', help:'Pick the one that matters most.', opts:['Be the focal point', 'Screen for privacy', 'Fill a patio corner', 'Line a walk or drive'] },
    { tag:'The size', q:'How big on', em:'the first day?', help:'Smaller plants leave room to grow. Larger ones finish the space right away.', opts:['Nursery can', 'Mid-size', 'Large, field-grown', 'Not sure yet'] },
    { tag:'The picture', q:'What do you', em:'see there?', help:'Colors, sun, quantities, dates. Rough notes are fine, or skip this one.', text:'A blue wall, afternoon sun, six plants, opening in May\u2026' }
  ];
  const START = {
    'Be the focal point': { h:'a Bismarck palm.', look:'bismarck', p:'A full, silvery crown that becomes the focal point of a planting. Give it room: it can reach 60 feet.', key:'Bismarckia nobilis (Bismarck Palm)', kind:'Palms' },
    'Screen for privacy': { h:'bamboo.', look:'bamboo', p:'Clumping and screening varieties suit privacy hedges and courtyards. Ask us what is available now.', kind:'Bamboo' },
    'Fill a patio corner': { h:'a Mediterranean fan palm.', look:'medfan', p:'A slow, hardy grower that fills out into a full clump.', key:'Chamaerops humilis (Mediterranean Fan Palm)', kind:'Palms' },
    'Line a walk or drive': { h:'matched palms.', look:'feather', p:'Tell us how many you need and how far apart, and ask what is available as a set.', kind:'Palms' }
  };
  const ask = $('#planAsk'), dots = $$('#planDots i');
  let plan = store('sessionStorage', 'mckee-plan') || { step:-1, a:[] };
  if (!Array.isArray(plan.a) || !(plan.step >= -1 && plan.step <= 4)) plan = { step:-1, a:[] };
  const picked = () => START[plan.a[1]] || START['Be the focal point'];
  function sendPlan(){
    const seen = home3d.look(), pick = Object.values(START).find(s => s.look === seen) || picked();
    if (pick.key) toggle(pick.key, true);
    const o = pick.key && selected.get(pick.key); if (o && SIZES.includes(plan.a[2])){ o.size = plan.a[2]; saveList(); renderList(); }
    interest.value = pick.kind;
    const brief = 'Site: ' + plan.a[0] + '\nPurpose: ' + plan.a[1] + '\nSize: ' + plan.a[2] + (home3d.spots() ? '\nTree spots: ' + home3d.spots() : '') + ((plan.a[3] || '').trim() ? '\nNotes: ' + plan.a[3].trim() : '');
    const rest = message.value.replace(/Site: .*\nPurpose: .*\nSize: .*(\nTree spots: .*)?(\nNotes: [\s\S]*)?$/, '').trim();
    message.value = (rest ? rest + '\n\n' : '') + brief; message.dispatchEvent(new Event('input', { bubbles:true })); goContact();
  }
  function go(step, focus){
    home3d.leave();
    plan.step = step; store('sessionStorage', 'mckee-plan', plan);
    dots.forEach((d, i) => d.classList.toggle('on', i < step)); light.kick();
    if (step < 0){ home3d.enter(focus); return; }
    const s = STEPS[step], btn = (cls, txt, fn) => { const b = el('button', { type:'button', className:cls, textContent:txt }); b.addEventListener('click', fn); return b; };
    const back = btn('plan-back', step === 4 ? 'Start over' : 'Back', () => { if (step === 4){ plan.a = []; home3d.reset(); } go(step === 4 ? -1 : step - 1, true); });
    const head = (a, b) => el('h2', { tabIndex:-1 }, a + ' ', el('em', { textContent:b }));
    const tag = txt => el('div', { className:'plan-tag', textContent:txt });
    let kids;
    if (s && s.opts) kids = [tag((step + 1) + ' of 4 \u00B7 ' + s.tag), head(s.q, s.em), el('p', { textContent:s.help }),
      el('div', { className:'plan-opts' }, ...s.opts.map(o => { const b = btn('', o, () => { plan.a[step] = o; go(step + 1, true); }); b.setAttribute('aria-pressed', plan.a[step] === o); return b; }))];
    else if (s){
      const ta = el('textarea', { id:'planNote', placeholder:s.text, value:plan.a[3] || '', ariaLabel:s.q + ' ' + s.em });
      ta.addEventListener('input', () => { plan.a[3] = ta.value; store('sessionStorage', 'mckee-plan', plan); });
      kids = [tag('4 of 4 \u00B7 ' + s.tag), head(s.q, s.em), el('p', { textContent:s.help }), ta, btn('btn', 'Light the palm', () => go(4, true))];
    } else {
      const pick = picked();
      kids = [tag('Your starting point'), head('We\u2019d start with', pick.h), el('p', { textContent:pick.p }),
        el('div', { className:'pair' }, btn('btn', 'Show me in 3D', () => home3d.tryOn(pick.look)), btn('btn line', 'Send this with my quote', sendPlan)),
        el('dl', {}, ...['Site', 'Job', 'Size', 'Notes'].flatMap((n, i) => (plan.a[i] || '').trim() ? [el('dt', { textContent:n }), el('dd', { textContent:plan.a[i] })] : []))];
    }
    ask.replaceChildren(...kids, back);
    ask.classList.remove('rise'); void ask.offsetWidth; ask.classList.add('rise');
    if (focus) $('h2', ask).focus({ preventScroll:true });
  }

  // The palm itself: about 3,000 points, drawn only while on screen
  const light = (() => {
    const cv = $('#palmLight'), cx = cv.getContext('2d'), pts = [], on = [0, 0, 0, 0], RGB = ['#c4ab72', '#e3bd7c', '#74b894', '#f3e2a4'];
    let seed = 9, W = 0, H = 0, U = 1, raf = 0, seen = false, form = reduce ? 1 : 0, last = 0, mx = -1e4, my = -1e4;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const add = (x, y, g, s) => pts.push({ x, y, g, s, p:rnd() * 6.3, sx:rnd() * 160 - 80, sy:rnd() * 140 - 70, sway:Math.max(0, 80 - y) / 80 });
    for (let i = 0; i < 420; i++){ const a = rnd() * 6.3, d = Math.sqrt(rnd()); add(50 + Math.cos(a) * d * 34, 94 + Math.sin(a) * d * 3.6, 0, .8); }
    for (let i = 0; i < 560; i++){ const t = rnd(), w = 1.5 + t * 1.9, ring = Math.round(t * 22) / 22; add(50 + Math.sin(t * 3) * 1.6 + (rnd() * 2 - 1) * w, 38 + (rnd() < .6 ? ring : t) * 56, 1, 1); }
    [-38, -20, -3, 13, 30, 48, 66, 82, 99, 116, 133, 150, 167, 183, 200, 218].forEach(d => {
      const a = d * Math.PI / 180, L = 36 + rnd() * 6, ux = Math.cos(a), uy = -Math.sin(a), ex = 50 + ux * L, ey = 38 + uy * L * .62 + 9 + 9 * Math.abs(ux), qx = 50 + ux * L * .5, qy = 38 + uy * L * .85 - 7;
      const g = d < 25 || d > 155 ? 2 : 3;
      for (let i = 0; i < 190; i++){
        const t = Math.pow(rnd(), .8), k = 1 - t, x = k * k * 50 + 2 * k * t * qx + t * t * ex, y = k * k * 38 + 2 * k * t * qy + t * t * ey;
        const spine = i % 4 === 0, leaf = spine ? 0 : rnd() * 8.5 * Math.sin(Math.PI * Math.min(1, .1 + t * .86));
        add(x + (ux * .55 + (i % 2 ? 1 : -1) * .75 * uy * uy) * leaf + (rnd() - .5) * .5, y + leaf * .9 + (rnd() - .5) * .5, g, spine ? 1.1 : .8);
      }
    });
    const stars = Array.from({ length:70 }, () => [rnd(), rnd(), .4 + rnd() * .9, rnd() * 6.3]);
    function size(){ const b = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = b.width; H = b.height; if (!W) return; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); U = Math.min(W / 92, H / 102); if (!raf) draw(last); }
    function draw(now){
      const t = now / 1000, ox = W / 2 - 50 * U, oy = H / 2 - 51 * U, e = 1 - Math.pow(1 - form, 3);
      cx.clearRect(0, 0, W, H); cx.fillStyle = '#dfe6ff';
      for (const s of stars){ cx.globalAlpha = .25 + .2 * Math.sin(t + s[3]); cx.fillRect(s[0] * W, s[1] * H, s[2] * 1.4, s[2] * 1.4); }
      for (let g = 0; g < 4; g++){
        const lit = on[g];
        for (let pass = lit > .01 ? 1 : 0; pass >= 0; pass--){
          cx.fillStyle = pass ? RGB[g] : '#9fb2e2';
          for (const p of pts){
            if (p.g !== g) continue;
            let x = ox + (p.x + p.sx * (1 - e) + Math.sin(t * .7 + p.y * .05) * p.sway * .9) * U, y = oy + (p.y + p.sy * (1 - e)) * U;
            const dx = x - mx, dy = y - my, q = dx * dx + dy * dy; if (q < 3600){ const f = (1 - q / 3600) * 9 / (Math.sqrt(q) + 1); x += dx * f; y += dy * f; }
            const tw = .72 + .28 * Math.sin(t * 1.8 + p.p), r = p.s * (pass ? 1.9 : 1.35) * Math.max(.8, U / 5);
            cx.globalAlpha = (pass ? lit * tw : (1 - lit) * tw * .55) * (.3 + .7 * e); cx.fillRect(x - r / 2, y - r / 2, r, r);
          }
        }
      }
      cx.globalAlpha = 1;
    }
    function frame(now){
      const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      if (form < 1) form = Math.min(1, form + dt / 1.8);
      on.forEach((v, g) => { const to = g < plan.step ? 1 : 0; on[g] = v + (to - v) * Math.min(1, dt * 2.6); });
      draw(now); raf = seen && !document.hidden ? requestAnimationFrame(frame) : 0;
    }
    const kick = () => { if (reduce){ on.forEach((_, g) => { on[g] = g < plan.step ? 1 : 0; }); draw(0); } else if (seen && !raf){ last = performance.now(); raf = requestAnimationFrame(frame); } };
    new IntersectionObserver(es => { seen = es[0].isIntersecting; kick(); }, { rootMargin:'80px' }).observe(cv);
    new ResizeObserver(size).observe(cv);
    document.addEventListener('visibilitychange', kick);
    if (!coarse){ cv.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; }); cv.addEventListener('pointerleave', () => { mx = my = -1e4; }); }
    return { kick };
  })();
/*HOME3D*/
  go(plan.step);

  // ---------- Remember the list between visits, and a half-typed form in this tab ----------
  (store('localStorage', 'mckee-list') || []).forEach(([k, o]) => { if (keyCat[k] && o) selected.set(k, { qty:+o.qty || 1, size:SIZES.includes(o.size) ? o.size : SIZES[0] }); });
  const draft = store('sessionStorage', 'mckee-draft') || {};
  FIELDS.forEach(f => { if (draft[f]) $('#' + f).value = draft[f]; });
  $('#quoteForm').addEventListener('input', () => store('sessionStorage', 'mckee-draft', Object.fromEntries(FIELDS.map(f => [f, $('#' + f).value]))));
  renderList(); show(fromHash() === 'main' ? 'home' : fromHash()); autosize();
})();
