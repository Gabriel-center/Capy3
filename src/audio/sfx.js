// Um som para cada gesto. Tudo passa por sfx(nome, { v, p, at, ... }).
import { ctx, bus, note, now, get, mtof, vol } from './synth.js';
import { G, U } from '../env.js';
import { rand, clamp, pick, damp } from '../util.js';
import { harmony } from './harmony.js';
const place = at => { if (!at || !G.camera) return [1, 0]; const c = G.camera, e = c.matrixWorld.elements, dx = at.x - c.position.x, dy = (at.y || 0) - c.position.y, dz = at.z - c.position.z, d = Math.hypot(dx, dy, dz), r = (dx * e[0] + dy * e[1] + dz * e[2]) / (d || 1); return [1 / (1 + Math.max(0, d - 9) * .085) * (d > 110 ? 0 : 1), r * clamp(d / 8) * .8]; };
const N = (i, m, t, v, d, o) => note(i, m, now() + t, v, d, { dest: 'sfx', ...o });
// chiado moldado: vento, água, folhas
function wsh(t, d, f0, f1, v, { q = 1, type = 'bandpass', pan = 0, att = .02, rev = .1 } = {}) { if (!ctx) return; const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), at = now() + t; n.buffer = get('ruido')[0].buf; n.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + d); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + att); g.gain.exponentialRampToValueAtTime(.0005, at + d); let l = n.connect(f).connect(g); if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; l = l.connect(p); } l.connect(bus.sfx); if (rev) { const r = ctx.createGain(); r.gain.value = rev; l.connect(r).connect(bus.rev); } n.start(at, Math.random() * 2); n.stop(at + d + .05); }
function tone(t, f0, f1, d, v, { type = 'sine', att = .006, pan = 0, rev = .12 } = {}) { if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), at = now() + t; o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + d); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + att); g.gain.exponentialRampToValueAtTime(.0005, at + d); let l = o.connect(g); if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; l = l.connect(p); } l.connect(bus.sfx); if (rev) { const r = ctx.createGain(); r.gain.value = rev; l.connect(r).connect(bus.rev); } o.start(at); o.stop(at + d + .05); }
// ---- vozes: assobio com garganta de filhote. notas = [[início, dur, freq0, freq1, volume, vogal]]
let wave; const VOW = { u: [420, 900], o: [560, 1100], a: [900, 1700], e: [650, 2300], i: [420, 2700] };
function voice(notes, { v = 1, pan = 0, rev = .22, trem = 0 } = {}) {
  if (!ctx) return; wave ||= ctx.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0, 0, 0, 0]), new Float32Array([0, 1, .52, .34, .16, .1, .05, .03]));
  for (const [t, d, f0, f1, g0, vw = 'e', vw2 = vw] of notes) { const at = now() + t + .005, o = ctx.createOscillator(), g = ctx.createGain(), a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(), m = ctx.createGain(); o.setPeriodicWave(wave); o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + d); const A = VOW[vw], Z = VOW[vw2]; for (const [f, i, q] of [[a, 0, 2.2], [b, 1, 3]]) { f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(A[i], at); f.frequency.linearRampToValueAtTime(Z[i], at + d); }
    g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(g0 * v, at + Math.min(.04, d * .3)); g.gain.setValueAtTime(g0 * v, at + d * .6); g.gain.exponentialRampToValueAtTime(.0006, at + d); if (trem) { const l = ctx.createOscillator(), k = ctx.createGain(); l.frequency.value = trem; k.gain.value = f0 * .028; l.connect(k).connect(o.frequency); l.start(at); l.stop(at + d + .05); }
    o.connect(a).connect(m); const q = ctx.createGain(); q.gain.value = .7; o.connect(b).connect(q).connect(m); const dry = ctx.createGain(); dry.gain.value = .32; o.connect(dry).connect(m); let l = m.connect(g); if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; l = l.connect(p); } l.connect(bus.sfx); const r = ctx.createGain(); r.gain.value = rev; l.connect(r).connect(bus.rev); o.start(at); o.stop(at + d + .06); }
}
const pit = b => 520 * Math.pow(2, ((b?.voz ?? .5) - .5) * 1.1);
const V = {
  chora: (b, v, pan) => { const f = pit(b); voice([[0, .34, f * 1.25, f * 1.5, .3, 'u', 'e'], [.3, .5, f * 1.55, f * .98, .34, 'e', 'u'], [.95, .26, f * 1.2, f * 1.38, .24, 'u', 'e'], [1.18, .5, f * 1.4, f * .88, .26, 'e', 'u']], { v, pan, trem: 11, rev: .4 }); },
  responde: (b, v, pan) => { const f = harmony.near(pit(b) * 1.3); voice([[0, .16, f * .84, f, .3, 'u', 'e'], [.17, .44, f, f * 1.01, .32, 'e', 'i']], { v, pan, trem: 6, rev: .45 }); },
  oi: (b, v, pan) => { const f = pit(b) * 1.15; voice([[0, .13, f, f * 1.5, .26, 'u', 'i']], { v, pan }); }, feliz: (b, v, pan) => { const f = pit(b) * 1.2; voice([[0, .11, f, f * 1.35, .28, 'a', 'i'], [.13, .2, f * 1.2, f * 1.75, .3, 'e', 'i']], { v, pan }); },
  ri: (b, v, pan) => { const f = pit(b) * 1.3; voice([0, 1, 2, 3].map(i => [i * .095, .075, f * (1.12 - i * .04), f * (.94 - i * .03), .24, 'i', 'e']), { v, pan }); }, susto: (b, v, pan) => { const f = pit(b) * 1.3; voice([[0, .2, f, f * 2, .34, 'i']], { v, pan, trem: 24 }); },
  sono: (b, v, pan) => { const f = pit(b) * .8; voice([[0, .7, f * 1.1, f * .8, .13, 'o', 'u']], { v, pan }); }, manha: (b, v, pan) => { const f = pit(b); voice([[0, .4, f * 1.1, f * 1.3, .24, 'u', 'e']], { v, pan, trem: 9 }); },
  canta: (b, v, pan) => { const f = harmony.near(pit(b) * 1.25), g = harmony.near(f * pick([1.19, 1.34, .84])); voice([[0, .3, f * .97, f, .24, 'u'], [.3, .5, g * .98, g, .26, 'u', 'a']], { v, pan, trem: 5.5, rev: .4 }); }, come: (b, v, pan) => { for (let i = 0; i < 5; i++) wsh(i * .13, .05, 1800 + Math.random() * 900, 900, .16 * v, { pan }); },
};
// canto da mãe: um pedacinho da cantiga, no tom da música que está tocando
const motifs = [[5, 8, 10], [8, 10, 12], [10, 8, 5], [12, 10, 8]]; let mi = 0, last = {};
export function sfx(n, o = {}) {
  if (!ctx || vol.sfx < .001) return; const [g, pan] = place(o.at), v = (o.v ?? 1) * g, p = o.p || 1; if (v < .012) return; const t = now(); if (last[n] > t - .028 && !o.b) return; last[n] = t; const r = rand(.95, 1.06) * p;
  switch (n) {
    case 'filhote': V[o.k || 'oi']?.(o.b, v * .8, pan); break;
    case 'canto': { const s = motifs[mi++ % motifs.length], k = harmony.scale(52); s.forEach((d, i) => { const f = mtof(k(d - 1)); voice([[i * .24, i === 2 ? .8 : .26, f * .985, f, .3, 'u', i === 2 ? 'a' : 'o']], { v: v * .95, trem: i === 2 ? 5.2 : 0, rev: .5 }); }); break; }
    case 'mae': { const f = 235 * (o.p || 1); voice([[0, .12, f, f * 1.15, .3, 'o', 'e'], [.13, .22, f * 1.1, f * .9, .26, 'e', 'o']], { v, pan }); break; }
    case 'fala': { const f = (o.f || 260) * rand(.9, 1.14); voice([[0, .07, f, f * rand(.88, 1.15), .15, pick(['a', 'e', 'o', 'u'])]], { v, rev: .04 }); break; }
    case 'passo': { const s = o.s; if (s === 'agua') wsh(0, .12, 1300 * r, 500, .2 * v, { pan }); else if (s === 'madeira') { tone(0, 210 * r, 130, .07, .22 * v, { type: 'triangle' }); wsh(0, .03, 900, 500, .1 * v); } else if (s === 'areia') wsh(0, .09, 2600 * r, 1500, .13 * v, { q: .6 }); else { wsh(0, .075, 1500 * r, 700, .14 * v, { q: .7 }); tone(0, 105 * r, 62, .06, .16 * v, { rev: 0 }); } break; }
    case 'pulo': tone(0, 210 * r, 470 * r, .15, .2 * v, { type: 'triangle' }); wsh(0, .12, 700, 1700, .1 * v); break;
    case 'pulo2': tone(0, 340 * r, 820 * r, .17, .18 * v, { type: 'triangle' }); [0, 1, 2].forEach(i => N('caixinha', harmony.pick(i + 2) + 24, i * .05, .1 * v, .5)); break;
    case 'pouso': tone(0, 135 * r, 52, .13, .5 * v, { rev: .05 }); wsh(0, .1, 900, 380, .22 * v, { q: .6 }); break;
    case 'splash': wsh(0, .5, 1900 * r, 420, .5 * v, { q: .5, pan }); wsh(.03, .22, 4200 * r, 2200, .2 * v, { q: .6, pan }); for (let i = 0; i < 4; i++) tone(.08 + i * .055 + rand(0, .03), rand(500, 900) * p, rand(1000, 1700) * p, .06, .1 * v, { pan }); break;
    case 'remada': wsh(0, .28, 620 * r, 340, .13, { q: 1.2, att: .08 }); break; case 'gota': tone(0, 760 * r, 1500 * r, .07, .16 * v, { pan, rev: .3 }); break;
    case 'barrigada': wsh(0, .9, 500, 1500, .22 * v, { q: .7, att: .08 }); tone(0, 260, 620, .3, .12 * v, { type: 'triangle' }); break; case 'folha': wsh(0, .5, 500, 1300, .3 * v, { q: .8, att: .09 }); wsh(.02, .1, 2400, 1200, .2 * v); break;
    case 'toc': tone(0, 190 * r, 95, .12, .5 * v, { type: 'triangle' }); wsh(.02, .5, 3200, 1600, .16 * v, { q: .5, att: .06 }); break; case 'sacode': for (let i = 0; i < 6; i++) wsh(i * .075, .07, 1700 * r, 1000, .15 * v, { pan }); break;
    case 'moita': wsh(0, .3, 2600 * r, 1500, .22 * v, { q: .5, pan, att: .03 }); wsh(.12, .26, 3400, 1900, .16 * v, { pan }); break; case 'arvore': wsh(0, .8, 1700, 2700, .24 * v, { q: .4, att: .15, pan }); break;
    case 'plop': tone(0, 300 * r, 720 * r, .09, .26 * v, { pan }); break; case 'fruta': { const m = harmony.pick((o.i || 0) + 4); tone(0, 420 * r, 900 * r, .08, .16 * v); N('marimba', m + 12, .03, .4 * v, .6); break; }
    case 'chamego': [0, 1, 2, 3].forEach(i => N('caixinha', harmony.pick(i + 3) + 12, i * .085, .22 * v, 1.2)); break; case 'coracao': [0, 2, 4].forEach((d, i) => N('sino', harmony.pick(d + 3) + 12, i * .09, .14 * v, 1.8)); break;
    case 'brilho': for (let i = 0; i < 6; i++) N('caixinha', harmony.pick(5 + i) + 12, i * .05, .1 * v, .8, { pan }); break; case 'nome': [0, 2, 4, 7].forEach((d, i) => N('harpa', harmony.pick(d + 3), i * .11, .4 * v, 2)); break;
    case 'move': N('pau', 0, 0, .12 * v, .1, { rate: 1.3, rev: .02 }); break; case 'ok': N('marimba', harmony.pick(5), 0, .3 * v, .4); N('marimba', harmony.pick(7), .06, .3 * v, .5); break; case 'volta': N('marimba', harmony.pick(5), 0, .24 * v, .4); N('marimba', harmony.pick(3), .06, .22 * v, .5); break;
    case 'abre': wsh(0, .16, 1400, 3000, .16 * v, { q: .7, att: .04 }); N('pau', 0, .02, .18 * v, .1); break; case 'fecha': wsh(0, .14, 2600, 1100, .14 * v, { q: .7, att: .03 }); break; case 'pagina': wsh(0, .22, 2200, 4200, .15 * v, { q: .5, att: .07 }); break;
    case 'carimbo': tone(0, 160, 60, .12, .55 * v); wsh(0, .06, 1500, 700, .3 * v); [0, 2, 4].forEach((d, i) => N('caixinha', harmony.pick(d + 5) + 12, .12 + i * .06, .16 * v, 1)); break; case 'foto': wsh(0, .04, 3800, 2600, .4 * v); wsh(.09, .05, 2600, 1900, .3 * v); break;
    case 'martelo': tone(0, 520 * r, 300, .06, .32 * v, { type: 'triangle', pan }); wsh(0, .04, 1900, 900, .3 * v, { pan }); break; case 'pronto': [0, 2, 4, 7, 9].forEach((d, i) => N('marimba', harmony.pick(d + 2), i * .07, .4 * v, .8)); break;
    case 'nao': voice([[0, .1, 210, 190, .2, 'u'], [.13, .16, 190, 165, .2, 'u']], { v }); break; case 'quac': for (let i = 0; i < (o.n || 2); i++) { const f = (o.f || 330) * rand(.93, 1.08); voice([[i * .19, .13, f * 1.25, f * .8, .34, 'a', 'e']], { v, pan, trem: 48, rev: .1 }); } break;
    case 'bola': tone(0, 240 * r, 110, .1, .4 * v, { pan }); break; case 'gol': [0, 4, 7, 12].forEach((d, i) => N('sanfona', 60 + d, i * .08, .22 * v, .7)); wsh(0, 1.6, 900, 1400, .3 * v, { q: .4, att: .3 }); break;
    case 'grilo': break; case 'estrela': for (let i = 0; i < 9; i++) N('sino', harmony.pick(11 - i) + 24, i * .07, .05 * v, 2, { rev: .8 }); break; case 'vagalume': N('caixinha', harmony.pick(rand(4, 12) | 0) + 12, 0, .07 * v, 1.6, { rev: .8 }); break; case 'trovao': wsh(0, 3.2, 130, 50, .8 * v, { type: 'lowpass', att: .25, rev: .6 }); break;
    case 'neblina': wsh(0, 2.6, 260, 1100, .3 * v, { q: .5, att: .8, rev: .6 }); break; case 'nascente': wsh(0, 3, 300, 1700, .4 * v, { q: .4, att: .5, rev: .5 }); for (let i = 0; i < 14; i++) N('harpa', harmony.pick(i), .2 + i * .075, .26 * v, 2.4, { rev: .6 }); break;
    case 'baleia': tone(0, 70, 150, 1.6, .5 * v, { att: .4, rev: 1 }); tone(1.5, 160, 88, 1.9, .5 * v, { att: .3, rev: 1 }); break; case 'vento': wsh(0, 1.4, 400, 900, .24 * v, { q: .6, att: .5 }); break; case 'corda': N('cavaco', harmony.pick(o.i || 3), 0, .3 * v, .6, { pan }); break;
    case 'rugido': tone(0, 110, 70, .5, .3 * v, { type: 'sawtooth', att: .1 }); break; case 'ovo': tone(0, 900, 1300, .05, .1 * v); break;
  }
}
// ---- ambiente: camadas contínuas + bichos de fundo
let amb = null, at0 = 0; const lvl = { vento: 0, agua: 0, mar: 0, chuva: 0, mata: 0 }; export const ambT = { vento: .2, agua: 0, mar: 0, chuva: 0, noite: 0, bio: 0 }; let bt = 2, gt = 0, ft = 1;
function layer(f, type, q, rate) { const n = ctx.createBufferSource(), k = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = get('ruido')[0].buf; n.loop = true; n.playbackRate.value = rate; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; n.connect(k).connect(g).connect(bus.amb); n.start(0, Math.random() * 2); return { g, k }; }
export function ambience(dt) {
  if (!ctx || !get('ruido')) return; amb ||= { vento: layer(420, 'bandpass', .6, .7), agua: layer(1100, 'bandpass', .5, 1), agua2: layer(2600, 'bandpass', .8, 1.3), mar: layer(380, 'lowpass', .4, .6), chuva: layer(3200, 'highpass', .3, 1.2) }; const t = now(), T = ambT; at0 -= dt; if (at0 < 0) { at0 = .12;
  const set = (k, v) => amb[k].g.gain.setTargetAtTime(v, t, .35); set('vento', T.vento * (.05 + .035 * Math.sin(t * .31) + .02 * Math.sin(t * .83))); amb.vento.k.frequency.setTargetAtTime(380 + 160 * Math.sin(t * .23), t, .5); set('agua', T.agua * .15); set('agua2', T.agua * .05); set('mar', T.mar * (.16 + .13 * Math.sin(t * .62))); set('chuva', T.chuva * .13); }
  if ((bt -= dt) < 0 && T.chuva < .4) { const pan = rand(-.9, .9), v = rand(.3, 1) * .06; if (T.noite < .5) { bt = rand(.8, 4.2) / (T.bio === 1 ? 2 : 1); bird(T.bio, pan, v); } else { bt = rand(1.4, 6); if (Math.random() < .3) { tone(0, 420, 330, .32, v * .8, { pan, rev: .6 }); tone(.5, 420, 320, .5, v * .8, { pan, rev: .6 }); } } }
  if (T.noite > .4 && (gt -= dt) < 0) { gt = rand(.35, .8); const pan = rand(-.8, .8); if (Math.random() < .75) for (let i = 0; i < 3; i++) tone(i * .055, 4300, 4250, .035, .014 * T.noite, { pan, rev: .05 }); else if (T.agua > .1 || T.bio === 3) { const f = rand(160, 420); for (let i = 0; i < 3; i++) tone(i * .13, f, f * 1.25, .09, .035, { type: 'triangle', pan, rev: .3 }); } }
}
function bird(b, pan, v) {
  const k = Math.random(), O = { pan, rev: .5 };
  if (k < .3) { const f = rand(2300, 3400); [0, .16, .32].forEach((t, i) => tone(t, f * (i === 1 ? 1.24 : 1), f * (i === 2 ? .8 : 1.05), .12, v, O)); }        // bem-te-vi
  else if (k < .5) { const f = rand(1500, 2100); [1, 1.12, .9, 1.33, 1].forEach((m, i) => tone(i * .2 + (i > 2 ? .1 : 0), f * m, f * m * .98, .17, v * .9, O)); }  // sabiá
  else if (k < .7) { const f = rand(3600, 5000); for (let i = 0; i < 7; i++) tone(i * .06, f, f * .86, .04, v * .6, O); } else if (b === 1 && k < .85) { for (let i = 0; i < 2; i++) { tone(i * .7, 1250, 1230, .05, v * 1.2, O); tone(i * .7 + .07, 1750, 1000, .32, v * 1.3, { ...O, rev: .9 }); } } // araponga
  else if (b === 2 && k < .82) { for (let i = 0; i < 5; i++) tone(i * .1, 900 - i * 30, 700, .08, v * .8, { ...O, type: 'triangle' }); } else tone(0, rand(500, 640), rand(420, 500), .5, v * .7, O);
}
