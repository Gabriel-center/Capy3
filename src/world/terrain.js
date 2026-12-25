// O mundo assado: uma única grade de altura, bioma, cor e água. Física, desenho, plantio e mapa leem daqui.
import * as T from '../../vendor/three.js';
import { clamp, lerp, smooth, fbm, noise, dist2, hash } from '../util.js';
import { U, Q, NOISE_GLSL, CLOUD_GLSL } from '../env.js';

export const X0 = -400, Z0 = -380, CELL = 2, NX = 401, NZ = 451;
export const X1 = X0 + (NX - 1) * CELL, Z1 = Z0 + (NZ - 1) * CELL;
const N = NX * NZ;
export const H = new Float32Array(N), WL = new Float32Array(N).fill(-99), WID = new Uint8Array(N);
export const FX = new Float32Array(N), FZ = new Float32Array(N), BIO = new Uint8Array(N), GRASS = new Float32Array(N), COL = new Uint8Array(N * 4), PATH = new Float32Array(N);

export const B = { campina: 0, mata: 1, cerrado: 2, pantanal: 3, serra: 4, lencois: 5, mar: 6 };
export const REG = [
  { id: 'campina', x: 0, z: 60, r: 150 }, { id: 'mata', x: -240, z: -35, r: 128 }, { id: 'cerrado', x: 245, z: -5, r: 128 },
  { id: 'pantanal', x: -205, z: 232, r: 124 }, { id: 'serra', x: -5, z: -270, r: 142 }, { id: 'lencois', x: 185, z: 268, r: 128 },
];
export const LAKE = { x: 0, z: 0, r: 35, level: 6.5 };
export const ISLE = { x: 112, z: 463, r: 24 };
// nascentes: [x, z, raio, nível, bioma]
export const SPRINGS = [
  { id: 'campina', x: 92, z: 92, r: 11, level: 8.6 }, { id: 'mata', x: -279, z: -64, r: 13, level: 14 },
  { id: 'cerrado', x: 292, z: -52, r: 12, level: 18.2 }, { id: 'pantanal', x: -262, z: 262, r: 13, level: 2.1 },
  { id: 'serra', x: -40, z: -294, r: 14, level: 50 }, { id: 'lencois', x: 232, z: 306, r: 14, level: 4.4 },
];
const PONDS = [
  { id: 1, x: LAKE.x, z: LAKE.z, r: LAKE.r, level: LAKE.level, deep: 3.6 },
  ...SPRINGS.map((s, i) => ({ id: 2 + i, x: s.x, z: s.z, r: s.r, level: s.level, deep: 2.2 })),
  { id: 8, x: -52, z: 128, r: 13, level: 7.4, deep: 1.9 }, { id: 9, x: 214, z: 48, r: 12, level: 17.2, deep: 1.7 },
  { id: 10, x: 88, z: -62, r: 10, level: 10.4, deep: 1.7 },
];
// rios: id de água e pontos [x, z, nível, meia largura]
export const RIVERS = [
  { id: 12, key: 'serra', p: [[-40, -282, 49.6, 3], [-48, -267, 49.5, 3], [-56, -250, 45, 3], [-44, -222, 40, 3.2], [-41, -214, 39.4, 3.4], [-39, -207, 25, 4.2], [-37, -198, 24.4, 6], [-30, -165, 18, 3.6], [-46, -122, 13, 3.6], [-26, -78, 9.4, 3.8], [-10, -40, 6.8, 4.2], [-6, -28, 6.5, 5]] },
  { id: 13, key: 'mata', p: [[-338, -98, 30, 2.6], [-304, -76, 27, 3], [-296, -71, 26.4, 3.2], [-289, -67, 14.2, 4.5], [-279, -64, 14, 7], [-257, -56, 13.96, 4], [-238, -48, 12, 3.4], [-190, -18, 10.4, 3.6], [-130, -26, 9, 3.8], [-70, -10, 7.6, 4], [-30, -2, 6.5, 5]] },
  { id: 14, key: 'lago', p: [[-7, 22, 6.5, 4.5], [-10, 31, 6.5, 4.5], [-34, 74, 5.6, 4], [-78, 104, 4.6, 4], [-102, 150, 3.4, 4.4], [-140, 188, 1.9, 5], [-158, 205, 1.3, 7]] },
  { id: 15, key: 'pantanal', p: [[-186, 296, 1.2, 8], [-172, 345, .8, 8], [-168, 392, .1, 10]] },
];
export const PANT = 20, LENC = 21, SEA = 22;
export const waterOff = new Float32Array(32);        // nível de cada água (sobe e desce com a história)
export const PATHS = [
  [[0, 40], [18, 62], [40, 78], [70, 86], [84, 84]], [[0, 40], [-4, 92], [8, 150], [40, 210], [96, 256], [150, 276], [206, 296]],
  [[36, 8], [80, 2], [130, 10], [180, 4], [222, 4], [262, -28], [282, -44]], [[-36, 10], [-86, 22], [-140, 8], [-186, 2], [-232, -30], [-262, -52]],
  [[6, -36], [4, -80], [22, -130], [2, -176], [26, -214], [2, -246], [-22, -282]], [[-22, 96], [-66, 142], [-110, 180], [-168, 224], [-214, 244], [-246, 256]],
  [[150, 276], [132, 330], [96, 362]], [[262, -28], [288, 26], [262, 76]], [[-186, 2], [-202, 52], [-250, 66]], [[26, -214], [74, -238], [98, -268]],
];
export const LIGHTHOUSE = { x: 96, z: 366 };

