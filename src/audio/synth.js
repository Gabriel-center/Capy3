// Oficina de sons: cada instrumento é sintetizado uma vez, amostra por amostra, e depois tocado como sampler (leve no celular).
import { clamp } from '../util.js';
export let ctx = null, bus = {}, ready = false, base = false; export const vol = { music: .8, sfx: .9 };
const SR = 32000, B = {};                               // B[inst] = [{ root, buf, loop }]
const PI2 = Math.PI * 2, mtof = m => 440 * Math.pow(2, (m - 69) / 12);
let seed = 7; const nz = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return seed / 2147483648; };
const mk = d => { const b = ctx.createBuffer(1, Math.max(1, d * SR | 0), SR); return [b, b.getChannelData(0)]; };
const norm = (a, g = .8) => { let m = 1e-6; for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]); if (v > m) m = v; } g /= m; for (let i = 0; i < a.length; i++) a[i] *= g; const n = Math.min(a.length, 400); for (let i = 0; i < n; i++) a[a.length - 1 - i] *= i / n; };
// corda dedilhada (Karplus-Strong com afinação fracionária e caixa ressonante)
function pluck(m, d, { br = .5, dc = .996, body = .35, det = 0, pos = .18, click = .1 } = {}) {
  const [b, o] = mk(d), f = mtof(m) * Math.pow(2, det / 1200), P = SR / f - .5, N = P | 0, fr = P - N, L = new Float32Array(N + 2); let lp = 0; const ex = new Float32Array(N); for (let i = 0; i < N; i++) { lp += (nz() - lp) * br; ex[i] = lp; } const q = Math.max(1, N * pos | 0); for (let i = 0; i < N; i++) L[i] = ex[i] - ex[(i + N - q) % N] * .85;
  let p = 0, y1 = 0, r1 = 0, r2 = 0, s1 = 0, s2 = 0, prev = 0; const w = PI2 * 196 / SR, w2 = PI2 * 410 / SR, R = .985, g = Math.pow(dc, 1), len = N + 1;
  for (let i = 0; i < o.length; i++) { const a = L[p], c = L[(p + 1) % len], v = a * fr + c * (1 - fr); const y = g * (v * .5 + y1 * .5); y1 = v; L[p] = y; p = (p + 1) % len; const x = v + (i < 90 ? nz() * click * (1 - i / 90) : 0); const u = x + 2 * R * Math.cos(w) * r1 - R * R * r2; r2 = r1; r1 = u; const t = x + 2 * R * Math.cos(w2) * s1 - R * R * s2; s2 = s1; s1 = t; o[i] = x + (u * .035 + t * .03) * body; prev = v; }
  norm(o); return b;
}
const mixB = (a, b, g = 1) => { const x = a.getChannelData(0), y = b.getChannelData(0); for (let i = 0; i < Math.min(x.length, y.length); i++) x[i] = x[i] * .6 + y[i] * .6 * g; return a; };
function modal(m, d, parts, att = 0, hiss = 0) { const [b, o] = mk(d), f = mtof(m); for (const [k, g, t] of parts) { const w = PI2 * f * k / SR; if (f * k > SR * .45) continue; for (let i = 0; i < o.length; i++) o[i] += Math.sin(w * i) * g * Math.exp(-i / SR / t); } let h = 0; for (let i = 0; i < SR * .03; i++) { h += (nz() - h) * .4; o[i] += h * hiss * (1 - i / (SR * .03)); } if (att) for (let i = 0; i < SR * att; i++) o[i] *= i / (SR * att); norm(o); return b; }
// instrumento sustentado: harmônicos com ataque próprio, vibrato que chega depois, sopro
function sus(m, d, H, { att = .06, vib = 5.2, vd = .006, von = .5, br = 0, tr = 0, det = [0], bend = 0, brf = 1 } = {}) {
  const [b, o] = mk(d), f = mtof(m), TN = 2048, A = new Float32Array(TN + 1), Z = new Float32Array(TN + 1); // duas tabelas: fundamental macia e timbre cheio
  for (let h = 0; h < H.length; h++) { if (!H[h] || f * (h + 1) > SR * .42) continue; for (let i = 0; i <= TN; i++) { const s = Math.sin(PI2 * (h + 1) * i / TN) * H[h]; Z[i] += s; if (h < 2) A[i] += s; } }
  for (const c of det) { let ph = Math.random(); const k = f * Math.pow(2, c / 1200) / SR; for (let i = 0; i < o.length; i++) { const t = i / SR, v = vd ? Math.sin(PI2 * vib * t + c) * vd * clamp((t - von * .4) / von) : 0, fb = bend ? 1 - bend * Math.exp(-t * 22) : 1; ph += k * (1 + v) * fb; ph -= ph | 0; const x = ph * TN, j = x | 0, u = x - j, e = 1 - Math.exp(-t / att), q = 1 - Math.exp(-t / (att * 2.4)); o[i] += ((A[j] + (A[j + 1] - A[j]) * u) * (1 - q) + (Z[j] + (Z[j + 1] - Z[j]) * u) * q) * e * (tr ? 1 + tr * Math.sin(PI2 * vib * t) : 1); } }
  if (br) { let a1 = 0, a2 = 0; const w = PI2 * Math.min(f * 2 * brf, SR * .3) / SR, R = .96; for (let i = 0; i < o.length; i++) { const t = i / SR, x = nz(), y = x + 2 * R * Math.cos(w) * a1 - R * R * a2; a2 = a1; a1 = y; o[i] += y * br * (.45 + 1.6 * Math.exp(-t * 16)) * (1 - Math.exp(-t / .012)); } }
  norm(o); return b;
}
function noiseHit(d, f, { hp = .5, dec = .05, tone = [], tn = 0, bits = 0 } = {}) { const [b, o] = mk(d); let l = 0; for (let i = 0; i < o.length; i++) { const t = i / SR, x = nz(); l += (x - l) * hp; o[i] = (x - l) * Math.exp(-t / dec) * (bits ? (Math.sin(t * bits * PI2) > -.2 ? 1 : .15) : 1); for (const [fr, g, tt] of tone) o[i] += Math.sin(PI2 * fr * t) * g * Math.exp(-t / tt); } norm(o); return b; }
function drum(f0, f1, d, dec, { slap = 0, sd = .01, k = 30 } = {}) { const [b, o] = mk(d); let ph = 0, l = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; ph += PI2 * (f1 + (f0 - f1) * Math.exp(-t * k)) / SR; l += (nz() - l) * .5; o[i] = Math.sin(ph) * Math.exp(-t / dec) + l * slap * Math.exp(-t / sd); } norm(o); return b; }
const roots = (a, b, st, f) => { const l = []; for (let m = a; m <= b; m += st) l.push([m, f]); return { l }; };
const DEF = {
  violao: () => roots(40, 82, 6, m => pluck(m, 2.6, { br: .34, dc: m < 55 ? .9975 : .9955, body: .5, pos: .2 })),
  baixo: () => roots(28, 52, 8, m => pluck(m, 2, { br: .13, dc: .9955, body: .9, pos: .3, click: .03 })),
  cavaco: () => roots(60, 86, 6, m => pluck(m, 1, { br: .75, dc: .988, body: .3, pos: .12 })),
  viola: () => roots(45, 81, 6, m => mixB(pluck(m, 2.6, { br: .8, dc: .9965, body: .4, pos: .11, det: 3 }), pluck(m + (m < 60 ? 12 : 0), 2.6, { br: .8, dc: .996, body: .3, pos: .1, det: -4 }), .8)),
  harpa: () => roots(43, 91, 6, m => pluck(m, 3, { br: .5, dc: m < 60 ? .998 : .9972, body: .25, pos: .45, click: .02 })),
  marimba: () => roots(48, 90, 7, m => modal(m, 1.1, [[1, 1, .42], [3.93, .32, .1], [9.2, .12, .035]], 0, .35)),
  caixinha: () => roots(60, 96, 9, m => modal(m, 2.2, [[1, 1, .8], [2.76, .25, .3], [5.4, .12, .12], [8.9, .05, .05]], 0, .06)),
  sino: () => roots(60, 84, 12, m => modal(m, 3.4, [[1, .8, 1.6], [2, .5, 1.1], [2.4, .3, .8], [3, .25, .6], [4.5, .16, .3], [5.33, .1, .25]], 0, .05)),
  flauta: () => roots(62, 92, 6, m => sus(m, 3.6, [1, .34, .13, .045, .02], { att: .05, vd: .0055, br: .075, bend: .02 })),
  assobio: () => roots(67, 91, 8, m => sus(m, 3.4, [1, .05, .015], { att: .045, vd: .009, vib: 5.8, br: .05, bend: .05, brf: .5 })),
  sanfona: () => roots(48, 84, 6, m => sus(m, 3.6, [1, .75, .62, .4, .42, .22, .2, .12, .1, .06], { att: .035, vd: .001, tr: .03, det: [-7, 0, 8] })),
  coro: () => roots(50, 80, 6, m => { const f = mtof(m), H = Array.from({ length: 12 }, (_, h) => { const q = f * (h + 1); return (Math.exp(-(((q - 420) / 190) ** 2)) + .55 * Math.exp(-(((q - 900) / 260) ** 2)) + .09 * Math.exp(-(((q - 2600) / 500) ** 2)) + .03) / (1 + h * .15); }); return sus(m, 4.6, H, { att: .22, vd: .005, det: [-9, 0, 7, 13], br: .01 }); }),
  cordas: () => roots(43, 85, 7, m => sus(m, 4.6, [1, .6, .42, .3, .2, .14, .1, .06], { att: .3, vd: .0035, det: [-8, 1, 9] })),
  xeque: () => [{ buf: noiseHit(.12, 0, { hp: .75, dec: .028 }) }], caxixi: () => [{ buf: noiseHit(.14, 0, { hp: .55, dec: .035, bits: 90 }) }],
  rim: () => [{ buf: noiseHit(.09, 0, { hp: .3, dec: .006, tone: [[1750, .8, .012], [820, .6, .02]] }) }], tamborim: () => [{ buf: noiseHit(.14, 0, { hp: .4, dec: .012, tone: [[620, 1, .035], [1130, .4, .02]] }) }],
  surdo: () => [{ buf: drum(95, 58, .8, .24, { slap: .15 }) }], bumbo: () => [{ buf: drum(130, 48, .4, .12, { slap: .3, sd: .004, k: 45 }) }], zab: () => [{ buf: drum(120, 62, .6, .17, { slap: .25 }) }], bac: () => [{ buf: noiseHit(.12, 0, { hp: .35, dec: .016, tone: [[330, .5, .02]] }) }],
  conga: () => [{ buf: drum(260, 196, .4, .11, { slap: .25, k: 60 }) }], conga2: () => [{ buf: drum(200, 146, .45, .14, { slap: .2, k: 60 }) }], congas: () => [{ buf: drum(420, 330, .16, .035, { slap: 1.2, sd: .014, k: 60 }) }],
  pand: () => [{ buf: noiseHit(.22, 0, { hp: .85, dec: .045, tone: [[7400, .14, .05], [5900, .1, .06]] }) }], pandg: () => [{ buf: drum(150, 98, .35, .1, { slap: .2 }) }],
  tri: () => [{ buf: modal(100, .9, [[1, .6, .3], [1.48, .8, .42], [2.1, .5, .3], [2.9, .4, .2], [3.6, .3, .14]], 0, .1) }], trif: () => [{ buf: modal(100, .1, [[1, .6, .02], [1.48, .8, .022], [2.1, .5, .02], [2.9, .4, .016]], 0, .1) }],
  guiro: () => [{ buf: noiseHit(.2, 0, { hp: .6, dec: .11, bits: 62 }) }], agogo: () => [{ buf: modal(81, .5, [[1, 1, .13], [1.51, .5, .09], [2.7, .35, .05]], 0, .2) }], agogo2: () => [{ buf: modal(76, .5, [[1, 1, .14], [1.51, .5, .1], [2.7, .35, .05]], 0, .2) }],
  caixa: () => [{ buf: noiseHit(.2, 0, { hp: .5, dec: .05, tone: [[190, .6, .04]] }) }], pau: () => [{ buf: modal(88, .16, [[1, 1, .03], [2.3, .4, .015]], 0, .3) }],
  ruido: () => { const [b, o] = mk(3); let a = 0, c = 0; for (let i = 0; i < o.length; i++) { const x = nz(); a += (x - a) * .5; c = c * .97 + x * .03; o[i] = a * .5 + c * 1.6; } for (let i = 0; i < 3200; i++) { const k = i / 3200; o[i] = o[i] * k + o[o.length - 3200 + i] * (1 - k); } const [b2, p] = [ctx.createBuffer(1, o.length - 3200, SR), null]; b2.getChannelData(0).set(o.subarray(0, o.length - 3200)); return [{ buf: b2 }]; },
};
export function wake() {
  if (ctx) { if (ctx.state !== 'running' && !hidden) ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = new C({ latencyHint: 'interactive' });
  const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; }, comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3.2; comp.attack.value = .006; comp.release.value = .22; bus.out = g(.92); comp.connect(bus.out).connect(ctx.destination);
  bus.duck = g(1); bus.music = g(vol.music); bus.sfx = g(vol.sfx); bus.amb = g(1); // caixinha de celular não toca grave: menos corpo embaixo, mais ar e presença em cima
  const eq = (type, f, gain, q) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.gain.value = gain; if (q) n.Q.value = q; return n; }, e1 = eq('lowshelf', 170, -7), e2 = eq('peaking', 1500, 4.5, .6), e3 = eq('highshelf', 2600, 9), mk = g(1.5); bus.duck.connect(e1).connect(e2).connect(e3).connect(mk).connect(bus.music).connect(comp); bus.sfx.connect(comp); bus.amb.connect(bus.sfx);
  // sala: eco curto e morno, gerado aqui
  const L = ctx.sampleRate * 2.1 | 0, ir = ctx.createBuffer(2, L, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < L; i++) { const t = i / L, x = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2) * (i < 500 ? i / 500 : 1); l += (x - l) * (.65 - t * .5); d[i] = l; } }
  const rv = ctx.createConvolver(); rv.buffer = ir; bus.rev = g(1); bus.rev.connect(rv); const rg = g(.55); rv.connect(rg); rg.connect(comp); bus.revM = g(1); bus.revM.connect(bus.rev); setVol(); ctx.resume(); renderAll();
}
let hidden = false; document.addEventListener('visibilitychange', () => { hidden = document.hidden; if (!ctx) return; hidden ? ctx.suspend() : ctx.resume(); });
async function renderAll() { for (const k of ['ruido', 'marimba', 'violao', 'caixinha', 'flauta', 'baixo', 'xeque', 'rim', 'surdo', 'pand', 'pandg', 'assobio', 'harpa', 'coro', ...Object.keys(DEF)]) if (!B[k]) { const d = DEF[k](); if (!d.l) B[k] = d; else { const o = []; for (const [m, f] of d.l) { o.push({ root: m, buf: f(m) }); await new Promise(r => setTimeout(r, 3)); } B[k] = o; } if (k === 'pand') base = true; } ready = true; }
export const get = k => { if (B[k]) return B[k]; const d = DEF[k](); return B[k] = d.l ? d.l.map(([m, f]) => ({ root: m, buf: f(m) })) : d; };
export function setVol() { if (!ctx) return; const t = ctx.currentTime; bus.music.gain.setTargetAtTime(vol.music * vol.music * .95, t, .05); bus.sfx.gain.setTargetAtTime(vol.sfx * vol.sfx * 1.15, t, .05); bus.revM.gain.setTargetAtTime(1, t, .05); }
export function duck(v = .45, d = 1.5) { if (!ctx) return; const t = ctx.currentTime, g = bus.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, .08); g.setTargetAtTime(1, t + d, .6); }
// toca uma nota. dest: 'duck' (música) ou 'sfx'
export function note(inst, m, t = 0, v = .5, d = 1, o0) {
  const o = { ...o0 };
  if (!ctx || !B[inst] && !DEF[inst] || (o.dest !== 'sfx' && vol.music <= .001) || (o.dest === 'sfx' && vol.sfx <= .001)) return; if (!B[inst]) return; const L = get(inst); let s = L[0]; if (s.root) for (const x of L) if (Math.abs(x.root - m) < Math.abs(s.root - m)) s = x;
  const at = Math.max(ctx.currentTime, t), n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = s.buf; n.playbackRate.value = (s.root ? Math.pow(2, (m - s.root) / 12) : 1) * (o.rate || 1);
  g.gain.setValueAtTime(v, at); const rel = o.rel ?? .12, end = at + d; if (d < s.buf.duration / n.playbackRate.value) { g.gain.setValueAtTime(v, end); g.gain.exponentialRampToValueAtTime(.0008, end + rel); o.end = end + rel + .03; }
  if (o.slide) { n.playbackRate.setValueAtTime(n.playbackRate.value * Math.pow(2, o.slide / 12), at); n.playbackRate.exponentialRampToValueAtTime(n.playbackRate.value, at + .09); }
  let last = n.connect(g); if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; last = last.connect(f); } if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); last = last.connect(p); } last.connect(bus[o.dest || 'duck']); if (o.rev !== 0) { const r = ctx.createGain(); r.gain.value = (o.rev ?? .25) * (o.dest === 'sfx' ? vol.sfx : vol.music); last.connect(r).connect(bus.rev); } n.start(at); if (o.end) n.stop(o.end); return n;
}
export const now = () => ctx ? ctx.currentTime : 0;
export { mtof };
