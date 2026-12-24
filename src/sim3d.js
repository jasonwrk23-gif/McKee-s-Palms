    // ---------- The simulator: a ready-made place, drawn in real 3D, with the suggested plant already standing in it ----------
    // Everything is in metres, y is up and the front of each building faces +z.
    const sim = (() => {
      const root = $('#simView'), cv = $('#simCanvas'), stage = $('#simStage');
      const PLACES = { home:'Home', restaurant:'Restaurant', pool:'Pool', office:'Office', shops:'Shops', nursery:'Nursery' };
      const FROM = { 'Home garden':'home', 'Restaurant or hotel':'restaurant', 'Pool or courtyard':'pool', 'Street or commercial site':'shops', 'Nursery stock':'nursery' };
      const TALL = { 'Nursery can':1.2, 'Mid-size':3.2, 'Large, field-grown':6 };
      const M = { plain:0, grass:1, siding:2, stucco:3, roof:4, pave:5, water:6, glass:7, wood:8, soil:9, leaf:10, tar:11, sky:12, stripe:13, gravel:14, bush:15 };
      let gl = null, U = {}, S = {}, pr = null, sp = null, depth = null, fb = null, scenes = {}, kinds = {}, bed = null, dome = null;
      let on = false, place = 'home', kind = 'bismarck', tall = 3.2, plants = [], raf = 0, until = 0, stale = true, touched = false, born = 0;
      let yaw = 0, pitch = .2, tYaw = 0, tPitch = .2, zoom = 1, tZoom = 1, cam = null;

      // --- building blocks
      function kit(){
        const V = []; let ox = 0, oz = 0, c = 1, s = 0;
        const put = (p, n, col, m) => V.push(p[0] * c + p[2] * s + ox, p[1], -p[0] * s + p[2] * c + oz, n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c, col[0], col[1], col[2], m);
        const tri = (a, b, d, col, m = 0) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, k = n.map(q => q / l); put(a, k, col, m); put(b, k, col, m); put(d, k, col, m); };
        const quad = (a, b, d, e, col, m) => { tri(a, b, d, col, m); tri(a, d, e, col, m); };
        const box = (x, y, z, w, h, d, col, m) => {               // x and z are the middle, y is the bottom
          const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y + h;
          quad([a, y, f], [b, y, f], [b, t, f], [a, t, f], col, m); quad([b, y, e], [a, y, e], [a, t, e], [b, t, e], col, m); quad([b, y, f], [b, y, e], [b, t, e], [b, t, f], col, m);
          quad([a, y, e], [a, y, f], [a, t, f], [a, t, e], col, m); quad([a, t, f], [b, t, f], [b, t, e], [a, t, e], col, m); quad([a, y, e], [b, y, e], [b, y, f], [a, y, f], col, m);
        };
        const flat = (x0, z0, x1, z1, y, col, m) => quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], col, m);
        const tube = (x, y, z, r0, r1, h, col, m = 0, n = 14) => { for (let i = 0; i < n; i++){ const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = (t, r, Y) => [x + Math.cos(t) * r, Y, z - Math.sin(t) * r]; quad(p(a, r0, y), p(b, r0, y), p(b, r1, y + h), p(a, r1, y + h), col, m); tri([x, y + h, z], p(a, r1, y + h), p(b, r1, y + h), col, m); } };
        const at = (x, z, turn, fn) => { const o = [ox, oz, c, s]; const nx = x * c + z * s + ox, nz = -x * s + z * c + oz, r = Math.atan2(s, c) + turn; ox = nx; oz = nz; c = Math.cos(r); s = Math.sin(r); fn(); [ox, oz, c, s] = o; };
        const hip = (x, y, z, w, h, d, col) => {                  // four-sided roof
          const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, r = Math.min(w, d) / 2, p = w > d ? [[a + r, y + h, z], [b - r, y + h, z]] : [[x, y + h, f - r], [x, y + h, e + r]];
          if (w > d){ quad([a, y, f], [b, y, f], p[1], p[0], col, M.roof); quad([b, y, e], [a, y, e], p[0], p[1], col, M.roof); tri([b, y, f], [b, y, e], p[1], col, M.roof); tri([a, y, e], [a, y, f], p[0], col, M.roof); }
          else { tri([a, y, f], [b, y, f], p[0], col, M.roof); tri([b, y, e], [a, y, e], p[1], col, M.roof); quad([b, y, f], [b, y, e], p[1], p[0], col, M.roof); quad([a, y, e], [a, y, f], p[0], p[1], col, M.roof); }
          box(x, y - .2, z, w, .2, d, [.93, .91, .86]);
        };
        const gable = (x, y, z, w, h, d, col, wall, m) => {       // ridge runs front to back
          const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, i = .45, t = [x, y + h, f], u = [x, y + h, e], th = .16;
          quad([b, y, f], [b, y, e], u, t, col, M.roof); quad([a, y, e], [a, y, f], t, u, col, M.roof);
          tri([a + i, y, f - .5], [b - i, y, f - .5], [x, y + h * (1 - i * 2 / w), f - .5], wall, m);
          for (const [p, q] of [[a, 1], [b, -1]]) q > 0 ? quad([p, y - th, f], [x, y + h - th, f], [x, y + h, f], [p, y, f], [.95, .93, .88]) : quad([x, y + h - th, f], [p, y - th, f], [p, y, f], [x, y + h, f], [.95, .93, .88]);
        };
        const win = (x, y, w, h, cols = 2, rows = 2, fr = [.95, .94, .9]) => {   // sits on the wall at z = 0, facing +z
          box(x, y - .08, .05, w + .24, h + .16, .1, fr); quad([x - w / 2, y, .11], [x + w / 2, y, .11], [x + w / 2, y + h, .11], [x - w / 2, y + h, .11], [.3, .38, .42], M.glass);
          for (let i = 1; i < cols; i++) box(x - w / 2 + w * i / cols, y, .1, .05, h, .07, fr); for (let i = 1; i < rows; i++) box(x, y + h * i / rows - .025, .1, w, .05, .07, fr); box(x, y - .16, .1, w + .36, .08, .2, fr);
        };
        const door = (x, w, h, col) => { box(x, 0, .05, w + .3, h + .15, .12, [.95, .94, .9]); box(x, 0, .1, w, h, .08, col, M.wood); box(x + w * .36, h * .45, .17, .05, .16, .06, [.8, .68, .4]); quad([x - w * .28, h * .55, .145], [x + w * .28, h * .55, .145], [x + w * .28, h * .88, .145], [x - w * .28, h * .88, .145], [.3, .38, .42], M.glass); };
        const bush = (x, y, z, r, col, seed = 1) => {             // a soft, uneven ball of leaves
          let q = Math.abs(Math.round((x * 13.7 + z * 7.3 + seed) * 911)) % 2147483646 + 1; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, A = 9, B = 6, P = [];
          for (let j = 0; j <= B; j++) for (let i = 0; i < A; i++){ const t = i / A * 6.2832 + j * .35, e = (j / B - .5) * Math.PI, k = r * (.84 + rnd() * .3); P.push([x + Math.cos(t) * Math.cos(e) * k, y + r * .8 + Math.sin(e) * k * .85, z - Math.sin(t) * Math.cos(e) * k]); }
          for (let j = 0; j < B; j++) for (let i = 0; i < A; i++){ const n = (i + 1) % A, a = P[j * A + i], b = P[j * A + n], d = P[j * A + A + n], e = P[j * A + A + i], v = .82 + rnd() * .32, w = col.map(k => k * v), O = [x, y + r * .8, z], T = (...q) => q.forEach(p => { const n = [p[0] - O[0], p[1] - O[1], p[2] - O[2]], l = Math.hypot(...n) || 1; put(p, n.map(k => k / l), w.map(k => k * (.72 + .28 * (n[1] / l * .5 + .5))), M.bush); }); if (j) T(a, b, d); T(a, d, e); }
        };
        const hedge = (x0, x1, z, h, col) => { for (let x = x0; x <= x1; x += h * .75) bush(x, 0, z, h * .58, col, x); };
        const table = (x, z, shade) => {
          tube(x, 0, z, .05, .05, .72, [.2, .2, .22]); tube(x, .72, z, .5, .5, .05, [.86, .82, .74], M.wood);
          for (let i = 0; i < 4; i++){ const a = i * 1.5708 + .6, X = x + Math.cos(a) * .85, Z = z + Math.sin(a) * .85; at(X, Z, -a - 1.5708, () => { box(0, .42, 0, .42, .05, .42, [.32, .24, .17], M.wood); box(0, .47, -.2, .42, .45, .04, [.32, .24, .17], M.wood); for (const u of [-.18, .18]) for (const v of [-.18, .18]) box(u, 0, v, .04, .42, .04, [.2, .2, .22]); }); }
          if (shade){ tube(x, .7, z, .03, .03, 1.75, [.9, .88, .82]); for (let i = 0; i < 8; i++){ const p = t => [x + Math.cos(t) * 1.45, 2.2, z - Math.sin(t) * 1.45], a = i / 8 * 6.2832, b = (i + 1) / 8 * 6.2832; tri([x, 2.75, z], p(a), p(b), i % 2 ? shade : [.95, .93, .87], M.plain); tri([x, 2.74, z], p(b), p(a), [.7, .68, .62]); } }
        };
        return { V, tri, quad, box, flat, tube, at, hip, gable, win, door, bush, hedge, table };
      }
      const GREEN = [.24, .36, .16], DEEP = [.17, .28, .13], CREAM = [.92, .87, .76], STONE = [.74, .71, .65], TILE = [.62, .33, .22], SLATE = [.33, .35, .38], INK = [.13, .19, .32];
      function land(k, col = [.33, .46, .2], m = M.grass){
        k.flat(-130, -130, 130, 130, -.02, col, m);
        for (let i = 0; i < 46; i++){ const a = i / 46 * 6.2832 + Math.sin(i * 7) * .05, d = 46 + (i * 37 % 23), r = 3.2 + (i * 13 % 7) * .55; if (Math.sin(a) > .75) continue; k.bush(Math.cos(a) * d, -.4, -Math.abs(Math.sin(a)) * d * .9 + Math.min(0, Math.sin(a)) * 6 - 6, r, i % 3 ? DEEP : GREEN, i); }
      }
      const BUILD = {
        home(k){
          land(k); const wall = [.9, .87, .79];
          k.box(2, 0, -6, 13, 3, 8, wall, M.siding); k.box(2, 0, -6, 13.1, .45, 8.1, STONE, M.pave); k.hip(2, 3.1, -6, 14.4, 2.5, 9.4, SLATE);
          k.box(-6.4, 0, -4, 6.4, 3, 9, wall, M.siding); k.box(-6.4, 0, -4, 6.5, .45, 9.1, STONE, M.pave); k.gable(-6.4, 3, -3.9, 7.6, 2.3, 10.6, SLATE, wall, M.siding);
          k.box(6.2, 3, -8, 1, 3.6, 1, [.6, .4, .32], M.pave); k.box(6.2, 6.6, -8, 1.2, .16, 1.2, STONE);
          k.at(-6.4, .5, 0, () => { k.box(0, 0, .04, 5.1, 2.5, .1, [.95, .94, .9]); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) k.box(-1.8 + c * 1.2, .08 + r * .6, .1, 1.1, .5, .06, [.88, .86, .8]); k.win(0, 3.5, .9, .8, 2, 2); });
          k.at(0, -2, 0, () => { k.door(.6, 1.1, 2.25, [.2, .33, .4]); k.win(-1.7, .95, 1.3, 1.45); k.win(3.7, .85, 2.2, 1.55, 3); k.win(6.9, .95, 1.5, 1.45); for (const x of [2.32, 5.08, 5.87, 7.93]) k.box(x, .8, .06, .36, 1.72, .08, [.22, .34, .4], M.siding); });
          k.at(8.5, -6, Math.PI / 2, () => { k.win(-1.6, .95, 1.5, 1.4); k.win(1.8, .95, 1.5, 1.4); });
          k.at(-9.6, -4, -Math.PI / 2, () => { k.win(-1.2, 1, 1.4, 1.3); });
          k.box(.6, 0, -1, 4.4, .16, 2, STONE, M.pave); k.box(.6, 2.72, -1.1, 4.8, .2, 2.2, [.95, .93, .88]); k.quad([-1.8, 2.92, .05], [3, 2.92, .05], [3, 3.5, -2], [-1.8, 3.5, -2], SLATE, M.roof); for (const x of [-1.4, 2.6]) k.box(x, .16, -.2, .2, 2.56, .2, [.95, .93, .88]);
          k.flat(-9.2, .5, -3.6, 15, .015, [.72, .7, .66], M.pave); k.flat(-.2, 0, 1.4, 15, .015, [.76, .72, .64], M.pave);
          k.flat(3, -2, 8.6, -.7, .012, [.27, .19, .13], M.soil); for (let i = 0; i < 7; i++) k.bush(3.5 + i * .8, 0, -1.35, .36 + (i % 3) * .07, i % 2 ? GREEN : [.32, .42, .2]);
          k.hedge(9.6, 15, -6, 1.7, DEEP); k.hedge(-16, -10.6, -6, 1.7, DEEP);
          return { zone:[-14, .3, 14, 13], block:[[-9.8, -10, -3.2, .9]], cam:[.3, 1.9, -1.6, 19, -.32, .17], spots:{ f:[[5, 4.6]], s:[[3, 1.2], [4.6, 1.2], [6.2, 1.2], [7.8, 1.2], [9.4, 1.2]], c:[[3.1, .9], [-2.4, 1.2]], l:[[-1.2, 2.6], [2.4, 2.6], [-1.2, 6], [2.4, 6], [-1.2, 9.4], [2.4, 9.4]] } };
        },
        restaurant(k){
          land(k); const wall = [.93, .86, .73];
          k.flat(-15, -4, 15, 12, .01, [.73, .62, .51], M.pave);
          k.box(0, 0, -8, 18, 4, 8, wall, M.stucco); k.box(-5, 0, -8.4, 8, 7, 7.6, wall, M.stucco); k.hip(-5, 7.1, -8.4, 9.2, 1.7, 8.8, TILE);
          k.box(4.2, 4, -4.05, 9.8, .5, .4, TILE, M.roof); k.box(4.2, 4.5, -4.1, 9.8, .14, .3, wall, M.stucco);
          k.at(0, -4, 0, () => {
            k.box(0, 0, .05, 2.5, 2.9, .14, [.36, .23, .15], M.wood); for (const x of [-.6, .6]){ k.quad([x - .45, .35, .13], [x + .45, .35, .13], [x + .45, 2.6, .13], [x - .45, 2.6, .13], [.42, .36, .25], M.glass); k.box(x > 0 ? .12 : -.12, 1.1, .16, .05, .5, .06, [.8, .68, .4]); }
            for (const x of [-6.9, -3.6, 3.6, 6.9]){ k.win(x, .8, 2.3, 2, 3, 2, [.25, .2, .17]); }
          });
          k.at(-5, -4.6, 0, () => { for (const x of [-2.4, 0, 2.4]) k.win(x, 4.7, 1.2, 1.5, 2, 2, [.25, .2, .17]); });
          for (const [x, w] of [[-5.25, 6.2], [5.25, 6.2], [0, 3]]) k.quad([x - w / 2, 2.75, -2.5], [x + w / 2, 2.75, -2.5], [x + w / 2, 3.45, -4], [x - w / 2, 3.45, -4], x ? [.2, .36, .3] : [.62, .25, .2], M.stripe);
          for (const x of [-5.25, 5.25]) k.quad([x - 3.1, 2.5, -2.5], [x + 3.1, 2.5, -2.5], [x + 3.1, 2.75, -2.5], [x - 3.1, 2.75, -2.5], [.2, .36, .3], M.stripe);
          k.at(9, -8, Math.PI / 2, () => { k.win(-1.8, .9, 1.6, 1.8, 2, 2, [.25, .2, .17]); k.win(1.8, .9, 1.6, 1.8, 2, 2, [.25, .2, .17]); });
          [[-7, .2], [-4, 1.6], [4.2, .2], [7.4, 1.4]].forEach(([x, z], i) => k.table(x, z, i % 2 ? [.2, .36, .3] : [.72, .32, .22]));
          for (const x of [-1.9, 1.9]) k.box(x, 0, -3.1, .75, .7, .75, [.45, .3, .22], M.stucco), k.bush(x, .6, -3.1, .48, GREEN);
          for (const x of [-9.4, 9.4]) k.tube(x, 0, 4.4, .06, .06, 3.6, [.2, .18, .16]);
          for (let i = 0; i <= 26; i++){ const t = i / 26, x = -9.4 + 18.8 * t, y = 3.55 - Math.sin(t * Math.PI) * .75; k.tube(x, y, 4.4, .055, .055, .11, [1.5, 1.25, .75], 0, 6); if (i){ const u = (i - 1) / 26, X = -9.4 + 18.8 * u, Y = 3.55 - Math.sin(u * Math.PI) * .75; k.quad([X, Y + .1, 4.4], [x, y + .1, 4.4], [x, y + .13, 4.4], [X, Y + .13, 4.4], [.15, .14, .13]); } }
          k.hedge(-15, -10.4, -5, 1.6, DEEP); k.hedge(10.6, 15, -5, 1.6, DEEP);
          return { zone:[-13.5, -2.2, 13.5, 11], block:[[-1.2, -4, 1.2, -1]], cam:[0, 2.5, -1.8, 20.5, .3, .16], spots:{ f:[[2.6, 5.4]], s:[[-9.2, 5.6], [-7.4, 5.6], [-5.6, 5.6], [-3.8, 5.6], [-2, 5.6]], c:[[-9.4, -1.8], [9.4, -1.8]], l:[[-1.9, .4], [1.9, .4], [-1.9, 3.6], [1.9, 3.6], [-1.9, 6.8], [1.9, 6.8]] } };
        },
        pool(k){
          land(k); k.flat(-11, -5, 11, 9.5, .01, [.8, .76, .68], M.pave);
          k.box(0, 0, -8.4, 17, 3.1, 6, [.93, .91, .86], M.stucco); k.box(0, 3.1, -7.7, 18.6, .32, 8.4, [.9, .88, .83]); k.box(0, 3, -7.7, 18.2, .1, 8, [.5, .34, .22], M.wood);
          k.at(0, -5.4, 0, () => { k.box(-6.7, 0, .04, 3.2, 3, .12, [.55, .38, .25], M.wood); for (let i = 0; i < 6; i++) k.win(-3.7 + i * 1.9, .12, 1.78, 2.7, 1, 1, [.16, .17, .19]); });
          for (const x of [-8.7, 8.7]) k.box(x, 0, -3.8, .22, 3, .22, [.9, .88, .83]);
          const X = 5.2, a = -.6, b = 5.2;                         // the pool: water, walls and a stone edge
          k.flat(-X, a, X, b, .05, [.12, .5, .58], M.water); for (const [x, z, w, d] of [[0, a - .2, X * 2 + .8, .4], [0, b + .2, X * 2 + .8, .4], [-X - .2, (a + b) / 2, .4, b - a], [X + .2, (a + b) / 2, .4, b - a]]) k.box(x, 0, z, w, .14, d, [.93, .9, .83], M.stucco);
          for (const z of [-.02, .32]) k.tube(4.5, .1, a - .2 + z, .025, .025, .8, [.8, .82, .84]); k.box(4.5, .88, a + .02, .05, .05, .4, [.8, .82, .84]);
          for (const x of [-3.6, -1.4, 1.4, 3.6]) k.at(x, -2.5, 0, () => { k.box(0, .28, .35, .7, .1, 1.35, [.95, .93, .88]); k.quad([-.35, .38, -.3], [.35, .38, -.3], [.35, .95, -.85], [-.35, .95, -.85], [.95, .93, .88]); k.quad([.35, .34, -.32], [-.35, .34, -.32], [-.35, .9, -.88], [.35, .9, -.88], [.7, .68, .62]); for (const u of [-.3, .3]) for (const v of [-.25, .95]) k.box(u, 0, v, .06, .28, .06, [.5, .36, .24], M.wood); });
          k.table(8.2, 1.6, [.2, .42, .5]);
          for (const x of [-11.2, 11.2]) k.box(x, 0, -.5, .25, 1.9, 21, [.92, .89, .82], M.stucco); k.box(0, 0, -11.6, 22, 2.4, .25, [.92, .89, .82], M.stucco);
          return { zone:[-10.6, -3.2, 10.6, 11.5], block:[[-6, -3.6, 6, 5.9]], cam:[0, 1.4, -.4, 18.5, -.36, .29], spots:{ f:[[-7.8, 1.6]], s:[[-10, -2.4], [-10, -.4], [-10, 1.6], [-10, 3.6], [-10, 5.6]], c:[[-9.4, -2.6], [9.4, -2.6]], l:[[-7.2, -1.6], [7.2, -1.6], [-7.2, 2], [7.2, 4.4], [-7.2, 5.6], [7.2, 7.2]] } };
        },
        office(k){
          land(k); k.flat(-16, -5, 16, 14, .01, [.72, .71, .69], M.pave);
          const f = 3.5, n = 4; k.box(0, 0, -11, 20, f * n + .8, 12, [.8, .79, .76], M.stucco); k.box(0, f * n + .8, -11, 20.5, .3, 12.5, [.3, .32, .35]);
          for (const [x, z, t, w] of [[0, -5, 0, 19], [10, -11, Math.PI / 2, 11], [-10, -11, -Math.PI / 2, 11]]) k.at(x, z, t, () => { for (let r = 0; r < n; r++){ const y = r * f + (r ? .55 : .15), h = r ? 2.6 : 3.1; k.quad([-w / 2, y, .07], [w / 2, y, .07], [w / 2, y + h, .07], [-w / 2, y + h, .07], [.22, .33, .4], M.glass); const c = Math.round(w / 1.6); for (let i = 0; i <= c; i++) k.box(-w / 2 + w * i / c, y, .1, .08, h, .16, [.25, .27, .3]); if (r) k.box(0, y + h * .32, .1, w, .05, .1, [.25, .27, .3]); } });
          k.box(0, 3.35, -3.4, 7.4, .28, 3.4, [.3, .32, .35]); for (const x of [-3.3, 3.3]) k.tube(x, 0, -2.1, .13, .13, 3.35, [.85, .85, .84]);
          k.at(0, -4.9, 0, () => { k.box(0, 0, .1, 3.6, 2.9, .14, [.2, .22, .25]); for (const x of [-.85, .85]) k.quad([x - .75, .1, .19], [x + .75, .1, .19], [x + .75, 2.75, .19], [x - .75, 2.75, .19], [.4, .46, .46], M.glass); });
          for (const x of [-9.5, 9.5]){ k.box(x, 0, 1.4, 5, .5, 2.2, [.86, .85, .82], M.stucco); k.flat(x - 2.3, .5, x + 2.3, 2.3, .52, [.27, .19, .13], M.soil); for (let i = 0; i < 6; i++) k.bush(x - 1.9 + i * .76, .45, 1.4, .36, i % 2 ? GREEN : [.32, .42, .2]); }
          for (const x of [-5, 5]){ k.box(x, .42, 5.6, 2.2, .1, .55, [.55, .38, .25], M.wood); for (const u of [-.8, .8]) k.box(x + u, 0, 5.6, .12, .42, .5, [.3, .32, .35]); }
          return { zone:[-15, -2.6, 15, 13], block:[[-12.2, .1, -6.8, 2.7], [6.8, .1, 12.2, 2.7], [-1.6, -5, 1.6, 0]], cam:[0, 4.8, -3, 31, .34, .1], spots:{ f:[[5.6, 3.4]], s:[[-13, 4.6], [-11, 4.6], [-9, 4.6], [-7, 4.6], [-5, 4.6]], c:[[-5.4, -2.2], [5.4, -2.2]], l:[[-2.8, 1.4], [2.8, 1.4], [-2.8, 5.2], [2.8, 5.2], [-2.8, 9], [2.8, 9]] } };
        },
        shops(k){
          land(k); k.box(0, 0, -.8, 27, .12, 4.4, [.76, .74, .7], M.pave); k.flat(-20, 1.4, 20, 16, .012, [.3, .3, .32], M.tar);
          const C = [[.86, .8, .68], [.72, .45, .35], [.82, .84, .8], [.42, .5, .5]], A = [[.2, .34, .5], [.9, .82, .6], [.6, .24, .2], [.24, .4, .3]], H = [4.4, 5, 4.5, 5.2];
          C.forEach((c, i) => { const x = -9.6 + i * 6.4; k.box(x, 0, -7, 6.4, H[i], 8, c, i === 1 ? M.pave : M.stucco); k.box(x, H[i], -7, 6.55, .28, 8.2, [.93, .91, .86]); k.box(x, 3.15, -2.95, 5.6, .72, .12, INK.map(v => v * (i % 2 ? 1 : .7)));
            k.at(x, -3, 0, () => { k.win(-1.05, .55, 3.3, 2.25, 3, 1, [.18, .18, .2]); k.door(1.95, 1.1, 2.4, A[i].map(v => v * .7)); });
            k.quad([x - 2.8, 2.65, -1.6], [x + 2.8, 2.65, -1.6], [x + 2.8, 3.2, -2.95], [x - 2.8, 3.2, -2.95], A[i], M.stripe); k.quad([x - 2.8, 2.42, -1.6], [x + 2.8, 2.42, -1.6], [x + 2.8, 2.65, -1.6], [x - 2.8, 2.65, -1.6], A[i], M.stripe); });
          for (let i = 0; i <= 8; i++) if (Math.abs(i - 4) > .5) k.flat(-11.6 + i * 2.9 - .05, 2, -11.6 + i * 2.9 + .05, 6.6, .03, [.9, .89, .85]);
          for (const [x, w] of [[-13.4, 2.2], [13.4, 2.2], [0, 2.4]]){ k.box(x, 0, 4.2, w, .17, 5, [.8, .78, .74], M.stucco); k.flat(x - w / 2 + .15, 1.85, x + w / 2 - .15, 6.55, .19, [.3, .22, .15], M.soil); for (let i = 0; i < 3; i++) k.bush(x + (i % 2 ? .45 : -.45), .1, 2.5 + i * 1.7, .3, i % 2 ? GREEN : [.32, .42, .2]); }
          return { zone:[-15, -1.4, 15, 12], block:[], cam:[0, 2.3, -1.4, 23, -.3, .19], spots:{ f:[[0, 4.2]], s:[[-12.6, .7], [-10.8, .7], [-9, .7], [-7.2, .7], [-5.4, .7]], c:[[-12.8, .5], [12.8, .5]], l:[[-12.8, .8], [-6.4, .8], [0, .8], [6.4, .8], [12.8, .8]] } };
        },
        nursery(k){
          land(k, [.37, .44, .22]); k.flat(-14, -3, 14, 14, .01, [.7, .64, .54], M.gravel);
          for (const x of [-8, 0]){ const r = 3.2, n = 12; for (let i = 0; i < n; i++){ const p = (t, z) => [x + Math.cos(t) * r, Math.sin(t) * r * 1.05, z], a = i / n * Math.PI, b = (i + 1) / n * Math.PI; k.quad(p(a, -3.5), p(a, -13), p(b, -13), p(b, -3.5), [.86, .9, .88], M.stucco); k.tri([x, 0, -3.6], p(a, -3.6), p(b, -3.6), [.8, .86, .85], M.stucco); }
            k.at(x, -3.55, 0, () => { k.box(0, 0, .05, 2.2, 2.3, .08, [.55, .6, .6]); k.box(0, .1, .1, .06, 2.1, .06, [.4, .44, .44]); }); }
          k.box(8.6, 0, -6.5, 6.6, 3, 5, [.5, .33, .22], M.wood); k.gable(8.6, 3, -6.3, 7.8, 2, 6.4, [.4, .42, .42], [.5, .33, .22], M.wood); k.at(8.6, -4, 0, () => { k.door(-1.2, 1.2, 2.2, [.25, .36, .3]); k.win(1.5, .95, 1.7, 1.2, 3, 2); });
          for (const z of [-1, 1.6]) for (let i = 0; i < 11; i++){ const x = -12 + i * 1.15 + (i > 5 ? 11.6 : 0); if (x > 13) continue; k.tube(x, 0, z, .26, .32, .42, [.16, .16, .17]); k.bush(x, .34, z, .34 + (i * 7 % 4) * .04, i % 3 ? GREEN : [.36, .46, .22], i + z); }
          k.hedge(-20, -14.5, -8, 2.2, DEEP); k.hedge(14.5, 20, -8, 2.2, DEEP);
          return { zone:[-13, -2.4, 13, 13], block:[], cam:[0, 1.9, -1.6, 20.5, .28, .21], spots:{ f:[[1.2, 4.6]], s:[[-6, 4.2], [-4, 4.2], [-2, 4.2], [0, 4.2], [2, 4.2]], c:[[-4.2, 3.4], [5, 3.4]], l:[[-3, 3.6], [3, 3.6], [-3, 6.6], [3, 6.6], [-3, 9.6], [3, 9.6]] } };
        }
      };

      // --- drawing
      const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in float m;
