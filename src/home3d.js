  // ---------- Your home in 3D: one photo in, a model of only what the photo shows ----------
  const home3d = (() => {
    const box = $('#homeView'), cv = $('#homeCanvas'), flat = $('#homeFlat'), pinBox = $('#homePins'), palm = $('#palmLight');
    let photo = null, worker = null, job = null, model = null, pins = [], raf = 0, yaw = 0, pitch = 0, tYaw = 0, tPitch = 0, zoom = 1, touched = false, born = 0, tipTimer = 0, run = 0, trying = '', tall = .34;
    const LONG = 1.1;                       // width of view: about 58 degrees along the long side
    const fit = () => { const b = box.getBoundingClientRect(), k = Math.min(b.width / photo.width, b.height / photo.height); return { W:b.width, H:b.height, w:photo.width * k, h:photo.height * k }; };

    // --- waiting: the ground first, then the real photo rising from the bottom, dimmed until it is finished
    const GROUND = .2;
    function drawWait(){
      const d = Math.min(devicePixelRatio || 1, 2), f = fit(); if (!f.W) return;
      const W = Math.round(f.W * d), H = Math.round(f.H * d); if (flat.width !== W || flat.height !== H){ flat.width = W; flat.height = H; }
      const x = flat.getContext('2d'), ox = (f.W - f.w) / 2, oy = (f.H - f.h) / 2, s = job.shown, up = s < .3 ? GROUND : GROUND + (1 - GROUND) * Math.min(1, (s - .3) / .66), edge = f.h * (1 - up), soft = up < 1 ? f.h * .07 : 0;
      x.setTransform(d, 0, 0, d, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, f.W, f.H);
      x.globalAlpha = Math.min(1, s / .06); x.imageSmoothingQuality = 'high'; x.drawImage(photo, ox, oy, f.w, f.h); x.globalAlpha = 1;
      if (soft){ const g = x.createLinearGradient(0, oy + edge - soft, 0, oy + edge + soft); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, f.W, oy + edge + soft); x.globalCompositeOperation = 'source-over'; }
      x.fillStyle = 'rgba(8,14,32,.42)'; x.fillRect(ox, oy, f.w, f.h);
      x.strokeStyle = 'rgba(196,171,114,.4)'; x.lineWidth = 1; x.strokeRect(ox + .5, oy + .5, f.w - 1, f.h - 1);
      box.style.setProperty('--pw', f.w + 'px'); box.style.setProperty('--pb', oy + 'px');
    }

    // --- the model
    let gl = null, U = null, tex = null, count = 0, vao = null;
    function glStart(){
      gl = cv.getContext('webgl2', { antialias:true, alpha:true }); if (!gl) return false;
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
in vec3 p; in vec2 t; uniform vec4 r; uniform vec3 s; out vec2 uv;
void main(){ uv=t; vec3 q=vec3(p.xy,p.z+s.z); q=vec3(q.x*r.x+q.z*r.y,q.y,-q.x*r.y+q.z*r.x); q=vec3(q.x,q.y*r.z-q.z*r.w,q.y*r.w+q.z*r.z); q.z-=s.z; float w=-q.z;
gl_Position=vec4(q.x*s.x,q.y*s.y,((w-.2)/14.*2.-1.)*w,w); }`));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D m; out vec4 c; void main(){ c=vec4(texture(m,uv).rgb,1.); }`));
      gl.bindAttribLocation(pr, 0, 'p'); gl.bindAttribLocation(pr, 1, 't'); gl.linkProgram(pr); gl.useProgram(pr);
      U = { r:gl.getUniformLocation(pr, 'r'), s:gl.getUniformLocation(pr, 's') }; gl.enable(gl.DEPTH_TEST);
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = pal = pvao = vao = tex = null; pcount = 0; });
      cv.addEventListener('webglcontextrestored', () => { if (model && glStart()){ mesh(); plantAll(); } kick(); });
      return true;
    }
    const spot = (u, v) => { const m = model, z = m.z[Math.min(m.h - 1, Math.max(0, Math.floor(v * m.h))) * m.w + Math.min(m.w - 1, Math.max(0, Math.floor(u * m.w)))]; return [(u - .5) * m.X * z, (.5 - v) * m.Y * z, -z]; };
    function build(w, h, d){
      const s = Float32Array.from(d).sort(), lo = s[s.length * .01 | 0], hi = s[s.length * .995 | 0], z = new Float32Array(w * h), L = Math.max(w, h);
      for (let i = 0; i < z.length; i++) z[i] = 1 / (.24 + .76 * Math.min(1, Math.max(0, (d[i] - lo) / (hi - lo || 1))));
      // Crisp edges: a point caught halfway between a near thing and what is behind it joins the closer of the two.
      for (let pass = 0; pass < 2; pass++){
        const s0 = z.slice(), R = Math.max(1, Math.round(L / 300));
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++){
          let a = 1e9, b = 0; for (let y = -R; y <= R; y++){ const o = Math.min(h - 1, Math.max(0, j + y)) * w; for (let x = -R; x <= R; x++){ const v = s0[o + Math.min(w - 1, Math.max(0, i + x))]; if (v < a) a = v; if (v > b) b = v; } }
          if (b / a > 1.12){ const v = s0[j * w + i]; z[j * w + i] = v * v < a * b ? Math.min(v, a * 1.03) : Math.max(v, b * .97); }
        }
      }
      const mid = Float32Array.from(z).sort()[z.length * .35 | 0];
      model = { w, h, z, X:LONG * w / L, Y:LONG * h / L, piv:mid };
    }
    function mesh(){
      const { w, h, z, X, Y } = model, pos = [], uv = [], n = w * h, P = new Float32Array(n * 3), T = new Float32Array(n * 2), I = [];
      for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o++){ const u = i / (w - 1), v = j / (h - 1); P[o * 3] = (u - .5) * X * z[o]; P[o * 3 + 1] = (.5 - v) * Y * z[o]; P[o * 3 + 2] = -z[o]; T[o * 2] = u; T[o * 2 + 1] = v; }
      // Where one thing stands in front of another, the surface is cut instead of stretched between them.
      for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++){
        const a = j * w + i, q = [a, a + 1, a + w, a + w + 1], zs = q.map(k => z[k]), far = Math.max(...zs);
        if (far / Math.min(...zs) < 1.07) I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
        else { const b = n + pos.length / 3; q.forEach(k => { const u = T[k * 2], v = T[k * 2 + 1]; pos.push((u - .5) * X * far, (.5 - v) * Y * far, -far); uv.push(u, v); }); I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
      }
      const AP = new Float32Array(P.length + pos.length), AT = new Float32Array(T.length + uv.length); AP.set(P); AP.set(pos, P.length); AT.set(T); AT.set(uv, T.length);
      if (vao) gl.deleteVertexArray(vao); vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      const buf = (t, a) => { gl.bindBuffer(t, gl.createBuffer()); gl.bufferData(t, a, gl.STATIC_DRAW); };
      buf(gl.ARRAY_BUFFER, AP); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      buf(gl.ARRAY_BUFFER, AT); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
      buf(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I)); count = I.length;
      if (tex) gl.deleteTexture(tex); tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
