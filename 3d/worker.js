// Turns one photo into a depth map on the visitor's own device. The photo is never uploaded.
import * as ort from './ort.mjs';
const here = new URL('./', import.meta.url).href, MEAN = [.485, .456, .406], STD = [.229, .224, .225];
let session;
async function bytes(files){
  const rs = await Promise.all(files.map(([f]) => fetch(here + f)));
  if (rs.some(r => !r.ok)) throw new Error('missing 3D files');
  const total = files.reduce((n, f) => n + f[1], 0); let got = 0;
  return Promise.all(rs.map(async r => {
    const rd = r.body.getReader(), parts = []; let n = 0;
    for (;;){ const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; got += value.length; postMessage({ load: Math.min(1, got / total) }); }
    const out = new Uint8Array(n); let o = 0; for (const p of parts){ out.set(p, o); o += p.length; } return out;
  }));
}
async function depth(bmp, sx, sy, sw, sh){
  const k = 518 / Math.min(sw, sh), w = Math.round(sw * k / 14) * 14, h = Math.round(sh * k / 14) * 14;
  const cx = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); cx.imageSmoothingQuality = 'high'; cx.drawImage(bmp, sx, sy, sw, sh, 0, 0, w, h);
  const px = cx.getImageData(0, 0, w, h).data, n = w * h, x = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (px[i * 4 + c] / 255 - MEAN[c]) / STD[c];
  const out = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, h, w]) });
  return { w, h, d: out[session.outputNames[0]].data };
}
const at = (m, u, v) => {
  const x = Math.min(m.w - 1.001, Math.max(0, u * m.w - .5)), y = Math.min(m.h - 1.001, Math.max(0, v * m.h - .5)), i = x | 0, j = y | 0, a = x - i, b = y - j, o = j * m.w + i;
  return (m.d[o] * (1 - a) + m.d[o + 1] * a) * (1 - b) + (m.d[o + m.w] * (1 - a) + m.d[o + m.w + 1] * a) * b;
};
onmessage = async ({ data: { bmp, large, grid } }) => {
  try {
    if (!session){
      const [wasm, model] = await bytes([['ort.wasm', 14848852], ['depth.onnx', 27258801]]);
      ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = wasm.buffer;
      session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] });
    }
    const W = bmp.width, H = bmp.height, passes = large ? 5 : 1; let t = performance.now();
    postMessage({ pass: 0, passes });
    const base = await depth(bmp, 0, 0, W, H);
    postMessage({ pass: 1, passes, ms: performance.now() - t });
    const k = grid / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k), d = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = at(base, (x + .5) / w, (y + .5) / h);
    if (large){
      // four closer looks, each lined up with the whole picture, then blended in
      const sum = d.map(v => v * .15), wt = new Float32Array(w * h).fill(.15), T = .6;
      for (let q = 0; q < 4; q++){
        t = performance.now();
        const u0 = q % 2 ? 1 - T : 0, v0 = q > 1 ? 1 - T : 0, m = await depth(bmp, u0 * W, v0 * H, T * W, T * H);
        const x0 = Math.floor(u0 * w), x1 = Math.min(w, Math.ceil((u0 + T) * w)), y0 = Math.floor(v0 * h), y1 = Math.min(h, Math.ceil((v0 + T) * h));
        let n = 0, a = 0, b = 0, aa = 0, ab = 0;
        const each = f => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++){ const u = ((x + .5) / w - u0) / T, v = ((y + .5) / h - v0) / T; f(y * w + x, at(m, u, v), u, v); } };
        each((i, z) => { n++; a += z; b += d[i]; aa += z * z; ab += z * d[i]; });
        const den = n * aa - a * a, s = den > 1e-6 ? (n * ab - a * b) / den : 0, o = (b - s * a) / n;
        if (s > 0) each((i, z, u, v) => {
          const f = Math.min(1, (u0 ? u : 1 - u) * 3.2, (v0 ? v : 1 - v) * 3.2); if (f > 0){ sum[i] += f * Math.max(0, s * z + o); wt[i] += f; }
        });
        postMessage({ pass: q + 2, passes, ms: performance.now() - t });
      }
      for (let i = 0; i < d.length; i++) d[i] = sum[i] / wt[i];
    }
    bmp.close(); postMessage({ done: true, w, h, d }, [d.buffer]);
  } catch (e) { postMessage({ error: String(e && e.message || e) }); }
};
