// Mesa de som: instrumentos prontos viram sampler (leve no celular).
import { clamp } from '../util.js';
import { SR, DEF, ORDEM, forja, mtof } from './forja.js';
export let ctx = null, bus = {}, ready = false; export const vol = { music: .8, sfx: .9 };
const B = {}, toca = new Set(); let fim = null, ouvido = null, sonda = null;      // B[inst] = [{ root, buf }] · toca: notas no ar
const MAXV = matchMedia('(pointer:coarse)').matches ? 90 : 140;
const ganho = v => { const n = ctx.createGain(); n.gain.value = v; return n; };
// miolo da mesa: tudo que tem memória (filtros, sala, compressor). Se um dia uma conta estragar, troca-se só ele.
let sala = null; function miolo() {
  for (const n of [bus.duck, bus.sfx, bus.music, bus.rev]) n.disconnect(); fim?.disconnect();
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3.2; comp.attack.value = .006; comp.release.value = .22; comp.connect(bus.out);
  const eq = (type, f, gain, q) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.gain.value = gain; if (q) n.Q.value = q; return n; }; // caixinha de celular não toca grave: menos corpo embaixo, mais ar e presença em cima
  bus.duck.connect(eq('lowshelf', 170, -7)).connect(eq('peaking', 1500, 4.5, .6)).connect(eq('highshelf', 2600, 9)).connect(ganho(1.5)).connect(bus.music).connect(comp); bus.sfx.connect(comp);
  if (!sala) { const L = ctx.sampleRate * 2.1 | 0; sala = ctx.createBuffer(2, L, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = sala.getChannelData(c); let l = 0; for (let i = 0; i < L; i++) { const t = i / L, x = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2) * (i < 500 ? i / 500 : 1); l += (x - l) * (.65 - t * .5); d[i] = l; } } } // eco curto e morno
  const rv = ctx.createConvolver(), rg = ganho(.55); rv.buffer = sala; bus.rev.connect(rv).connect(rg).connect(comp); fim = comp;
}
export function wake() {
  if (ctx) { if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => { }); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ctx = new C({ latencyHint: matchMedia('(pointer:coarse)').matches ? .09 : .05 });   // um tico de folga: o som não falha quando o quadro pesa
  bus.out = ganho(.92); bus.out.connect(ctx.destination); bus.duck = ganho(1); bus.music = ganho(vol.music); bus.sfx = ganho(vol.sfx); bus.amb = ganho(1); bus.amb.connect(bus.sfx); bus.rev = ganho(1); miolo();
  ouvido = ctx.createAnalyser(); ouvido.fftSize = 256; sonda = new Float32Array(256); bus.out.connect(ouvido);
  setVol(); ctx.resume()?.catch?.(() => { }); forjaTudo();
}
document.addEventListener('visibilitychange', () => { if (!ctx) return; (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => { }); });
// vigia: se o navegador parou o som com o jogo à vista, chama de volta; se a mesa estragou, troca o miolo
setInterval(() => { if (!ctx || document.hidden) return; if (ctx.state !== 'running') { if (navigator.userActivation?.hasBeenActive !== false) ctx.resume().catch(() => { }); return; } ouvido.getFloatTimeDomainData(sonda); if (sonda.some(v => !Number.isFinite(v))) miolo(); }, 1000);
const buf = a => { const b = ctx.createBuffer(1, a.length, SR); b.getChannelData(0).set(a); return b; }, guarda = (k, l) => { B[k] ||= l.map(x => ({ root: x.root, buf: buf(x.a) })); };
async function aqui() { for (const k of ORDEM) if (!B[k]) { guarda(k, forja(k)); await new Promise(r => setTimeout(r, 12)); } ready = true; }
function forjaTudo() { let w; try { w = new Worker(new URL('./forja.js', import.meta.url), { type: 'module' }); } catch { return aqui(); } w.onmessage = e => { if (e.data) guarda(...e.data); else { ready = true; w.terminate(); } }; w.onerror = () => { w.terminate(); if (!ready) aqui(); }; }
export const get = k => { if (!B[k]) guarda(k, forja(k)); return B[k]; };
export function setVol() { if (!ctx) return; const t = ctx.currentTime; bus.music.gain.setTargetAtTime(vol.music * vol.music * .95, t, .05); bus.sfx.gain.setTargetAtTime(vol.sfx * vol.sfx * 1.15, t, .05); }
export function duck(v = .45, d = 1.5) { if (!ctx) return; const t = ctx.currentTime, g = bus.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, .08); g.setTargetAtTime(1, t + d, .6); }
// toca uma nota. dest: 'duck' (música) ou 'sfx'
export function note(inst, m, t = 0, v = .5, d = 1, o0) {
  const o = { ...o0 };
  if (!ctx || !B[inst] && !DEF[inst] || (o.dest !== 'sfx' && vol.music <= .001) || (o.dest === 'sfx' && vol.sfx <= .001)) return; if (!B[inst] || toca.size >= MAXV && v < .3) return; const L = B[inst]; let s = L[0]; if (s.root) for (const x of L) if (Math.abs(x.root - m) < Math.abs(s.root - m)) s = x;
  const at = Math.max(ctx.currentTime, t), n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = s.buf; n.playbackRate.value = (s.root ? Math.pow(2, (m - s.root) / 12) : 1) * (o.rate || 1);
  g.gain.setValueAtTime(v, at); const rel = o.rel ?? .12, end = at + d; if (d < s.buf.duration / n.playbackRate.value) { g.gain.setValueAtTime(v, end); g.gain.exponentialRampToValueAtTime(.0008, end + rel); o.end = end + rel + .03; }
  if (o.slide) { n.playbackRate.setValueAtTime(n.playbackRate.value * Math.pow(2, o.slide / 12), at); n.playbackRate.exponentialRampToValueAtTime(n.playbackRate.value, at + .09); }
  let eco, last = n.connect(g); if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; last = last.connect(f); } if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); last = last.connect(p); } last.connect(bus[o.dest || 'duck']); if (o.rev !== 0) { const r = ctx.createGain(); r.gain.value = (o.rev ?? .25) * (o.dest === 'sfx' ? vol.sfx : vol.music); last.connect(r).connect(bus.rev); eco = r; } n.start(at); if (o.end) n.stop(o.end); const w = { n, at, mus: o.dest !== 'sfx' }, u = last; toca.add(w); n.onended = () => { toca.delete(w); u.disconnect(); eco?.disconnect(); }; return n;
}
// troca seca de faixa: o que estava marcado para depois não toca
export function calaFuturo() { if (!ctx) return; const t = ctx.currentTime + .03; for (const w of toca) if (w.mus && w.at > t) { try { w.n.stop(0); } catch { } } }
export const vozes = () => toca.size;
export const now = () => ctx ? ctx.currentTime : 0;
export { mtof };
