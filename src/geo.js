// Oficina de geometria: tudo no jogo é modelado aqui, por código, com cor por vértice.
import { Box3, BufferGeometry, BufferAttribute, Float32BufferAttribute, BoxGeometry, CylinderGeometry, SphereGeometry, IcosahedronGeometry, ConeGeometry, TorusGeometry, PlaneGeometry, Matrix4, Euler, Quaternion, Vector3, Color, mergeGeometries } from '../vendor/three.js';
import { TAU, rng } from './util.js';
const _m = new Matrix4(), _e = new Euler(), _q = new Quaternion(), _p = new Vector3(), _s = new Vector3(), _c = new Color();

export function xf(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  _q.setFromEuler(_e.set(rx, ry, rz)); return g.applyMatrix4(_m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)));
}
// pinta com cor (gradiente opcional de baixo para cima) e balanço de vento
export function paint(g0, col, { col2 = null, sway = 0, jit = 0, seed = 1 } = {}) {
  const g = g0.index ? g0.toNonIndexed() : g0;
  const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), s = new Float32Array(n), r = rng(seed);
  const a = new Color(col), b = col2 != null ? new Color(col2) : null;
  let y0 = 1e9, y1 = -1e9;
  if (b || sway) for (let i = 0; i < n; i++) { const y = p.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; }
  for (let i = 0; i < n; i += 3) {
    const j = 1 + (r() - .5) * jit;
    for (let k = i; k < i + 3 && k < n; k++) {
      _c.copy(a); if (b) _c.lerp(b, (p.getY(k) - y0) / (y1 - y0 || 1));
      c[k * 3] = _c.r * j; c[k * 3 + 1] = _c.g * j; c[k * 3 + 2] = _c.b * j;
      s[k] = typeof sway === 'function' ? sway(p.getX(k), p.getY(k), p.getZ(k)) : sway;
    }
  }
  g.setAttribute('color', new Float32BufferAttribute(c, 3));
  g.setAttribute('sway', new Float32BufferAttribute(s, 1));
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  return g;
}
export function join(list) {
  const l = list.flat(9).filter(Boolean); l.forEach(x => x.deleteAttribute('normal')); let rz = null; if (l.some(x => x.userData.raiz)) { rz = new Float32Array(l.reduce((a, x) => a + x.attributes.position.count, 0) * 4); let i = 0; for (const x of l) { const r = x.userData.raiz; for (let k = 0; k < x.attributes.position.count; k++, i += 4) if (r) rz.set(r, i); } }
  const g = mergeGeometries(l, false); g.userData = {}; if (rz) g.setAttribute('raiz', new Float32BufferAttribute(rz, 4)); l.forEach(x => x.dispose()); g.computeVertexNormals(); return g;
}
// peça alta e fina: marca pé e altura para o cenário poder sumir com ela inteira quando tapa a mãe
const CX = new Box3(), C1 = new Box3(); export function raiz(l, forca) { CX.makeEmpty(); for (const q of l) { q.computeBoundingBox(); CX.union(C1.copy(q.boundingBox)); } const h = CX.max.y - CX.min.y; if (!forca && (h < 1.3 || Math.max(CX.max.x - CX.min.x, CX.max.z - CX.min.z) > 1.7)) return l; const r = [(CX.min.x + CX.max.x) / 2, CX.min.y, (CX.min.z + CX.max.z) / 2, h]; for (const q of l) q.userData.raiz = r; return l; }
// versão de longe: cada pedaço solto (tronco, tufo, folha) é simplificado na sua própria caixa; se perder corpo, fica como era
export function rala(g) {
  const G = g.index ? g.toNonIndexed() : g, p = G.attributes.position.array, n = p.length / 9, M = new Map(), vid = new Int32Array(n * 3), pai = [];
  const raiz = a => { while (pai[a] !== a) a = pai[a] = pai[pai[a]]; return a; };
  for (let v = 0; v < n * 3; v++) { const k = Math.round(p[v * 3] * 500) + ',' + Math.round(p[v * 3 + 1] * 500) + ',' + Math.round(p[v * 3 + 2] * 500); let j = M.get(k); if (j === undefined) { M.set(k, j = pai.length); pai.push(j); } vid[v] = j; }
  for (let t = 0; t < n; t++) { const a = raiz(vid[t * 3]); pai[raiz(vid[t * 3 + 1])] = a; pai[raiz(vid[t * 3 + 2])] = a; }
  const C = new Map(); for (let t = 0; t < n; t++) { const r = raiz(vid[t * 3]); let l = C.get(r); if (!l) C.set(r, l = []); l.push(t); }
  const pos = [], de = [], area = (q, o) => { const a = q[o + 3] - q[o], b = q[o + 4] - q[o + 1], c = q[o + 5] - q[o + 2], d = q[o + 6] - q[o], e = q[o + 7] - q[o + 1], f = q[o + 8] - q[o + 2]; return Math.hypot(b * f - c * e, c * d - a * f, a * e - b * d); };
  for (const l of C.values()) {
    let A = 0, ok = null; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of l) { A += area(p, t * 9); for (let k = 0; k < 9; k++) { const c = k % 3, v = p[t * 9 + k]; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; } }
    if (l.length > 10) for (const N of [2, 3, 4, 6]) {
      const K = new Map(), id = [], S = []; for (const t of l) for (let k = 0; k < 3; k++) { const o = t * 9 + k * 3, key = [0, 1, 2].map(c => Math.round((p[o + c] - lo[c]) / (hi[c] - lo[c] || 1) * N)).join(); let j = K.get(key); if (j === undefined) { K.set(key, j = S.length); S.push([0, 0, 0, 0]); } const s = S[j]; for (let c = 0; c < 3; c++) s[c] += p[o + c]; s[3]++; id.push(j); }
      for (const s of S) for (let c = 0; c < 3; c++) s[c] /= s[3];
      const q = [], d = [], seen = new Set(); let B = 0; l.forEach((t, i) => { const a = id[i * 3], b = id[i * 3 + 1], c = id[i * 3 + 2]; if (a === b || b === c || a === c) return; const k = [a, b, c].sort((x, y) => x - y).join(); if (seen.has(k)) return; seen.add(k); const o = q.length; for (const v of [a, b, c]) q.push(S[v][0], S[v][1], S[v][2]); B += area(q, o); d.push(t * 3, t * 3 + 1, t * 3 + 2); });
      if (B > A * .66) { if (d.length < l.length * 2.4) ok = [q, d]; break; }
    }
    if (ok) { for (const v of ok[0]) pos.push(v); for (const v of ok[1]) de.push(v); } else for (const t of l) for (let k = 0; k < 9; k++) { pos.push(p[t * 9 + k]); if (k < 3) de.push(t * 3 + k); }
  }
  const o = new BufferGeometry(); for (const nm in G.attributes) { if (nm === 'normal') continue; const A = G.attributes[nm], w = A.itemSize, out = nm === 'position' ? new Float32Array(pos) : new A.array.constructor(de.length * w); if (nm !== 'position') de.forEach((v, i) => { for (let q = 0; q < w; q++) out[i * w + q] = A.array[v * w + q]; }); o.setAttribute(nm, new BufferAttribute(out, w, A.normalized)); }
  o.computeVertexNormals(); o.computeBoundingSphere(); return o;
}
export const box = (w, h, d, col, o) => paint(new BoxGeometry(w, h, d), col, o);
export const cyl = (rt, rb, h, col, seg = 7, o) => paint(new CylinderGeometry(rt, rb, h, seg), col, o);
export const cone = (r, h, col, seg = 6, o) => paint(new ConeGeometry(r, h, seg), col, o);
export const ball = (r, col, o = {}) => paint(new IcosahedronGeometry(r, o.d ?? 1), col, o);
export const sph = (r, col, w = 8, h = 6, o) => paint(new SphereGeometry(r, w, h), col, o);
export const tor = (r, t, col, a = 5, b = 12, arc = TAU, o) => paint(new TorusGeometry(r, t, a, b, arc), col, o);
export const quad = (w, h, col, o) => paint(new PlaneGeometry(w, h), col, o);
// bola irregular: copas, pedras
export function blob(r, col, { seed = 1, rough = .22, flat = 1, d = 1, ...o } = {}) {
  const g = new IcosahedronGeometry(r, d), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + rough * (Math.sin(x * 2.3 / r + seed * 1.7) * Math.cos(z * 2.1 / r + seed * 2.9) + Math.sin(y * 2.7 / r + seed));
    p.setXYZ(i, x * k, y * k * flat, z * k);
  }
  return paint(g, col, { jit: .1, seed, ...o });
}
// membro cônico entre dois pontos
const _u = new Vector3(0, 1, 0), _d = new Vector3();
export function limb(a, b, r0, r1, col, seg = 5, o) {
  _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = _d.length();
  const g = new CylinderGeometry(r1, r0, L, seg, 1, false); g.translate(0, L / 2, 0);
  _q.setFromUnitVectors(_u, _d.normalize()); g.applyMatrix4(_m.compose(_p.set(a[0], a[1], a[2]), _q, _s.set(1, 1, 1)));
  return paint(g, col, o);
}
// tubo por uma lista de pontos com raio
export function tube(pts, rad, col, seg = 6, o) {
  const out = [];
  for (let i = 1; i < pts.length; i++) out.push(limb(pts[i - 1], pts[i], typeof rad === 'function' ? rad((i - 1) / (pts.length - 1)) : rad, typeof rad === 'function' ? rad(i / (pts.length - 1)) : rad, col, seg, o));
  return out;
}
// folha/pétala dobrada: fita com nervura, arqueada
export function leaf(len, wid, col, { droop = .6, fold = .25, n = 4, lift = .3, sway = 0, col2 = null, tip = .1 } = {}) {
  const v = []; let px = 0, py = 0, a = lift;
  const st = [];
  for (let i = 0; i <= n; i++) { const t = i / n; const w = wid * Math.sin(Math.PI * Math.pow(t * (1 - tip) + tip * .5, .8)) * .5; st.push([px, py, Math.max(.01, w)]); px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; a -= droop / n * 1.6; }
  for (let i = 0; i < n; i++) {
    const [z0, y0, w0] = st[i], [z1, y1, w1] = st[i + 1];
    for (const s of [1, -1]) {
      const A = [0, y0, z0], B = [0, y1, z1], C = [s * w0, y0 - w0 * fold * 2, z0], D = [s * w1, y1 - w1 * fold * 2, z1];
      const q = s > 0 ? [A, B, C, C, B, D] : [A, C, B, C, D, B]; for (const P of q) v.push(...P);
      const q2 = s > 0 ? [A, C, B, C, D, B] : [A, B, C, C, B, D]; for (const P of q2) v.push(P[0], P[1] - .004, P[2]);
    }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(v, 3));
  return paint(g, col, { col2, sway: sway ? (x, y, z) => sway * z / len : 0, jit: .08 });
}
// casca por seções ao longo de Z: [z, cy, halfW, halfH, expoente]
export function loft(sec, col, { n = 12, capA = true, capB = true, grow = 0 } = {}) {
  const ring = s => {
    const r = []; const e = 2 / (s[4] || 2.6);
    for (let i = 0; i < n; i++) {
      const a = (i + .5) / n * TAU, c = Math.cos(a), k = Math.sin(a);
      r.push([Math.sign(c) * Math.pow(Math.abs(c), e) * (s[2] + grow), s[1] + Math.sign(k) * Math.pow(Math.abs(k), e) * (s[3] + grow), s[0]]);
    } return r;
  };
  const R = sec.map(ring), v = []; const tri = (a, b, c) => v.push(...a, ...b, ...c);
  for (let j = 1; j < R.length; j++) for (let i = 0; i < n; i++) {
    const k = (i + 1) % n, a = R[j - 1][i], b = R[j - 1][k], c = R[j][i], d = R[j][k];
    if ((i + j) & 1) { tri(a, b, c); tri(b, d, c); } else { tri(a, b, d); tri(a, d, c); }
  }
  const cap = (r, s, f) => { const m = [0, s[1], s[0] + f * grow]; for (let i = 0; i < n; i++) { const k = (i + 1) % n; f > 0 ? tri(m, r[i], r[k]) : tri(m, r[k], r[i]); } };
  if (capA) cap(R[0], sec[0], -1); if (capB) cap(R[R.length - 1], sec[sec.length - 1], 1);
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(v, 3));
  return paint(g, col);
}