uniform mat4 vp, sm; uniform vec4 o; uniform float y0; out vec3 W, N, C; out vec4 L; flat out int K;
void main(){ float a=cos(o.w), b=sin(o.w); vec3 q=vec3(p.x*a+p.z*b,p.y,-p.x*b+p.z*a)*o.z+vec3(o.x,y0,o.y); W=q; N=vec3(n.x*a+n.z*b,n.y,-n.x*b+n.z*a); C=c; K=int(m+.5); L=sm*vec4(q+N*.05,1.); gl_Position=vp*vec4(q,1.); }`;
      const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow; in vec3 W, N, C; in vec4 L; flat in int K; uniform vec3 eye, sun; uniform sampler2DShadow sh; out vec4 o;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return n2(p)*.5+n2(p*2.1+7.)*.27+n2(p*4.3+3.)*.15+n2(p*8.7)*.08; }
float ln(float x,float w){ float d=fwidth(x),f=abs(fract(x-.5)-.5); return (1.-smoothstep(w,w+d*1.5,f))*clamp(1.6-d*3.,0.,1.); }
vec3 sky(vec3 d){ float t=clamp(d.y,0.,1.); vec3 s=mix(vec3(.86,.89,.88),vec3(.33,.55,.8),pow(t,.55)); vec2 q=d.xz/(d.y+.22)*1.3; float c=smoothstep(.5,.78,fb(q+4.))*smoothstep(.02,.22,d.y); return mix(s,vec3(.98,.97,.94),c*.75)+vec3(1.,.8,.5)*pow(max(dot(d,sun),0.),24.)*.25; }
void main(){
  vec3 V=normalize(W-eye); if(K==12){ o=vec4(sky(V),1.); return; }
  vec3 n=normalize(N); if(K==10&&dot(n,V)>0.) n=-n; vec3 c=C; vec2 g=W.xz; float u=abs(n.x)>.7?W.z:W.x, sp=0., far=length(W-eye), fa=clamp(1.4-far/45.,0.,1.);
  if(K==1){ c*=.72+.5*fb(g*.35)+fa*.34*(n2(g*vec2(23.,31.))-.5); c=mix(c,c*vec3(1.2,1.1,.8),n2(g*.13)*.6); }
  else if(K==2) c*=1.-.2*ln(W.y*5.,.06)+.03*n2(vec2(u*3.,W.y*20.));
  else if(K==3) c*=.95+.1*fb(vec2(u,W.y+W.z)*2.);
  else if(K==4){ float r=W.y*4.2; c*=.8+.36*h(floor(vec2(u*3.+floor(r)*.5,r)))*fa+.18*(1.-fa); c*=1.-.35*ln(r,.07)-.16*fa*ln(u*3.+floor(r)*.5,.05); }
  else if(K==5){ vec2 q=abs(n.y)>.5?g*1.15:vec2(u*2.6+.5*mod(floor(W.y*5.),2.),W.y*5.); c*=.88+.2*h(floor(q+.5))*fa+.08*fb(g*3.); c*=1.-.24*max(ln(q.x,.02),ln(q.y,.02)); }
  else if(K==6){ float a=fb(g*1.7),b=fb(g*1.7+vec2(.12,0.)),d=fb(g*1.7+vec2(0.,.12)); n=normalize(vec3((a-b)*1.6,1.,(a-d)*1.6)); vec3 r=reflect(V,n); r.y=abs(r.y); float f=.05+.75*pow(1.-max(dot(n,-V),0.),4.); float w=1.-abs(n2(g*2.6+a*2.)*2.-1.); c=mix(c*(.95+.7*pow(w,7.)),sky(r),f); sp=pow(max(dot(r,sun),0.),180.)*1.5; }
  else if(K==7){ vec3 r=reflect(V,n); r.y=abs(r.y)*.8+.04; float f=.3+.6*pow(1.-max(dot(n,-V),0.),3.); c=mix(c*(.4+.35*n2(vec2(u*.6,W.y*.5))),sky(normalize(r)),f); sp=pow(max(dot(r,sun),0.),90.)*.6; }
  else if(K==8) c*=(.82+.3*n2(vec2(u*1.5+W.z,W.y*28.)))*(1.-.25*ln(abs(n.y)>.5?W.x*6.:W.y*5.,.05));
  else if(K==9) c*=.65+.8*n2(g*14.);
  else if(K==15) c*=.62+.75*fb(vec2(u*2.2+n.x,W.y*2.4+n.z))+fa*.35*(n2(vec2(u+W.z*.7,W.y)*17.)-.5);
  else if(K==11) c*=.82+.3*n2(g*30.)*fa+.14*fb(g*.6);
  else if(K==13) c=mix(c,vec3(.95,.92,.85),step(.5,fract(W.x*1.55)));
  else if(K==14) c*=.72+.42*n2(g*26.)*fa+.28*fb(g*.8);
  vec3 q=L.xyz*.5+.5; float s=1.; if(all(greaterThan(q,vec3(.01)))&&all(lessThan(q,vec3(.99)))){ s=0.; for(int i=0;i<9;i++) s+=texture(sh,vec3(q.xy+(vec2(i%3,i/3)-1.)*.00065,q.z-.0011)); s/=9.; }
  float d=max(dot(n,sun),0.); if(K==10) d=d*.75+.2+.25*max(dot(V,sun),0.);
  vec3 l=mix(vec3(.34,.33,.3),vec3(.5,.56,.64),n.y*.5+.5)+vec3(1.12,1.,.8)*d*s; if(K==6||K==7) l=vec3(.55+.45*s);
  c=c*l+vec3(1.,.93,.8)*sp*s; c=mix(c,vec3(.84,.87,.86),1.-exp(-max(far-34.,0.)*.011)); o=vec4(pow(clamp(c*1.04,0.,1.),vec3(.94)),1.);
}`;
      const mul = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j]; return r; };
      const norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const look = (e, t) => { const f = norm([t[0] - e[0], t[1] - e[1], t[2] - e[2]]), r = norm(cross(f, [0, 1, 0])), u = cross(r, f); return { m:new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, e), -dot(u, e), dot(f, e), 1]), f, r, u }; };
      const SUN = norm([-.5, .78, .62]);
      const mesh = V => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); }); return { a, n:V.length / 10 }; };
      function start(){
        gl = cv.getContext('webgl2', { antialias:true, alpha:false }); if (!gl) return false;
        const make = (v, f) => { const q = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(q, x); }); gl.linkProgram(q); return gl.getProgramParameter(q, gl.LINK_STATUS) ? q : (console.warn(gl.getProgramInfoLog(q)), null); };
        pr = make(VS, FS); sp = make(VS, '#version 300 es\nprecision mediump float; void main(){}'); if (!pr || !sp){ gl = null; return false; }
        ['vp', 'sm', 'o', 'y0', 'eye', 'sun', 'sh'].forEach(k => { U[k] = gl.getUniformLocation(pr, k); S[k] = gl.getUniformLocation(sp, k); });
        depth = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, depth); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 2048, 2048, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
        [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
        fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.enable(gl.DEPTH_TEST); scenes = {}; kinds = {};
        const k = kit(); k.box(0, -100, 0, 200, 200, 200, [1, 1, 1], M.sky); dome = mesh(k.V);
        const b = kit(); b.tube(0, 0, 0, .5, .47, .07, STONE, M.stucco, 20); b.tube(0, .05, 0, .42, .41, .035, [.27, .19, .13], M.soil, 20); bed = mesh(b.V);
        return true;
      }
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; }); cv.addEventListener('webglcontextrestored', () => { if (start()){ stale = true; kick(); } });
      const scene = () => { if (!scenes[place]){ const k = kit(), info = BUILD[place](k); scenes[place] = { ...info, g:mesh(k.V) }; } return scenes[place]; };
      const shape = i => { const id = kind + i % 3; if (!kinds[id]){ const { P, T } = growPlant(kind, i % 3 + 1), V = [], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
        for (let t = 0; t < P.length; t += 9){ const a = P.slice(t, t + 3), b = P.slice(t + 3, t + 6), c = P.slice(t + 6, t + 9), n = cross(sub(b, a), sub(c, a)), l = Math.hypot(...n) || 1, row = Math.floor(T[t / 9 * 6 + 1] * 8), v = .84 + ((t * 7919) % 97) / 97 * .3; for (const p of [a, b, c]) V.push(...p, n[0] / l, n[1] / l, n[2] / l, ...ROWS[row].map(q => q / 255 * v), M.leaf); } kinds[id] = mesh(V); } return kinds[id]; };
      function camera(){
        const s = scene(), [x, y, z, d] = s.cam, a = cv.clientWidth / cv.clientHeight, fit = d * Math.max(1, Math.pow(1.6 / a, .9)) / zoom, up = pitch, e = [x + Math.sin(yaw) * Math.cos(up) * fit, Math.max(.7, y + Math.sin(up) * fit), z + Math.cos(yaw) * Math.cos(up) * fit], T = [x, y + (a < 1 ? .2 : 0), z], L = look(e, T), t = Math.tan(.33), n = .5, f = 420;
        const P = new Float32Array([1 / t / a, 0, 0, 0, 0, 1 / t, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]); cam = { e, t, a, ...L, vp:mul(P, L.m) }; return cam;
      }
      function draw(now){
        const s = scene(), d = Math.min(devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * d), H = Math.round(cv.clientHeight * d); if (!W || !H) return;
        if (cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; }
        const R = 24, c = [s.cam[0], 0, 0], l = look([c[0] + SUN[0] * 60, SUN[1] * 60, c[2] + SUN[2] * 60], c), sm = mul(new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -2 / 119, 0, 0, 0, -121 / 119, 1]), l.m);
        const all = (u, shadow) => {
          const one = (g, x, z, k, r, y) => { gl.uniform4f(u.o, x, z, k, r); gl.uniform1f(u.y0, y); gl.bindVertexArray(g.a); gl.drawArrays(gl.TRIANGLES, 0, g.n); }; one(s.g, 0, 0, 1, 0, 0);
          plants.forEach((p, i) => { const g = Math.min(1, (now - p.t) / 650), k = reduce ? 1 : 1 - Math.pow(1 - Math.max(.02, g), 3), y = lift(p); one(bed, p.x, p.z, Math.max(.75, Math.min(2, tall * .34)) * k, 0, y); one(shape(p.s), p.x, p.z, tall * k, p.s * 2.1, y + .07); });
          if (!shadow){ gl.uniform4f(u.o, cam.e[0], cam.e[2], 1, 0); gl.uniform1f(u.y0, cam.e[1]); gl.bindVertexArray(dome.a); gl.drawArrays(gl.TRIANGLES, 0, dome.n); }
        };
        if (stale){ gl.useProgram(sp); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(S.vp, false, sm); all(S, true); gl.bindFramebuffer(gl.FRAMEBUFFER, null); stale = plants.some(p => now - p.t < 700); }
        camera(); gl.useProgram(pr); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(U.vp, false, cam.vp); gl.uniformMatrix4fv(U.sm, false, sm); gl.uniform3f(U.eye, ...cam.e); gl.uniform3f(U.sun, ...SUN); gl.bindTexture(gl.TEXTURE_2D, depth); all(U);
      }
      const lift = p => place === 'shops' && ((p.z < 1.4) ? .12 : (p.z > 1.7 && p.z < 6.7 && (Math.abs(p.x) < 1.2 || Math.abs(Math.abs(p.x) - 13.4) < 1.1)) ? .17 : 0);
      // Draws only while something is moving, so it rests when the visitor does.
      function frame(now){
        raf = 0; if (!on || page !== 'plan' || document.hidden || !gl) return;
        if (!touched && !reduce){ const t = (now - born) / 1000; tYaw = scene().cam[4] + Math.sin(Math.min(t, 9) / 9 * 6.2832) * .22; if (t < 9) until = now + 400; }
        const m = Math.abs(tYaw - yaw) + Math.abs(tPitch - pitch) + Math.abs(tZoom - zoom); yaw += (tYaw - yaw) * .14; pitch += (tPitch - pitch) * .14; zoom += (tZoom - zoom) * .14; draw(now);
        if (m > .0006 || now < until || stale) raf = requestAnimationFrame(frame);
      }
      const kick = () => { if (!raf) raf = requestAnimationFrame(frame); }, change = () => { stale = true; until = performance.now() + 750; tell(); kick(); };

      // --- plants on the ground
      const free = (x, z) => { const s = scene(), q = s.zone; return x > q[0] && x < q[2] && z > q[1] && z < q[3] && !s.block.some(b => x > b[0] && x < b[2] && z > b[1] && z < b[3]); };
      const ground = (cx, cy) => { const b = cv.getBoundingClientRect(), c = cam || camera(), x = ((cx - b.left) / b.width * 2 - 1) * c.t * c.a, y = (1 - (cy - b.top) / b.height * 2) * c.t, d = [0, 1, 2].map(i => c.f[i] + c.r[i] * x + c.u[i] * y); if (d[1] > -.01) return null; const k = -c.e[1] / d[1]; return [c.e[0] + d[0] * k, c.e[2] + d[2] * k]; };
      const near = (cx, cy) => { if (!cam) return null; const b = cv.getBoundingClientRect(); let best = 34, hit = null; plants.forEach(p => { for (const h of [0, .16, .32, .48]){ const v = [p.x, h * tall, p.z, 1], q = [0, 1, 3].map(r => v.reduce((s, n, c) => s + n * cam.vp[c * 4 + r], 0)), d = Math.hypot((q[0] / q[2] + 1) * b.width / 2 + b.left - cx, (1 - q[1] / q[2]) * b.height / 2 + b.top - cy); if (d < best){ best = d; hit = p; } } }); return hit; };
      let serial = 0;
      const add = (x, z, wait = 0) => plants.push({ x, z, s:serial++, t:performance.now() + wait });
      const layout = () => { const s = scene().spots; return { 'Be the focal point':s.f, 'Screen for privacy':s.s, 'Fill a patio corner':s.c, 'Line a walk or drive':s.l }[plan.a[1]] || s.f; };
      function arrange(){ plants = []; serial = 0; layout().forEach(([x, z], i) => add(x, z, 250 + i * 130)); until = performance.now() + 2200; }
      function another(){ if (plants.length >= 12) return; const s = scene(), q = [...layout(), ...s.spots.l, ...s.spots.s, ...s.spots.c, ...s.spots.f]; const f = q.find(([x, z]) => plants.every(p => Math.hypot(p.x - x, p.z - z) > 1.3)); if (f) add(...f); else { for (let i = 0; i < 80; i++){ const x = s.zone[0] + Math.random() * (s.zone[2] - s.zone[0]), z = s.zone[1] + Math.random() * 9; if (free(x, z)){ add(x, z); break; } } } change(); }

      // --- moving around: drag to turn, drag a plant to move it, tap the ground to add one
      let down = null; const fingers = new Map(), hold = (v, a, b) => Math.max(a, Math.min(b, v));
      const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
      const turn = (a, b) => { touched = true; const c = scene().cam[4]; tYaw = hold(a, c - 1.15, c + 1.15); tPitch = hold(b, .04, .95); kick(); };
      cv.addEventListener('pointerdown', e => { fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2){ down = { pinch:spread(), z:tZoom }; return; } down = { x:e.clientX, y:e.clientY, a:tYaw, b:tPitch, p:near(e.clientX, e.clientY), far:false }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
      cv.addEventListener('pointermove', e => {
        if (!down){ if (e.pointerType === 'mouse') cv.style.cursor = near(e.clientX, e.clientY) ? 'move' : 'grab'; return; }
        if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
        if (down.pinch){ if (fingers.size === 2){ touched = true; tZoom = hold(down.z * spread() / down.pinch, .75, 2.6); kick(); } return; }
        const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) > 6) down.far = true; if (!down.far) return;
        if (down.p){ const g = ground(e.clientX, e.clientY); touched = true; if (g && free(...g)){ [down.p.x, down.p.z] = g; change(); } } else turn(down.a - dx * .006, down.b + dy * .004);
      });
      const lift2 = (e, tap) => { fingers.delete(e.pointerId); const d = down; if (fingers.size) return; down = null; if (!tap || !d || d.pinch || d.far) return; touched = true; if (d.p){ tell('That plant is already there. Drag it to move it, or tap open ground to add another.'); return; } const g = ground(e.clientX, e.clientY); if (g && free(...g)){ if (plants.length < 12){ add(...g); change(); } else tell('That is the most this view can hold.'); } else tell('Tap open ground to add a plant.'); };
      cv.addEventListener('pointerup', e => lift2(e, true)); cv.addEventListener('pointercancel', e => lift2(e, false));
      cv.addEventListener('wheel', e => { if (!e.ctrlKey && !touched) return; e.preventDefault(); touched = true; tZoom = hold(tZoom * Math.exp(-e.deltaY * .0015), .75, 2.6); kick(); }, { passive:false });
      cv.addEventListener('keydown', e => { const k = { ArrowLeft:[-.15, 0], ArrowRight:[.15, 0], ArrowUp:[0, .08], ArrowDown:[0, -.08] }[e.key]; if (!k) return; e.preventDefault(); turn(tYaw + k[0], tPitch + k[1]); });
      $$('[data-simzoom]', root).forEach(b => b.addEventListener('click', () => { touched = true; tZoom = hold(tZoom * +b.dataset.simzoom, .75, 2.6); kick(); }));

      // --- the controls
      const feet = () => Math.max(1, Math.round(tall * 3.281));
      function tell(note){ $('#simCount').textContent = plants.length; $('#simTall').textContent = feet() + ' ft'; $('#simNote').textContent = note || 'Drag to look around. Tap the ground to add a plant, or drag a plant to move it.'; cv.setAttribute('aria-label', 'A 3D ' + PLACES[place].toLowerCase() + ' with ' + plants.length + ' of this plant: ' + PLANTS[kind] + ', about ' + feet() + ' feet tall. Use the arrow keys to look around.'); }
      const row = (id, list, now, fn) => { const b = $(id); b.replaceChildren(...Object.entries(list).map(([k, t]) => { const x = btn('', t, () => { fn(k); [...b.children].forEach(c => c.setAttribute('aria-pressed', c === x)); }); x.setAttribute('aria-pressed', k === now()); return x; })); };
      const settle = () => { const c = scene().cam; tYaw = c[4]; tPitch = c[5]; tZoom = 1; touched = false; born = performance.now(); };
      function go2(k){ place = k; cam = null; settle(); yaw = tYaw - (reduce ? 0 : .25); pitch = tPitch; zoom = reduce ? 1 : .9; arrange(); change(); cv.classList.remove('arrive'); void cv.offsetWidth; cv.classList.add('arrive'); }
      const size = k => { tall = hold(tall * k, .6, 12); change(); };
      $('#simLess').addEventListener('click', () => { plants.pop(); change(); }); $('#simMore').addEventListener('click', another);
      $('#simSmall').addEventListener('click', () => size(1 / 1.18)); $('#simBig').addEventListener('click', () => size(1.18));
      $('#simSend').addEventListener('click', () => sendPlan()); $('#simBack').addEventListener('click', () => go(4, true));
      $('#simPhoto').addEventListener('click', () => { stage.classList.remove('nudge'); trying = kind; pickPhoto(); });
      new ResizeObserver(() => { if (on) kick(); }).observe(cv); document.addEventListener('visibilitychange', kick); window.addEventListener('hashchange', () => setTimeout(kick));
      let nudge = 0, answers = '';
      function show(k){
        const key = JSON.stringify(plan.a.slice(0, 3)), fresh = key !== answers; answers = key; root.hidden = false; $('#planGrid').hidden = true; on = true;
        if (!gl && !start()){ stage.classList.add('none'); $('#simNote').textContent = 'This browser can\u2019t show 3D. You can still send your plan with a quote.'; return; }
        if (fresh){ kind = k; tall = TALL[plan.a[2]] || 3.2; place = FROM[plan.a[0]] || 'home'; go2(place); } else { change(); }
        row('#simPlaces', PLACES, () => place, go2); row('#simPlants', PLANTS, () => kind, x => { kind = x; plants.forEach((p, i) => { p.t = performance.now() + i * 60; }); change(); }); tell();
        clearTimeout(nudge); stage.classList.remove('nudge'); nudge = setTimeout(() => stage.classList.add('nudge'), 1600);
        window.scrollTo(0, 0); $('#simTitle').focus({ preventScroll:true });
      }
      const hide = () => { on = false; clearTimeout(nudge); root.hidden = true; $('#planGrid').hidden = false; };
      return { show, hide, reset(){ answers = ''; }, get on(){ return on; }, get kind(){ return kind; }, spots:() => !answers || !plants.length ? '' : plants.length + ' placed in the ' + PLACES[place].toLowerCase() + ' simulator (tried in 3D: ' + PLANTS[kind] + ', about ' + feet() + ' ft tall)' };
    })();
