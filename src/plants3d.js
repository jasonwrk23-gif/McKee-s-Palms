    // --- plants a visitor can stand in their model: shapes built from triangles, one unit tall
    const PLANTS = { bismarck:'Bismarck palm', medfan:'Mediterranean fan palm', bamboo:'Bamboo', feather:'Feather palm' };
    const ROWS = [[134, 150, 142], [88, 112, 66], [98, 122, 62], [122, 102, 80], [142, 146, 84], [78, 106, 58]];   // silver, fan green, leaf green, trunk, cane, feather green
    function growPlant(kind, seed){
      const P = [], T = []; let s = seed * 7919 + 17; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, r2 = a => (rnd() * 2 - 1) * a;
      const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
      const tri = (a, b, c, row, dim = 1) => { let n = unit(cross(add(b, a, -1), add(c, a, -1))); if (n[2] < 0) n = n.map(v => -v); const l = (.5 + .5 * Math.max(0, n[0] * -.35 + n[1] * .75 + n[2] * .55)) * dim; P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) T.push(Math.min(.97, Math.max(.03, l)), (row + .5) / 8); };
      const stem = (a, b, ra, rb, row, bands = 1, n = 7) => { for (let k = 0; k < bands; k++){ const A = add(a, add(b, a, -1), k / bands), B = add(a, add(b, a, -1), (k + 1) / bands), r0 = ra + (rb - ra) * k / bands, r1 = ra + (rb - ra) * (k + 1) / bands, bulge = bands > 1 ? 1.16 : 1, d = .72 + rnd() * .3;
        for (let i = 0; i < n; i++){ const p = i / n * 6.283, q = (i + 1) / n * 6.283, v = (o, r, t) => [o[0] + Math.cos(t) * r, o[1], o[2] + Math.sin(t) * r]; const a0 = v(A, r0, p), a1 = v(A, r0, q), b0 = v(B, r1 * bulge, p), b1 = v(B, r1 * bulge, q); tri(a0, a1, b0, row, d); tri(a1, b1, b0, row, d); } } };
      const aim = (az, el) => [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)];
      const fan = (o, dir, stalk, len, row) => {
        const side = unit(cross(dir, [0, 1, .01])), up = unit(cross(side, dir)), hub = add(add(o, dir, stalk), [0, -stalk * .16, 0]), w = len * .012;
        tri(add(o, side, w), add(o, side, -w), hub, row, .8);
        for (let i = 0; i < 18; i++){
          const t = (i / 17 - .5) * 4.1, ray = unit(add(add(dir.map(v => v * Math.cos(t)), side, Math.sin(t)), up, .16 + r2(.06))), l = len * (.8 + .2 * Math.cos(t)) * (.92 + rnd() * .12), sd = unit(cross(ray, up)), m = add(hub, ray, l * .56), tip = add(add(hub, ray, l), [0, -l * .13, 0]), d = .8 + rnd() * .3;
          tri(hub, add(m, sd, l * .07), tip, row, d); tri(hub, tip, add(m, sd, -l * .07), row, d * .84);
        }
      };
      const plume = (o, az, el, len, row) => {
        let p = o, e = el; const n = 13, st = len / n, side = [-Math.sin(az), 0, Math.cos(az)];
        for (let i = 0; i < n; i++){
          const d = aim(az, e), q = add(p, d, st), l = len * .3 * Math.sin(Math.PI * Math.min(1, .16 + i / n * .84)); tri(add(p, side, len * .008), add(p, side, -len * .008), q, row, .75);
          for (const k of [-1, 1]) for (const h of [0, .5]){ const b = add(p, d, st * h), t = add(add(add(b, side, k * l * .8), d, l * .45), [0, -l * (.42 + rnd() * .16), 0]); tri(b, add(b, d, st * .42), t, row, .78 + rnd() * .34); }
          p = q; e -= .15 + i * .006;
        }
      };
      const crown = (n, lo, hi, f) => { for (let i = 0; i < n; i++) f(i * 2.39996 + r2(.2), hi - (hi - lo) * Math.pow(i / (n - 1), .85) + r2(.07)); };
      if (kind === 'bismarck'){ const top = [0, .5, 0]; stem([0, -.02, 0], top, .05, .042, 3, 13); crown(24, -.5, 1.35, (a, e) => fan(top, aim(a, e), .15, .3, 0)); }
      else if (kind === 'medfan') [[0, .46, 0], [.2, .3, .08], [-.19, .34, .03], [.05, .2, .2], [-.08, .24, -.18]].forEach(t => { stem([t[0] * .3, -.02, t[2] * .3], t, .028, .032, 3, 9); crown(15, -.4, 1.3, (a, e) => fan(t, aim(a, e), .11, .17, 1)); });
      else if (kind === 'feather'){ const top = [r2(.02), .64, r2(.02)]; stem([0, -.02, 0], top, .03, .02, 3, 20); crown(19, -.25, 1.25, (a, e) => plume(top, a, e, .46, 5)); }
      else for (let c = 0; c < 26; c++){
        const a = rnd() * 6.283, r = Math.sqrt(rnd()), h = .68 + rnd() * .3, b = [Math.cos(a) * r * .17, -.02, Math.sin(a) * r * .1], t = [b[0] * 1.9 + r2(.03), h, b[2] * 1.9 + r2(.03)]; stem(b, t, .0085, .005, 4, 9, 5);
        for (let i = 0; i < 26; i++){ const k = .24 + rnd() * .8, o = add(b, add(t, b, -1), Math.min(1, k)), d = aim(rnd() * 6.283, -.35 + r2(.5)), l = .07 + rnd() * .055, w = unit(cross(d, [0, 1, .1])), m = add(o, d, l * .45); tri(o, add(m, w, l * .11), add(o, d, l), 2, .8 + rnd() * .35); tri(o, add(o, d, l), add(m, w, -l * .11), 2, .68 + rnd() * .3); }
      }
      return { P, T };
    }
    let pal = null, pvao = null, pcount = 0;
    const HEIGHT = { 'Nursery can':.16, 'Mid-size':.34, 'Large, field-grown':.6 };
    function plantAll(){
      pcount = 0; if (!trying || !model || !gl) return;
      const P = [], T = [];
      pins.forEach((p, i) => { const [x, y, z] = spot(p.u, p.v), g = growPlant(trying, i + 1), h = tall * model.Y * Math.sqrt(-z), f = 1 - .02; for (let k = 0; k < g.P.length; k += 3) P.push(x * f + g.P[k] * h, y * f + g.P[k + 1] * h, z * f + g.P[k + 2] * h); for (const v of g.T) T.push(v); });
      if (!P.length) return;
      if (!pal){
        const W = 64, px = new Uint8Array(W * 8 * 4); for (let r = 0; r < 8; r++) for (let x = 0; x < W; x++){ const c = ROWS[r] || ROWS[0], k = .2 + x / W * .98, o = (r * W + x) * 4; for (let i = 0; i < 3; i++) px[o + i] = Math.min(255, c[i] * k); px[o + 3] = 255; }
        pal = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, pal); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, 8, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      }
      if (pvao) gl.deleteVertexArray(pvao); pvao = gl.createVertexArray(); gl.bindVertexArray(pvao);
      [[0, 3, P], [1, 2, T]].forEach(([i, n, a]) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
      pcount = P.length / 3;
    }