const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), t]; };
export function weights(x, z, out = [0, 0, 0, 0, 0, 0]) {
  // longe da borda de um bioma o ruído não muda nada: só se calcula onde importa
  let s = 0, n = 99;
  for (let i = 1; i < 6; i++) { const r = REG[i], dx = x - r.x, dz = z - r.z, R = r.r + 51; if (dx * dx + dz * dz > R * R) { out[i] = 0; continue; } if (n === 99) n = noise(x * .016, z * .016, 5) * 20 + noise(x * .05, z * .05, 6) * 6; s += out[i] = smooth(r.r + 24, r.r - 26, dist2(x, z, r.x, r.z) + n); }
  if (s > 1) { for (let i = 1; i < 6; i++) out[i] /= s; s = 1; } out[0] = 1 - s; return out;
}
const shore = x => 372 + noise(x * .012, 3, 8) * 16 + noise(x * .04, 7, 8) * 5;
function rawH(x, z, w) {
  const big = fbm(x * .009, z * .009, 3, 1), mid = fbm(x * .028, z * .028, 2, 2);
  let h = w[0] * (8.8 + big * 5 + mid * 1.7);
  if (w[1]) h += w[1] * (12 + big * 9 + mid * 4.5 + smooth(-300, -370, x) * 16);
  if (w[2]) {
    let c = 18.4 + big * 2.6 + mid * .9;
    for (const m of MESAS) { const d = dist2(x, z, m[0], m[1]) + noise(x * .09, z * .09, 4) * 4; c = Math.max(c, lerp(c, m[3], smooth(m[2] + 5, m[2] - 1, d))); }
    h += w[2] * c;
  }
  if (w[3]) h += w[3] * (1.95 + mid * 1.9 + big * 1.1);
  if (w[4]) {
    const t = clamp((-118 - z) / 190); let c = 10 + Math.pow(t, .92) * 43 + big * 5 + mid * 2.4;
    const st = c / 7, f = st - Math.floor(st); c = lerp(c, (Math.floor(st) + smooth(.12, .7, f)) * 7, .4);
    c += smooth(90, 20, dist2(x, z, 96, -290)) * 15; h += w[4] * c;
  }
  if (w[5]) {
    const u = x * .034 + z * .021 + big * 1.4, v = u - Math.floor(u), r0 = v < .72 ? v / .72 : (1 - v) / .28, ridge = clamp((r0 - .3) / .7);
    h += w[5] * (3.7 + ridge * ridge * (3 - 2 * ridge) * 9.5 + mid * 3.2);   // vales largos: lagoas de verdade entre as dunas
  }
  // bordas do mundo: serras a norte, leste e oeste
  const e = Math.max(smooth(-346, -396, x), smooth(346, 396, x), smooth(-330, -376, z));
  h += e * (42 + big * 24 + mid * 10) * smooth(400, 330, z);
  return h;
}
const MESAS = [[196, -72, 17, 33], [330, 44, 21, 38], [250, 92, 13, 29]];

