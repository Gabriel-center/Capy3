// Matemática, ruído determinístico e eventos.
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const wrapA = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export const dampA = (a, b, k, dt) => a + wrapA(b - a) * (1 - Math.exp(-k * dt));
export const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export const pick = (arr, r = Math.random) => arr[(r() * arr.length) | 0];
export const rand = (a, b) => a + Math.random() * (b - a);
export const easeOut = t => 1 - Math.pow(1 - t, 3);
export const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeBack = t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

export function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 951274213) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const strHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export function noise(x, y, s = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
export function fbm(x, y, o = 3, s = 0) {
  let v = 0, a = .5, n = 0;
  for (let i = 0; i < o; i++) { v += noise(x, y, s + i) * a; n += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; }
  return v / n;
}

// barramento de eventos: os sistemas conversam por aqui
const subs = {};
export const on = (e, f) => { (subs[e] ||= []).push(f); return () => { subs[e] = subs[e].filter(x => x !== f); }; };
export const emit = (e, d) => { const l = subs[e]; if (l) for (const f of l.slice()) f(d); };

// agenda em tempo de jogo (pausa junto com o jogo)
const jobs = [];
export const after = (t, f) => { const j = { t, f }; jobs.push(j); return () => { j.f = null; }; };
export function tween(d, up, done, ease = easeInOut) { const j = { t: d, d, up, f: done || (() => {}), ease }; jobs.push(j); up(0); return () => { j.f = null; j.up = null; }; }
export function tickJobs(dt) {
  for (let i = jobs.length - 1; i >= 0; i--) {
    const j = jobs[i]; j.t -= dt;
    try { if (j.up) j.up(j.ease(clamp(1 - Math.max(0, j.t) / j.d))); } catch (e) { j.up = null; console.error('agenda', e); }
    if (j.t <= 0 || !j.f) { jobs.splice(i, 1); if (j.f) try { j.f(); } catch (e) { console.error('agenda', e); } }
  }
}
