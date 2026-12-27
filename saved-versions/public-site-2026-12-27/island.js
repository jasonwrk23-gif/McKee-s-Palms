/* The practice island: one patch of sand, one palm to plant. Land, sea and palm shapes come from Jason's game, Coconut Cay. */
window.mckee.island = (cv, plant) => {
  const T3 = window.THREE, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  let seed = 9; const rnd = (a = 1, b) => { seed = seed * 16807 % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
  const gl = new T3.WebGLRenderer({ canvas: cv, antialias: true });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T3.PCFSoftShadowMap;
  const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(50, 1, .5, 900), col = h => new T3.Color(h), R = 7;
  const sun = new T3.DirectionalLight("#ffdca6", .85), hemi = new T3.HemisphereLight("#e8f0ff", "#d9b77a", .56), dir = new T3.Vector3(-.55, .62, .5).normalize();
  sun.position.copy(dir).multiplyScalar(42); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 90 });
  scene.add(sun, hemi);
  const U = { uT: { value: 0 }, uR: { value: R }, uTop: { value: col("#3277b4") }, uHor: { value: col("#ffe3bd") }, uDeep: { value: col("#0c6f8c") }, uShal: { value: col("#6fd6c6") }, uSun: { value: dir }, uSunC: { value: col("#ffdca6") } };
  const NOISE = `float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`;
  const sky = new T3.Mesh(new T3.SphereGeometry(700, 32, 20), new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, uniforms: U,
    vertexShader: "varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform vec3 uTop,uHor,uSun,uSunC;varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=mix(uHor,uTop,pow(clamp(n.y*2.2,0.,1.),.7));float s=dot(n,normalize(uSun));c+=uSunC*.35*pow(max(s,0.),24.);gl_FragColor=vec4(c,1.);}` }));
  sky.renderOrder = -2; scene.add(sky);
  const shore = a => R * (1 + .07 * Math.sin(3 * a + 1) + .05 * Math.sin(5 * a + 2.3) + .06 * Math.sin(2 * a + .5));
  const inland = (x, z) => Math.hypot(x, z) / shore(Math.atan2(z, x));
  const height = (x, z) => { const t = inland(x, z); return t < 1 ? 1.35 * (1 - t * t) + .16 * Math.sin(x * .9 + 1) * Math.cos(z * .8) * (1 - t) : -2.4 * (t - 1); };
  const RINGS = 46, SEG = 110, land = new T3.BufferGeometry(), palms = [];
  { const idx = [], pos = [];
    for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEG; j++) { const a = i * (SEG + 1) + j, b = a + SEG + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= SEG; j++) { const a = j / SEG * Math.PI * 2, r = shore(a) * 1.6 * i / RINGS, x = Math.cos(a) * r, z = Math.sin(a) * r; pos.push(x, height(x, z), z); }
    land.setIndex(idx); land.setAttribute("position", new T3.Float32BufferAttribute(pos, 3)); land.setAttribute("color", new T3.Float32BufferAttribute(new Float32Array(pos.length), 3)); land.computeVertexNormals(); }
  const cSand = col("#f7dd9f"), cWet = col("#cfa566"), cPale = col("#ffedbe"), cGrass = col("#7db255"), cLush = col("#4a9449"), C = new T3.Color();
  const paint = () => { const p = land.attributes.position, c = land.attributes.color;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
      C.copy(cWet).lerp(cSand, clamp((y - .1) * 5)).lerp(cPale, clamp(.5 + .5 * Math.sin(x * 2.1 + z * 1.3) * Math.cos(z * 1.9)) * .5);
      let g = 0; if (y > .15) for (const q of palms) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < 9) g += q.g * (1 - d / 9) ** 2; }
      g *= clamp((y - .15) * 5); const n = .75 + .25 * Math.sin(x * 3.7) * Math.sin(z * 4.1);
      C.lerp(cGrass, clamp(g * 1.3 * n - .12)).lerp(cLush, clamp(g * .6 - .5) * .8); c.setXYZ(k, C.r, C.g, C.b); }
    c.needsUpdate = true; };
  const island = new T3.Mesh(land, new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide })); island.receiveShadow = true; scene.add(island);
  const sea = new T3.Mesh(new T3.CircleGeometry(690, 64), new T3.ShaderMaterial({ transparent: true, uniforms: U,
    vertexShader: "varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader: `uniform float uT,uR;uniform vec3 uDeep,uShal,uHor,uSun,uSunC;varying vec3 w;${NOISE}
    void main(){float a=atan(w.z,w.x),r=length(w.xz);float sh=uR*(1.+.07*sin(3.*a+1.)+.05*sin(5.*a+2.3)+.06*sin(2.*a+.5));float d=r-sh;
    float n=ns(w.xz*.55+uT*.5)+.5*ns(w.xz*1.3-uT*.6);vec3 c=mix(uShal,uDeep,1.-exp(-max(d,0.)*.16));c+=(n-.7)*.06;
    float lap=.35+.4*sin(uT*1.7+a*4.)+(n-.75)*.7;float foam=smoothstep(.22,.08,abs(d-lap));float q=fract(d*.22+uT*.15+n*.12);foam=max(foam,smoothstep(.05,.0,abs(q-.5))*exp(-d*.28)*step(.0,d)*.75);
    c=mix(c,mix(vec3(1.),uHor,.1),foam);vec3 v=normalize(w-cameraPosition),h=reflect(v,normalize(vec3((n-.75)*.3,1.,(ns(w.zx*.8+uT*.3)-.5)*.3)));
    c+=uSunC*pow(max(dot(h,normalize(uSun)),0.),90.)*.7;c=mix(c,uHor,smoothstep(40.,420.,r)*.85);gl_FragColor=vec4(c,mix(.5,1.,smoothstep(0.,4.,d)));}` }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = .03; scene.add(sea);

  /* palms */
  const mat = new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide });
  const make = () => { const p = [], c = []; return {
    tri(a, b, d, k) { p.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) { const q = Array.isArray(k) ? k[i] : k; c.push(q.r, q.g, q.b); } },
    mesh() { const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.Float32BufferAttribute(p, 3)); g.setAttribute("color", new T3.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new T3.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; } }; };
  const stem = (B, from, to, r0, r1, n, a, b, flare = .5) => { const K = 8, at = s => [lerp(from[0], to[0], s * s), lerp(from[1], to[1], s), lerp(from[2], to[2], s * s)];
    for (let i = 0; i < n; i++) { const s = i / n, e = (i + 1) / n, A = at(s), Z = at(e), k = col(i % 2 ? a : b), k2 = k.clone().multiplyScalar(.86), w = q => lerp(r0, r1, q) + r0 * flare * Math.max(0, 1 - q * 7);
      for (let j = 0; j < K; j++) { const p = j / K * 6.283, q = (j + 1) / K * 6.283, u = w(s) * .92, v = w(e) * 1.1;
        const P = [A[0] + Math.cos(p) * u, A[1], A[2] + Math.sin(p) * u], Q = [A[0] + Math.cos(q) * u, A[1], A[2] + Math.sin(q) * u], S = [Z[0] + Math.cos(p) * v, Z[1], Z[2] + Math.sin(p) * v], V = [Z[0] + Math.cos(q) * v, Z[1], Z[2] + Math.sin(q) * v];
        B.tri(P, S, Q, [k2, k, k2]); B.tri(Q, S, V, [k2, k, k]); } } };
  const crown = (B, o, { n, len, up, droop, wid, dark, mid, light, fan }) => { const D = col(dark), M = col(mid), L = col(light);
    for (let f = 0; f < n; f++) { const tier = f % 3 / 2, yaw = f * 2.39996, l = len * (1 - tier * .22) * rnd(.93, 1.07), u = up + tier * .75, dr = droop * (1 - tier * .3), cy = Math.cos(yaw), sy = Math.sin(yaw);
      const P = (s, side = 0, dy = 0) => { const x = l * s * (1 - .12 * s); return [o[0] + cy * x - sy * side, o[1] + l * (u * s - dr * s * s) + dy, o[2] + sy * x + cy * side]; };
      if (fan) { const O = P(.45); B.tri(P(0, -.03), P(0, .03), O, D);
        for (let i = 0; i < 11; i++) { const a = (i - 5) * .27, w = .145, r = l * .66 * (1 - Math.abs(i - 5) * .03), pt = (g, q) => { const s = .45 + Math.cos(g) * q / l; return P(s, Math.sin(g) * q, -.1 * Math.abs(g) * q); };
          const m = pt(a, r * .75); m[1] += .07; B.tri(O, pt(a - w, r * .75), m, [D, M, L]); B.tri(O, m, pt(a + w, r * .75), [D, M, M]); B.tri(pt(a - w, r * .75), pt(a, r), m, [M, L, L]); B.tri(m, pt(a, r), pt(a + w, r * .75), [L, L, M]); }
        continue; }
      const N = 12; for (let i = 0; i < N; i++) { const s = i / N, e = (i + 1) / N, w = wid * Math.sin(Math.PI * (.12 + .84 * s)) ** .8, t = tier * .5, c0 = D.clone().lerp(M, s + t * .5), c1 = M.clone().lerp(L, clamp(s + t)), a = P(s), b = P(Math.min(1, e + .02));
        B.tri(a, b, P(Math.min(1.06, e + .07), w, -w * .42), [c0, c0, c1]); B.tri(a, b, P(Math.min(1.06, e + .07), -w, -w * .42), [c0, c0, c1.clone().multiplyScalar(.9)]); } } };
  const KIND = {
    bismarck(B) { stem(B, [0, 0, 0], [.12, 2.5, 0], .27, .24, 13, "#8d7a66", "#a8937a"); crown(B, [.12, 2.5, 0], { n: 19, len: 1.95, up: .48, droop: .62, dark: "#4b7882", mid: "#84aeb4", light: "#d6e8e6", fan: 1 }); },
    medfan(B) { [[0, 0, 1.7], [.55, .2, 1.25], [-.5, .3, 1.1], [.05, -.55, .85]].forEach(([x, z, h]) => { stem(B, [x * .35, 0, z * .35], [x * 1.5, h, z * 1.5], .14, .13, 8, "#6d4f38", "#856248"); crown(B, [x * 1.5, h, z * 1.5], { n: 13, len: .95, up: .5, droop: .5, dark: "#246a3c", mid: "#3f9150", light: "#9fcf7c", fan: 1 }); }); },
    dragon(B) { stem(B, [0, 0, 0], [0, 1.5, 0], .36, .28, 6, "#a2917e", "#b5a490"); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? .55 + .16 * Math.sqrt(i) * 1.4 : 0, t = [Math.cos(a) * r, 2.75 - r * .35, Math.sin(a) * r]; stem(B, [0, 1.4, 0], t, .15, .1, 4, "#a2917e", "#b5a490", 0); crown(B, t, { n: 18, len: .78, up: .5, droop: .42, wid: .06, dark: "#3a6b3c", mid: "#4f8f4d", light: "#a9cf7c" }); } },
    bamboo(B) { for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .16 * Math.sqrt(i), h = rnd(2.7, 3.9), t = [Math.cos(a) * r * 2.6, h, Math.sin(a) * r * 2.6]; stem(B, [Math.cos(a) * r, 0, Math.sin(a) * r], t, .05, .035, 14, "#8db24d", "#b4cf72", 0); for (const k of [.62, .8, 1]) crown(B, [lerp(Math.cos(a) * r, t[0], k * k), h * k, lerp(Math.sin(a) * r, t[2], k * k)], { n: 6, len: .55, up: .2, droop: .55, wid: .06, dark: "#3f7f35", mid: "#5fa544", light: "#b3dc78" }); } },
    cycad(B) { stem(B, [0, 0, 0], [0, .8, 0], .3, .3, 8, "#6b4a30", "#8c6440", .1); crown(B, [0, .8, 0], { n: 26, len: 1.6, up: .5, droop: .72, wid: .2, dark: "#1d5d36", mid: "#35874a", light: "#8fc46d" }); },
    coco(B) { stem(B, [0, 0, 0], [.95, 3.4, 0], .17, .1, 12, "#a97b50", "#c49a69"); crown(B, [.95, 3.4, 0], { n: 12, len: 1.7, up: .42, droop: .95, wid: .4, dark: "#1f7a3e", mid: "#37a34a", light: "#9ed653" }); } };
  const grown = (kind, x, z, a) => { const B = make(); KIND[kind](B); const m = B.mesh(); m.position.set(x, height(x, z) - .05, z); m.rotation.y = a; scene.add(m); return m; };
  const old = { x: -3, z: -2.2, g: .9 }; palms.push(old); const oldM = grown("coco", old.x, old.z, 2.7); oldM.scale.setScalar(.92);
  paint();

  /* grains of sand thrown up by planting */
  const bits = [], bitG = new T3.IcosahedronGeometry(1, 0), bitM = new T3.MeshLambertMaterial({ color: "#f2d48f" });
  const puff = (x, z, n) => { for (let i = 0; i < n; i++) { const m = new T3.Mesh(bitG, bitM); m.position.set(x + rnd(-.2, .2), height(x, z), z + rnd(-.2, .2)); const s = rnd(.05, .11); m.scale.setScalar(s); scene.add(m); bits.push({ m, s, l: .9, v: [rnd(-1.6, 1.6), rnd(1.6, 3.4), rnd(-1.6, 1.6)] }); } };

  const view = { yaw: .5, pitch: .3, zoom: 1 }, spot = [.9, 1.5], ray = new T3.Raycaster();
  let W = 1, H = 1, T = 0, last = 0, raf = 0, mine = null, held = null, ready = false, onPlant = null, onGrown = null, onLook = null, paintT = 0, drag = null, moved = 0, touched = 0, wander = 0, intro = calm ? 1 : 0;
  const WAY = [[.9, 1.5], [3.4, -.6], [1.6, -3.4], [-1.2, 3.6], [-3.6, 1.6]];
  const aim = () => { const as = W / H, d = R * (as < .8 ? 1.2 : 1.38) / (.466 * Math.min(as, 1.25)) * view.zoom, k = Math.cos(view.pitch) * d; cam.position.set(Math.sin(view.yaw) * k, Math.sin(view.pitch) * d + 1, Math.cos(view.yaw) * k); cam.lookAt(0, 1.6, 0); cam.updateMatrixWorld(); };
  const size = () => { W = cv.clientWidth || 1; H = cv.clientHeight || 1; gl.setPixelRatio(Math.min(devicePixelRatio, 1.75)); gl.setSize(W, H, false); cam.aspect = W / H; cam.setViewOffset(W, H, 0, -H * .1, W, H); aim(); };
  const watch = new ResizeObserver(size); watch.observe(cv); size();
  const at = (x, y) => { ray.setFromCamera(new T3.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam); const h = ray.intersectObject(island)[0]; return h && h.point.y > .02 ? h.point : null; };
  const scr = () => { const q = new T3.Vector3(spot[0], height(...spot), spot[1]).project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
  const put = (x, z) => { if (mine || !ready) return; ready = false; const m = grown(KIND[plant] ? plant : "bismarck", x, z, 1); m.scale.setScalar(.01); mine = { m, x, z, g: 0, t: 0 }; palms.push(mine); puff(x, z, 16); onPlant?.(); };
  const tap = (x, y) => { if (!ready) return ""; const v = at(x, y); if (!v) return "Pick any spot on the sand."; if (inland(v.x, v.z) > .88) return "A little further from the water."; if (Math.hypot(v.x - old.x, v.z - old.z) < 1.4) return "Give it more room."; put(v.x, v.z); return ""; };
  const frame = now => { raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; T += dt; U.uT.value = T;
    if (!calm && !held && !touched) view.yaw += dt * (ready ? 0 : .045);
    if (intro < 1) { intro = Math.min(1, intro + dt / 2.6); const e = 1 - (1 - intro) ** 3; view.zoom = lerp(2, 1, e); view.pitch = lerp(.7, .3, e); view.yaw += dt * .5 * (1 - e); }
    if (!calm) sea.position.y = .03 + Math.sin(T * 1.3) * .05;
    if (wander && ready && !calm) { const t = T * .42, i = Math.floor(t) % WAY.length, j = (i + 1) % WAY.length, f = t - Math.floor(t), k = f < .6 ? (f / .6 < .5 ? 2 * (f / .6) ** 2 : 1 - 2 * (1 - f / .6) ** 2) : 1; spot[0] = lerp(WAY[i][0], WAY[j][0], k); spot[1] = lerp(WAY[i][1], WAY[j][1], k); }
    if (mine && mine.g < 1 && !mine.hold) { mine.t += dt; const k = calm ? 1 : clamp(mine.t / 3.6), e = 1 - (1 - k) ** 3, wob = Math.sin(k * 18) * .05 * (1 - k); mine.g = k; mine.m.scale.set(e * (1 - wob), e * (1 + wob), e * (1 - wob)); if ((paintT -= dt) < 0) { paintT = .12; paint(); } if (k === 1) { paint(); onGrown?.(); } }
    if (!calm) { oldM.rotation.z = Math.sin(T * .9) * .012; if (mine && mine.g === 1) mine.m.rotation.z = Math.sin(T * 1.05 + 1) * .012; }
    for (let i = bits.length; i--;) { const b = bits[i], m = b.m.position; b.v[1] -= 9 * dt; m.x += b.v[0] * dt; m.y += b.v[1] * dt; m.z += b.v[2] * dt; const h = height(m.x, m.z) + b.s; if (m.y < h) { m.y = h; b.v = [b.v[0] * .6, -.45 * b.v[1], b.v[2] * .6]; } if ((b.l -= dt) < .25) b.m.scale.setScalar(Math.max(.001, b.s * b.l * 4)); if (b.l <= 0) { scene.remove(b.m); bits.splice(i, 1); } }
    aim(); gl.render(scene, cam); };
  /* drag to look around */
  cv.style.touchAction = "none";
  cv.addEventListener("pointerdown", e => { drag = [e.clientX, e.clientY, view.yaw, view.pitch]; moved = 0; held = 1; });
  const mv = e => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; if (!moved && Math.abs(dx) + Math.abs(dy) < 7) return; moved = touched = 1; view.yaw = drag[2] - dx * .006; view.pitch = clamp(drag[3] + dy * .004, .06, .95); onLook?.(); };
  const up = () => { drag = null; held = null; };
  addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  /* the size slider: 0.05 is a seedling, 1 is full grown */
  const grow = k => { if (!mine) return; k = clamp(k, .05, 1); mine.hold = 1; mine.g = k; mine.m.scale.setScalar(k); if ((paintT -= .05) < 0) { paintT = .12; paint(); } };
  raf = requestAnimationFrame(frame);
  return { scr, tap, grow, view, wander: on => { wander = on; }, dragged: () => moved, look: f => { onLook = f; }, put: () => put(...spot), arm: (p, g) => { ready = true; onPlant = p; onGrown = g; },
    end: () => { cancelAnimationFrame(raf); watch.disconnect(); removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); gl.dispose(); gl.forceContextLoss?.(); } };
};