const POND_BANK = 4, RIV_BANK = 3, perto = (x, z, p, r) => { const a = x - p.x, b = z - p.z; return a < r && a > -r && b < r && b > -r; };
const PRAIA = []; const praia = i => PRAIA[i] ??= shore(X0 + i * CELL);
for (const r of RIVERS) { const X = r.p.map(q => q[0]), Z = r.p.map(q => q[1]); r.cx = [Math.min(...X) - 28, Math.max(...X) + 28, Math.min(...Z) - 28, Math.max(...Z) + 28]; }
function carve(x, z, h, i) {
  const sh = praia(i % NX), s = smooth(sh - 34, sh + 6, z);
  if (s > 0) { h = lerp(h, .7, s); if (z > sh) h = .7 - (z - sh) * .17; if (z > sh - 12) { WID[i] = SEA; WL[i] = 0; } }
  if (perto(x, z, LIGHTHOUSE, 25)) { const cape = smooth(24, 9, dist2(x, z, LIGHTHOUSE.x, LIGHTHOUSE.z)); if (cape > 0) h = lerp(h, 6.6, cape); }
  if (perto(x, z, ISLE, ISLE.r + 18)) { const isl = dist2(x, z, ISLE.x, ISLE.z) + noise(x * .12, z * .12, 9) * 3; if (isl < ISLE.r + 14) h = Math.max(h, lerp(5, -7, smooth(4, ISLE.r + 12, isl))); }
  h = Math.max(h, -9); let rb = 1e9;
  for (const r of RIVERS) {
    const q = r.cx; if (x < q[0] || x > q[1] || z < q[2] || z > q[3]) continue;
    let bd = 1e9, bt = 0, bk = 0;
    for (let k = 1; k < r.p.length; k++) {
      const a = r.p[k - 1], b = r.p[k];
      if (x < Math.min(a[0], b[0]) - 28 || x > Math.max(a[0], b[0]) + 28 || z < Math.min(a[1], b[1]) - 28 || z > Math.max(a[1], b[1]) + 28) continue;
      const [d0, t] = segD(x, z, a, b), dd = d0 - lerp(a[3], b[3], t); if (dd < bd) { bd = dd; bt = t; bk = k; }
    }
    if (bd > 20) continue;
    const a = r.p[bk - 1], b = r.p[bk], w = lerp(a[3], b[3], bt), lv = lerp(a[2], b[2], bt), d = bd + noise(x * .15, z * .15, 3) * .8;
    const fall = Math.abs(a[2] - b[2]) > 8, bank = lv + .55, bed = lv - 1.5 * smooth(0, -w * .8, d);
    h = d < 0 ? (d < -w * .2 || fall ? bed : clamp(h, bed, bed + .2)) : lerp(bank, h, smooth(RIV_BANK * .3, fall ? 7 : 18, d));
    if (d < .6) rb = Math.min(rb, bed);
    if ((d < .9 || d < 4 && h > lv - .1) && WL[i] < lv) { WID[i] = r.id; WL[i] = lv; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); FX[i] = (b[0] - a[0]) / L; FZ[i] = (b[1] - a[1]) / L; }
  }
  for (const p of PONDS) {
    if (!perto(x, z, p, p.r * 1.22 + 23)) continue;
    const a = Math.atan2(z - p.z, x - p.x), R = p.r * (1 + .1 * Math.sin(a * 2 + p.id) + .07 * Math.sin(a * 3 - p.id * 2) + .04 * Math.sin(a * 5 + p.id));
    const d = dist2(x, z, p.x, p.z) - R; if (d > 22) continue;
    if (d < 0) h = p.level + .5 - (p.deep + .5) * smooth(0, -R * .62, d);
    else { const t = smooth(POND_BANK * .4, 20, d); let k = t; if (WID[i] >= 12 && WID[i] < 16) k = 1; h = lerp(p.level + .5 + d * .03, h, k); }
    if (rb < 1e8 && p.id === 1) h = Math.min(h, Math.max(rb, p.level - 1.5));
    if (d < 5 && !(d > 0 && rb < 1e8)) { WID[i] = p.id; WL[i] = p.level; if (d < -1) { FX[i] = FZ[i] = 0; } }
  }
  return h;
}