/*PLANTS3D*/
/*SIM3D*/
    function view(){ const f = fit(); return { f, r:[Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)], sx:2 * f.w / f.W / model.X * zoom, sy:2 * f.h / f.H / model.Y * zoom }; }
    function project([x, y, z], V){
      z += model.piv; const [a, b, c, d] = V.r, x1 = x * a + z * b, z1 = -x * b + z * a, y2 = y * c - z1 * d, w = model.piv - (y * d + z1 * c);
      return [(x1 * V.sx / w + 1) * V.f.W / 2, (1 - y2 * V.sy / w) * V.f.H / 2];
    }
    function draw3d(){
      const V = view(), d = Math.min(devicePixelRatio || 1, 2), W = Math.round(V.f.W * d), H = Math.round(V.f.H * d); if (!W || !gl) return;
      if (cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; }
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform4f(U.r, ...V.r); gl.uniform3f(U.s, V.sx, V.sy, model.piv);
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
      if (pcount){ gl.bindTexture(gl.TEXTURE_2D, pal); gl.bindVertexArray(pvao); gl.drawArrays(gl.TRIANGLES, 0, pcount); }
    }
    function placePins(){
      const V = model ? view() : null, f = fit();
      pins.forEach(p => { const [x, y] = V ? project(spot(p.u, p.v), V) : [(f.W - f.w) / 2 + p.u * f.w, (f.H - f.h) / 2 + p.v * f.h]; p.b.style.transform = `translate(${x}px,${y}px)`; });
    }
    function frame(now){
      raf = 0; if (!photo || box.hidden || page !== 'plan' || document.hidden) return;
      if (job){ job.shown += (Math.min(job.at + job.creep(now), .99) - job.shown) * .06; drawWait(); meter(); }
      if (model){ if (!touched && !reduce){ const t = (now - born) / 1000; tYaw = Math.sin(t * .7) * .085; tPitch = Math.sin(t * .45) * .03; } yaw += (tYaw - yaw) * .12; pitch += (tPitch - pitch) * .12; draw3d(); }
      placePins(); raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    // --- looking around and marking spots
    const clamp = (v, m) => Math.max(-m, Math.min(m, v));
    let down = null;
    box.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; down = { x:e.clientX, y:e.clientY, a:tYaw, b:tPitch, far:false }; });
    window.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) > 7) down.far = true; if (model && down.far){ touched = true; tYaw = clamp(down.a + dx * .0016, .17); tPitch = clamp(down.b + dy * .001, .1); } });
    window.addEventListener('pointerup', e => { const d = down; down = null; if (d && !d.far) mark(e.clientX, e.clientY); });
    window.addEventListener('pointercancel', () => { down = null; });
    box.addEventListener('keydown', e => { const k = { ArrowLeft:[-.05, 0], ArrowRight:[.05, 0], ArrowUp:[0, -.03], ArrowDown:[0, .03] }[e.key]; if (!k || !model) return; e.preventDefault(); touched = true; tYaw = clamp(tYaw + k[0], .17); tPitch = clamp(tPitch + k[1], .1); });
    $$('[data-zoom]', box).forEach(b => b.addEventListener('click', () => { zoom = Math.max(1, Math.min(3, zoom * (+b.dataset.zoom))); }));
    function mark(cx, cy){
      if (!photo || pins.length >= 12) return;
      const b = box.getBoundingClientRect(), x = cx - b.left, y = cy - b.top, f = fit(); let u = (x - (f.W - f.w) / 2) / f.w, v = (y - (f.H - f.h) / 2) / f.h;
      if (model){ const V = view(), n = 90; let best = 400; u = -1; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++){ const q = project(spot(i / n, j / n), V), s = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (s < best){ best = s; u = i / n; v = j / n; } } }
      if (u < 0 || u > 1 || v < 0 || v > 1) return;
      pin(u, v);
    }
    function pin(u, v){
      const p = { u, v, b:el('button', { type:'button' }) };
      p.b.addEventListener('click', () => { pins = pins.filter(q => q !== p); p.b.remove(); number(); });
      pins.push(p); pinBox.append(p.b); number(); placePins();
    }
    function number(){
      plantAll();
      pins.forEach((p, i) => { p.b.textContent = i + 1; p.b.ariaLabel = 'Remove tree spot ' + (i + 1); });
      const s = $('#spotCount'); if (s) s.textContent = pins.length ? pins.length + (pins.length === 1 ? ' spot' : ' spots') + ' marked. Tap a number to remove it.' : trying ? 'Tap the ground to stand a plant there.' : 'Tap the picture wherever you would like a tree.';
    }
    const where = () => pins.map(p => (p.v > .72 ? 'front ' : p.v < .45 ? 'back ' : 'middle ') + (p.u < .34 ? 'left' : p.u > .66 ? 'right' : 'center')).join(', ');

    // --- words beside the picture
    const TIPS = ['Where will the trees go? Tap the picture to mark each spot.', 'Which windows would you like shaded in the afternoon?', 'Is there a view, or a neighbor, you would like to screen?', 'What should people see first when they pull up?', 'Keep big crowns clear of roofs and power lines. Where is there open sky?', 'Is there a path, drive or pool edge you would like to line?'];
    const tag = t => el('div', { className:'plan-tag', textContent:t }), head = (a, b) => el('h2', { tabIndex:-1 }, a + ' ', el('em', { textContent:b }));
    const btn = (cls, t, fn) => { const b = el('button', { type:'button', className:cls, textContent:t }); b.addEventListener('click', fn); return b; };
    const say = (kids, focus) => { ask.replaceChildren(...kids); ask.classList.remove('rise'); void ask.offsetWidth; ask.classList.add('rise'); if (focus){ $('h2', ask).focus({ preventScroll:true }); if (innerWidth <= 900) window.scrollTo(0, 0); } };
    const handoff = line => { message.value = (message.value.replace(/^Please have .* plan my (yard|space)\..*\n*/m, '').trim() + '\n\n' + line + (pins.length ? ' Tree spots I marked: ' + where() + '.' : '') + ' I can send a photo.').trim(); message.dispatchEvent(new Event('input', { bubbles:true })); goContact(); };
    const helpers = () => el('div', { className:'helpers' }, el('p', { textContent:'Rather not plan it yourself?' }),
      btn('', 'Have our AI landscaper do it', () => handoff('Please have your AI landscaper plan my yard.')), btn('', 'Have our team do it for you', () => handoff('Please have your team plan my yard.')));
    const file = el('input', { type:'file', accept:'image/*', hidden:true, id:'homePhoto' });
    file.addEventListener('change', () => { if (file.files[0]){ sim.hide(); open(file.files[0]); } file.value = ''; });

    document.body.append(file); const pickPhoto = () => file.click();
    function intro(focus, err){
      say([tag(trying ? 'Try it on your place' : 'Start with your place'), trying ? head('Now add', 'your photo.') : head('See your home', 'in 3D.'), el('p', { textContent:(trying ? 'We will stand the plant in it. ' : '') + 'Add a photo of your house, yard or business. We build a 3D model from what the photo shows and nothing else. Your photo stays on your device.' }),
        ...(err ? [el('p', { className:'plan-err', role:'alert', textContent:err })] : []), btn('btn', 'Choose a photo', pickPhoto), trying ? btn('plan-back', 'Back to the simulator', () => sim.show(trying)) : btn('plan-back', 'Skip the photo and answer four questions', () => go(0, true))], focus);
    }
    function waiting(){
      const tip = el('p', { className:'tip', textContent:TIPS[0] }); let i = 0;
      clearInterval(tipTimer); tipTimer = setInterval(() => { tip.textContent = TIPS[i = (i + 1) % TIPS.length]; }, 6500);
      say([tag('Building your 3D model'), head('Hang on a second while we', 'build your place.'),
        el('p', { textContent:'We take five passes over every photo, so the details come through. It starts with the ground and builds up from there.' }),
        el('div', { className:'think' }, el('b', { textContent:'While you wait' }), tip, el('p', { id:'spotCount', className:'spots' })), helpers(), btn('plan-back', trying ? 'Back to the simulator' : 'Cancel', () => { const t = trying; clear(); trying = t; if (t) sim.show(t); else intro(true); })], true);
      number();
    }
    function meter(){
      const m = $('#meter'); if (!m || !job) return; const n = Math.round(job.shown * 100);
      m.firstChild.style.width = job.shown * 100 + '%'; m.ariaValueNow = n; const left = job.left(performance.now());
      const t = job.text + (left ? ' \u00B7 ' + left : ''); if ($('#meterText').textContent !== t) $('#meterText').textContent = t;
    }
    function result(focus){
      const cmp = btn('flip', 'Compare with my photo', () => { const on = box.classList.toggle('flat'); cmp.textContent = on ? 'Back to 3D' : 'Compare with my photo'; cmp.setAttribute('aria-pressed', on); });
      say([tag('Your 3D model'), head('There it is,', 'in 3D.'), el('p', { textContent:'Drag to look around. The model stops where your photo stops, so anything it doesn\u2019t show is left out.' }),
        el('p', { id:'spotCount', className:'spots' }), el('div', { className:'plan-opts' }, cmp, btn('', 'Use a different photo', () => { clear(); intro(true); })), btn('btn', 'Choose the plants', () => go(0, true)), helpers()], focus);
      number();
    }

    function tryScreen(focus){
      if (!pins.length) (trying === 'feather' ? [[.2, .88], [.8, .88]] : [[.28, .88]]).forEach(([u, v]) => pin(u, v));
      const pick = el('div', { className:'plan-opts small', role:'group', ariaLabel:'Plant' }), size = k => () => { tall = Math.max(.08, Math.min(1.4, tall * k)); plantAll(); };
      Object.entries(PLANTS).forEach(([k, n]) => { const b = btn('', n, () => { trying = k; [...pick.children].forEach(c => c.setAttribute('aria-pressed', c === b)); plantAll(); }); b.setAttribute('aria-pressed', trying === k); pick.append(b); });
      box.classList.add('planted');
      say([tag('Try it on'), head('See how it looks', 'at your place.'), el('p', { textContent:'Tap the ground to add another, and drag to look around. A photo can\u2019t tell us exact sizes, so adjust the plant until it looks right.' }),
        pick, el('div', { className:'sizer' }, btn('', 'Smaller', size(.85)), btn('', 'Bigger', size(1.18))), el('p', { id:'spotCount', className:'spots' }), btn('btn', 'Send this with my quote', sendPlan), el('div', { className:'helpers' }, btn('', 'Use a different photo', pickPhoto), btn('', 'Back to the simulator', () => { const t = trying; clear(); sim.show(t); }), btn('', 'Back to my answers', () => go(4, true)))], focus);
      number(); placePins();
    }

    // --- the work
    async function open(f){
      const t = trying; clear(); trying = t; const id = ++run;
      try {
        const raw = await createImageBitmap(f, { imageOrientation:'from-image' }), k = Math.min(1, 2048 / Math.max(raw.width, raw.height)), c = el('canvas', { width:Math.round(raw.width * k), height:Math.round(raw.height * k) }), x = c.getContext('2d');
        x.imageSmoothingQuality = 'high'; x.drawImage(raw, 0, 0, c.width, c.height); raw.close(); if (id !== run) return; photo = c;
      } catch (e) { intro(true, 'That file didn\u2019t open as a photo. Try a JPG or PNG.'); return; }
      if (Math.min(photo.width, photo.height) < 200){ photo = null; intro(true, 'That photo is too small to build from. Try a larger one.'); return; }
      const t0 = performance.now(), seen = store('localStorage', 'mckee-3d-ms') || 9000;
      job = { shown:0, at:0, step:.3, since:t0, ms:4000, text:'Laying the ground', rest:0,
        creep(n){ return this.step * (1 - Math.exp(-(n - this.since) / this.ms * 1.6)) * .92; },
        left(n){ if (!this.rest) return ''; const s = Math.ceil((this.rest - (n - this.since)) / 1000); return s > 3 ? 'about ' + (s > 90 ? Math.round(s / 60) + ' minutes' : s + ' seconds') + ' left' : 'almost there'; } };
      palm.hidden = true; box.hidden = false; box.className = 'home-view waiting'; $('#planDots').hidden = true; cv.setAttribute('aria-label', 'Your photo as a 3D model. Use the arrow keys to look around.'); waiting(); kick();
      const fail = msg => { if (id !== run) return; const t = trying; stopWorker(); clear(); trying = t; intro(true, msg); };
      if (location.protocol === 'file:') return fail('3D works once the site is online. For now, you can skip the photo and answer the questions.');
      try { worker = worker || new Worker('3d/worker.js', { type:'module' }); } catch (e) { return fail('This browser can\u2019t build the model. You can still answer the four questions.'); }
      worker.onerror = () => fail('The 3D tools didn\u2019t load. Check your connection and try again.');
      worker.onmessage = ({ data:m }) => {
        if (id !== run) return; const now = performance.now();
        if (m.error) return fail('The 3D model didn\u2019t finish on this device. Try again, or use a smaller photo.');
        if (m.load !== undefined){ job.at = m.load * .28; job.step = .02; job.text = 'Laying the ground'; }
        else if (m.pass !== undefined){
          const span = .68 / m.passes; job.at = .3 + span * m.pass; job.step = m.pass < m.passes ? span : .02; job.since = now; job.ms = m.ms || seen; job.rest = (m.passes - m.pass) * job.ms;
          if (m.ms) store('localStorage', 'mckee-3d-ms', Math.round(m.ms));
          job.text = m.pass >= m.passes ? 'Putting it together' : m.pass === 0 ? 'Measuring how far away everything is' : 'Building up, ' + (m.pass + 1) + ' of ' + m.passes;
        } else if (m.done){
          if (!gl && !glStart()) return fail('This browser can\u2019t show 3D. You can still answer the four questions.');
          build(m.w, m.h, m.d); mesh(); clearInterval(tipTimer); job.shown = 1; drawWait(); job = null; born = now; box.className = 'home-view ready'; paintFlat(); $('#planDots').hidden = false; kick();
          if (trying) tryScreen(page === 'plan'); else if (page === 'plan') result(!ask.contains(document.activeElement) || document.activeElement.tagName === 'H2'); else result();
        }
      };
      createImageBitmap(photo).then(bmp => { if (id === run) worker.postMessage({ bmp, large:true, grid:coarse ? 640 : 860 }, [bmp]); });
    }
    function paintFlat(){ setTimeout(() => { if (!model) return; const d = Math.min(devicePixelRatio || 1, 2), f = fit(); if (!f.W) return; flat.width = f.W * d; flat.height = f.H * d; const x = flat.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(photo, (f.W - f.w) / 2 * d, (f.H - f.h) / 2 * d, f.w * d, f.h * d); }, reduce ? 0 : 900); }
    const stopWorker = () => { if (worker) worker.terminate(); worker = null; };
    function clear(){
      run++; if (job) stopWorker(); clearInterval(tipTimer); photo = job = model = null; pins = []; pinBox.replaceChildren(); yaw = pitch = tYaw = tPitch = 0; zoom = 1; touched = false; trying = ''; pcount = 0;
      box.hidden = true; box.className = 'home-view'; palm.hidden = false; $('#planDots').hidden = false;
    }
    new ResizeObserver(() => { if (photo) { if (model) paintFlat(); kick(); } }).observe(box);
    document.addEventListener('visibilitychange', kick); window.addEventListener('hashchange', () => setTimeout(kick));
    const sec = $('#page-plan'); sec.addEventListener('dragover', e => { e.preventDefault(); }); sec.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f && plan.step < 0) open(f); });
    return { enter:focus => { if (job) waiting(); else if (model) result(focus); else intro(focus); }, reset(){ clear(); sim.reset(); }, leave:() => sim.hide(), look:() => sim.on ? sim.kind : model && trying ? trying : sim.spots() ? sim.kind : '',
      spots:() => sim.on || !pins.length ? sim.spots() : where() + (trying && model ? ' (tried in 3D: ' + PLANTS[trying] + ')' : ''),
      tryOn:kind => { trying = kind; tall = HEIGHT[plan.a[2]] || .34; if (job) waiting(); else if (model) tryScreen(true); else sim.show(kind); } };
  })();
