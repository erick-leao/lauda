// Só muda no arquivo o que foi editado: a = original, n = o mesmo texto como o editor escreveria, b = depois da edição.
const diffL = (x, y) => {
  const out = [], go = (a0, a1, b0, b1) => {
    while (a0 < a1 && b0 < b1 && x[a0] === y[b0]) { a0++; b0++; }
    while (a1 > a0 && b1 > b0 && x[a1 - 1] === y[b1 - 1]) { a1--; b1--; }
    if (a0 === a1 && b0 === b1) return; if (a0 === a1 || b0 === b1) { out.push([a0, a1, b0, b1]); return; }
    const w = a1 - a0, h = b1 - b0;
    if (w * h <= 250000) {
      const T = new Uint32Array((w + 1) * (h + 1)), W = h + 1;
      for (let i = w - 1; i >= 0; i--) for (let j = h - 1; j >= 0; j--) T[i * W + j] = x[a0 + i] === y[b0 + j] ? T[(i + 1) * W + j + 1] + 1 : Math.max(T[(i + 1) * W + j], T[i * W + j + 1]);
      let i = 0, j = 0, p = 0, q = 0; const cut = () => { if (i > p || j > q) out.push([a0 + p, a0 + i, b0 + q, b0 + j]); };
      while (i < w && j < h) { if (x[a0 + i] === y[b0 + j]) { cut(); i++; j++; p = i; q = j; } else if (T[(i + 1) * W + j] >= T[i * W + j + 1]) i++; else j++; }
      i = w; j = h; cut(); return;
    }
    const at = new Map(); for (let j = b0; j < b1; j++) at.set(y[j], at.has(y[j]) ? -1 : j); const seen = new Map(); for (let i = a0; i < a1; i++) seen.set(x[i], (seen.get(x[i]) || 0) + 1);
    const L = []; for (let i = a0; i < a1; i++) { const j = at.get(x[i]); if (j >= 0 && seen.get(x[i]) === 1 && (!L.length || j > L[L.length - 1][1])) L.push([i, j]); }
    if (!L.length) { out.push([a0, a1, b0, b1]); return; } let p = a0, q = b0; for (const [i, j] of L) { go(p, i, q, j); p = i + 1; q = j + 1; } go(p, a1, q, b1);
  }; go(0, x.length, 0, y.length); return out;
};
const junta = (a, n, b) => {
  if (a === n) return b; if (n === b) return a; const A = a.split('\n'), N = n.split('\n'), B = b.split('\n'), O = diffL(N, A), E = diffL(N, B), out = [];
  const near = (p, q) => p[0] < q[1] && q[0] < p[1] || (p[0] === p[1] || q[0] === q[1]) && p[0] <= q[1] && q[0] <= p[1]; let k = 0, i = 0, j = 0, db = 0;
  while (i < O.length || j < E.length) {
    const o = O[i], e = E[j];
    if (o && (!e || o[0] <= e[0]) && !(e && near(o, e))) { while (k < o[0]) out.push(N[k++]); for (let q = o[2]; q < o[3]; q++) out.push(A[q]); k = o[1]; i++; continue; }
    if (e && !(o && near(o, e))) { while (k < e[0]) out.push(N[k++]); for (let q = e[2]; q < e[3]; q++) out.push(B[q]); k = e[1]; db = e[3] - e[1]; j++; continue; }
    let lo = Math.min(o[0], e[0]), hi = Math.max(o[1], e[1]), any = true, d1 = db; i++; j++; d1 = e[3] - e[1];
    while (any) { any = false; while (i < O.length && near(O[i], [lo, hi])) { hi = Math.max(hi, O[i][1]); i++; any = true; } while (j < E.length && near(E[j], [lo, hi])) { hi = Math.max(hi, E[j][1]); d1 = E[j][3] - E[j][1]; j++; any = true; } }
    while (k < lo) out.push(N[k++]); for (let q = lo + db; q < hi + d1; q++) out.push(B[q]); k = hi; db = d1;
  }
  while (k < N.length) out.push(N[k++]); return out.join('\n');
};