const C = hex => { const c = new T.Color(hex).convertLinearToSRGB(); return [c.r, c.g, c.b]; };
const PAL = { g0: [C(0x86b84f), C(0x6fa545)], g1: [C(0x4f8a3c), C(0x3d7434)], g2: [C(0xd9b356), C(0xc2a04a)], g3: [C(0x8fbf52), C(0x6ea64e)], g4: [C(0x9db968), C(0x7fa35c)], g5: [C(0xf6ead0), C(0xeadbb8)],
  rock: C(0x9a8f86), red: C(0xc27a4e), sand: C(0xead6a4), path: C(0xcfa775), mud: C(0x8b7350), leaf: C(0x6a6a35) };

export async function bake(progress) {
  const w = [0, 0, 0, 0, 0, 0];
  const raw = new Uint8Array(N);
  for (let j = 0; j < NZ; j++) {
    for (let i = 0; i < NX; i++) {
      const k = j * NX + i, x = X0 + i * CELL, z = Z0 + j * CELL;
      weights(x, z, w); H[k] = carve(x, z, rawH(x, z, w), k);
      let b = 0; for (let q = 1; q < 6; q++) if (w[q] > w[b]) b = q; raw[k] = b;
      if (WID[k] === 0) {
        if (w[3] > .3) { WID[k] = PANT; WL[k] = 1.6; } else if (w[5] > .45) { WID[k] = LENC; WL[k] = 4.5; }
      }
      if (z > 392) b = B.mar; BIO[k] = b;
    }
    if (j % 60 === 0) { progress?.(.05 + j / NZ * .45); await 0; if (j % 120 === 0) await new Promise(r => setTimeout(r)); }
  }
  // margem: onde uma lagoa ia acabar em linha reta sobre chão mais baixo, sobe um cordão de areia e a água ganha praia
  { const vaza = []; for (let j = 5; j < NZ - 5; j++) for (let i = 5; i < NX - 5; i++) { const k = j * NX + i, id = WID[k]; if (id !== PANT && id !== LENC || H[k] > WL[k]) continue; for (const o of [1, -1, NX, -NX]) { const q = k + o; if (WID[q] !== id && !(WID[q] >= 12 && WID[q] < 16) && H[q] < WL[k] + .3 && WL[q] < WL[k] - .3) { vaza.push(i + (o === 1 ? .5 : o === -1 ? -.5 : 0), j + (o === NX ? .5 : o === -NX ? -.5 : 0), WL[k]); break; } } }
    for (let n = 0; n < vaza.length; n += 3) { const ci = vaza[n], cj = vaza[n + 1], wl = vaza[n + 2]; for (let j = Math.ceil(cj - 5); j <= cj + 5; j++) for (let i = Math.ceil(ci - 5); i <= ci + 5; i++) { const q = j * NX + i, d = Math.hypot(i - ci, j - cj) * CELL; if (WID[q] >= 12 && WID[q] < 16) continue; const y = wl + .75 + noise(i * .3, j * .3, 41) * .3 - (d < 3 ? d * d * .06 : .54 + (d - 3) * .4); if (y > H[q]) H[q] = y; } } }
  // trilhas
  for (const p of PATHS) for (let q = 1; q < p.length; q++) {
    const a = p[q - 1], b = p[q], i0 = ((Math.min(a[0], b[0]) - 5 - X0) / CELL) | 0, i1 = ((Math.max(a[0], b[0]) + 5 - X0) / CELL) | 0, j0 = ((Math.min(a[1], b[1]) - 5 - Z0) / CELL) | 0, j1 = ((Math.max(a[1], b[1]) + 5 - Z0) / CELL) | 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X0 + i * CELL, z = Z0 + j * CELL, d = segD(x, z, a, b)[0] + noise(x * .2, z * .2, 11) * .9; PATH[j * NX + i] = Math.max(PATH[j * NX + i], smooth(3.1, 1.2, d)); }
  }
  // cores e densidade de capim
  const mix = (o, c, t) => { o[0] += (c[0] - o[0]) * t; o[1] += (c[1] - o[1]) * t; o[2] += (c[2] - o[2]) * t; };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = X0 + i * CELL, z = Z0 + j * CELL, h = H[k];
    const hx = H[k + (i < NX - 1 ? 1 : 0)] - H[k - (i ? 1 : 0)], hz = H[k + (j < NZ - 1 ? NX : 0)] - H[k - (j ? NX : 0)], sl = Math.hypot(hx, hz) / (2 * CELL);
    weights(x, z, w); const n = noise(x * .045, z * .045, 21) * .5 + .5, n2 = noise(x * .17, z * .17, 22);
    const c = [0, 0, 0]; let g = 0;
    for (let q = 0; q < 6; q++) if (w[q] > .01) { const P = PAL['g' + q]; for (let a = 0; a < 3; a++) c[a] += w[q] * lerp(P[0][a], P[1][a], n); g += w[q] * [1, .55, 1.25, 1.3, .7, 0][q]; }
    g *= .62 + n * .5; const v = 1 + n2 * .05; c[0] *= v; c[1] *= v; c[2] *= v;
    if (w[1] > .4) mix(c, PAL.leaf, w[1] * .4 * smooth(.45, .8, noise(x * .09, z * .09, 31) * .5 + .5));
    const steep = smooth(.62, .95, sl); mix(c, w[2] > .4 ? PAL.red : PAL.rock, steep * (1 - w[5])); g *= 1 - steep;
    mix(c, PAL.path, PATH[k] * .85 * (1 - w[5])); g *= 1 - PATH[k];
    const over = WL[k] > -50 ? h - WL[k] : 9;
    if (over < 1.1) { const s = w[3] > .4 ? smooth(.32, .02, over) : smooth(1.1, .35, over); mix(c, w[3] > .4 || w[1] > .4 ? PAL.mud : PAL.sand, s * .85); g *= 1 - s; }
    const sh = praia(i); if (z > sh - 26) { const s = smooth(sh - 26, sh - 14, z); mix(c, PAL.sand, s); g *= 1 - s; }
    if (perto(x, z, ISLE, 15) && dist2(x, z, ISLE.x, ISLE.z) < 15) { mix(c, PAL.g0[0], .8); g = .8; }
    GRASS[k] = clamp(g, 0, 1.3);
    COL[k * 4] = clamp(c[0]) * 255; COL[k * 4 + 1] = clamp(c[1]) * 255; COL[k * 4 + 2] = clamp(c[2]) * 255; COL[k * 4 + 3] = clamp(g / 1.3) * 255;
  }
  progress?.(.6);
}

// ---- consultas rápidas ----
export function height(x, z) {
  const fx = clamp((x - X0) / CELL, 0, NX - 1.001), fz = clamp((z - Z0) / CELL, 0, NZ - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * NX + i;
  // mesma triangulação da malha: o pé do bicho encosta no chão que se vê
  return u + v <= 1 ? H[k] + (H[k + 1] - H[k]) * u + (H[k + NX] - H[k]) * v : H[k + NX + 1] + (H[k + NX] - H[k + NX + 1]) * (1 - u) + (H[k + 1] - H[k + NX + 1]) * (1 - v);
}
const cell = (x, z) => clamp(Math.round((z - Z0) / CELL), 0, NZ - 1) * NX + clamp(Math.round((x - X0) / CELL), 0, NX - 1);
export const biome = (x, z) => BIO[cell(x, z)];
export const waterId = (x, z) => WID[cell(x, z)];
export function water(x, z) { const k = cell(x, z), id = WID[k]; if (!id) return -99; const l = WL[k] + waterOff[id]; if (id >= 12 && id < 15 && waterOff[id] < -.001) { const r = Math.hypot(x, z); if (r < 56) { const u = clamp((r - 40) / 16, 0, 1), q = LAKE.level + waterOff[1] - .02 - 12 * u * u * (3 - 2 * u); if (q > l) return q; } } return id >= 12 && id < 16 ? Math.max(l, riverLevel(x, z, k) + waterOff[id]) - .02 : l; }
function riverLevel(x, z, k) { // interpola entre células do rio para não dar degrau
  const fx = (x - X0) / CELL, fz = (z - Z0) / CELL, i = clamp(fx | 0, 0, NX - 2), j = clamp(fz | 0, 0, NZ - 2), u = fx - i, v = fz - j, q = j * NX + i; let s = 0, n = 0;
  for (const [o, m] of [[0, (1 - u) * (1 - v)], [1, u * (1 - v)], [NX, (1 - u) * v], [NX + 1, u * v]]) if (WL[q + o] > -50) { s += WL[q + o] * m; n += m; } return n ? s / n : WL[k];
}
const _f = { x: 0, z: 0 };
export function flow(x, z) { const k = cell(x, z); _f.x = FX[k]; _f.z = FZ[k]; return _f; }
export const depth = (x, z) => water(x, z) - height(x, z);
export const isPath = (x, z) => PATH[cell(x, z)];
export const grassAt = (x, z) => GRASS[cell(x, z)];
export function slope(x, z, o = {}) { const e = 1.4; o.x = (height(x + e, z) - height(x - e, z)) / (2 * e); o.z = (height(x, z + e) - height(x, z - e)) / (2 * e); o.m = Math.hypot(o.x, o.z); return o; }

// ---- "vida" da terra: 0 = seca e desbotada, 1 = florida. Cresce em ondas. ----
export const LX = 201, LZ = 226, LC = 4;
const lushData = new Uint8Array(LX * LZ * 4);
let lushTex;
export const lushAt = (x, z) => lushData[(clamp(Math.round((z - Z0) / LC), 0, LZ - 1) * LX + clamp(Math.round((x - X0) / LC), 0, LX - 1)) * 4] / 255;
export function setLush(x, z, r, v = 1, edge = 14) {
  const i0 = clamp(((x - r - edge - X0) / LC) | 0, 0, LX - 1), i1 = clamp(((x + r + edge - X0) / LC + 1) | 0, 0, LX - 1), j0 = clamp(((z - r - edge - Z0) / LC) | 0, 0, LZ - 1), j1 = clamp(((z + r + edge - Z0) / LC + 1) | 0, 0, LZ - 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const wx = X0 + i * LC, wz = Z0 + j * LC, d = dist2(wx, wz, x, z) + noise(wx * .05, wz * .05, 77) * 9, q = smooth(r + edge * .5, r - edge * .5, d) * v * 255, k = (j * LX + i) * 4;
    if (q > lushData[k]) lushData[k] = q;
  }
  if (lushTex) lushTex.needsUpdate = true;
}
export function clearLush(v = 0) { lushData.fill(0); for (let i = 0; i < LX * LZ; i++) { lushData[i * 4] = v * 255; lushData[i * 4 + 3] = 255; } if (lushTex) lushTex.needsUpdate = true; }

export function buildTextures() {
  const half = new Uint16Array(N); for (let i = 0; i < N; i++) half[i] = T.DataUtils.toHalfFloat(H[i]);
  const ht = new T.DataTexture(half, NX, NZ, T.RedFormat, T.HalfFloatType); ht.minFilter = ht.magFilter = T.LinearFilter; ht.needsUpdate = true;
  const ct = new T.DataTexture(COL, NX, NZ, T.RGBAFormat, T.UnsignedByteType); ct.minFilter = ct.magFilter = T.LinearFilter; ct.colorSpace = T.SRGBColorSpace; ct.needsUpdate = true;
  lushTex = new T.DataTexture(lushData, LX, LZ, T.RGBAFormat); lushTex.minFilter = lushTex.magFilter = T.LinearFilter; lushTex.needsUpdate = true;
  U.uHTex.value = ht; U.uColTex.value = ct; U.uLushTex.value = lushTex;
  U.uGrid.value.set(X0, Z0, 1 / (NX * CELL), 1 / (NZ * CELL));
}
export const GRID_GLSL = `
uniform sampler2D uHTex,uColTex,uLushTex; uniform vec4 uGrid;
vec2 gridUv(vec2 p){ return (p-uGrid.xy)*uGrid.zw+vec2(.5/${NX}.,.5/${NZ}.); }
vec2 lushUv(vec2 p){ return (p-uGrid.xy)/vec2(${LX * LC}.,${LZ * LC}.)+vec2(.5/${LX}.,.5/${LZ}.); }
vec3 lushMix(vec3 c,float l){ float g=dot(c,vec3(.3,.55,.15)); float s=smoothstep(-.02,.1,c.r-c.g+.04); return mix(mix(vec3(g),c,.42+.4*s)*mix(vec3(1.04,.97,.86),vec3(1.05,.99,.93),s),mix(vec3(g),c,.92)*mix(vec3(1.,1.02,.94),vec3(1.05,1.,.93),s),l); }
`;

export const terrainMat = new T.MeshLambertMaterial();
terrainMat.onBeforeCompile = s => {
  Object.assign(s.uniforms, U);
  s.vertexShader = 'varying vec3 vW; varying float vN; uniform float uTime;\n' + NOISE_GLSL + CLOUD_GLSL + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xyz; vCl=nuvem(vW.xz); vN=vnoise(vW.xz*.09+7.);');
  s.fragmentShader = 'varying vec3 vW; varying float vN; uniform float uWet,uTime;\n' + NOISE_GLSL + CLOUD_GLSL + GRID_GLSL + s.fragmentShader
    .replace('#include <color_fragment>', `
      vec3 gc=texture2D(uColTex,gridUv(vW.xz)).rgb; float lu=texture2D(uLushTex,lushUv(vW.xz)).r;
      float n1=vnoise(vW.xz*.55), n2=vnoise(vW.xz*2.3), n3=vN;
      gc=lushMix(gc,lu); gc*=.9+.12*step(.52,n1)*.6+.1*n2+.1*n3;
      // chão de perto: na areia, ondinhas do vento, pedrinhas e conchas; no mato, tufos, folhas caídas e miudezas. Longe, nem calcula
      float ca=distance(vW,cameraPosition), are=smoothstep(-.01,.05,gc.r-gc.g);
      if(ca<46.){ float lg=1.-smoothstep(20.,46.,ca), q=(vW.x*.8+vW.z*.6)*3.6+n1*5.+n3*9.; gc*=1.+are*lg*(sin(q)*.035-.012);
       if(ca<17.){ float pt=1.-smoothstep(9.,17.,ca); vec2 g=vW.xz*1.15, c=floor(g); float h=h21(c+3.1), k=h21(c+71.7); vec2 u=fract(g)-.5-vec2(k-.5,h-.5)*.6; float an=h*40.; u=mat2(cos(an),-sin(an),sin(an),cos(an))*u;
        if(are>.5){ if(h>.6){ float r=.035+.055*k, d=length(u*vec2(1.,1.45)); vec3 pc=k>.72?vec3(.96,.84,.74):k>.4?gc*.72:gc*1.16; gc=mix(gc,gc*.8,smoothstep(r*1.5,r,length((u+vec2(.015,.02))*vec2(1.,1.3)))*pt*.7); gc=mix(gc,pc*(.9+.25*step(u.y,0.)),smoothstep(r,r*.82,d)*pt); } }
        else if(h>.8){ float fo=length(vec2(u.x*2.6,u.y+u.x*u.x*3.)); vec3 fc=k>.6?vec3(.78,.52,.2):k>.3?vec3(.62,.66,.24):gc*1.3; gc=mix(gc,fc*(.85+.3*step(u.x,0.)),smoothstep(.15,.125,fo)*pt*.85); }
        else { vec2 v=vW.xz*vec2(2.7,2.1); vec2 w=fract(v)-.5; float z=h21(floor(v)+9.); w.x+=(z-.5)*.5; float t=smoothstep(.09,.02,abs(abs(w.x)-(w.y+.3)*.3))*step(-.3,w.y)*step(w.y,.18+z*.2); gc*=1.+t*pt*(z>.6?.07:-.06)*step(.5,z); } } }
      gc=mix(gc,gc*vec3(.72,.74,.8),uWet*.5);
      diffuseColor.rgb=gc;`)
    .replace('#include <opaque_fragment>', '{ float so=are*(1.-uNight)*(1.-smoothstep(.02,.34,dot(reflectedLight.directDiffuse,vec3(.333)))); float lz=dot(outgoingLight,vec3(.3,.55,.15)); outgoingLight=mix(outgoingLight,lz*vec3(1.2,1.03,.95),so*.75); } outgoingLight*=vCl*folha(vW.xz);\n#include <opaque_fragment>');
};
// malha em blocos, com saia para esconder a emenda entre níveis de detalhe
const BL = 24;
export function buildMesh(scene) {
  const grp = new T.Group(); grp.name = 'terrain'; const mk = (bi, bj, st) => {
    const n = BL / st, w = n + 1, pos = [], nor = [], idx = [];
    const P = (i, j, dy) => { const a = clamp(bi * BL + i * st, 0, NX - 1), b = clamp(bj * BL + j * st, 0, NZ - 1), k = b * NX + a; pos.push(X0 + a * CELL, H[k] - dy, Z0 + b * CELL); const l = H[b * NX + Math.max(0, a - 1)], r = H[b * NX + Math.min(NX - 1, a + 1)], u = H[Math.max(0, b - 1) * NX + a], d = H[Math.min(NZ - 1, b + 1) * NX + a], nx = l - r, nz = u - d, L = Math.hypot(nx, 4, nz); nor.push(nx / L, 4 / L, nz / L); };
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) P(i, j, 0);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * w + i; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    const edge = (f, flip) => { const s = pos.length / 3; for (let i = 0; i <= n; i++) { const [a, b] = f(i); P(a, b, 0); P(a, b, st * 1.2); } for (let i = 0; i < n; i++) { const a = s + i * 2; flip ? idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
    edge(i => [i, 0], true); edge(i => [i, n], false); edge(i => [0, i], false); edge(i => [n, i], true);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
  };
  const blocks = [];
  for (let bj = 0; bj * BL < NZ - 1; bj++) for (let bi = 0; bi * BL < NX - 1; bi++) {
    const near = new T.Mesh(mk(bi, bj, 1), terrainMat), far = new T.Mesh(mk(bi, bj, 4), terrainMat);
    near.receiveShadow = true; near.matrixAutoUpdate = far.matrixAutoUpdate = false; near.castShadow = false;
    const c = near.geometry.boundingSphere.center; blocks.push({ near, far, x: c.x, z: c.z, r: near.geometry.boundingSphere.radius }); grp.add(near, far);
  }
  scene.add(grp);
  return (x, z) => { const R = [60, 85, 120][Q.level]; for (const b of blocks) { const d = dist2(b.x, b.z, x, z), n = d < R; b.near.visible = n; b.far.visible = !n && d - b.r < U.uFar.value + 40; } };
}
