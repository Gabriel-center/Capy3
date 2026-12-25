// Quem já chegou em casa: nada, boia, dorme, brinca e usa de verdade o que o João constrói.
import { G, U, Q } from '../env.js';
import { S } from '../save.js';
import { Capy } from './capy.js';
import { baby, nameOf, lookOf } from './babies.js';
import { pl, groundY } from './player.js';
import * as parade from './parade.js';
import { steer, rest, anim, hop } from './move.js';
import { dropShadow } from './shadow.js';
import { wear } from '../data/outfits.js';
import { PONDS, lives, dwellers, wetSpot, drySpot } from '../game/ponds.js';
import { rand, pick, dist2, damp, dampA, on, emit, clamp } from '../util.js';
import { water, height } from '../world/terrain.js';
import { isNight, clock, weather } from '../world/sky.js';
import { near as arvores } from '../world/flora.js';
import * as fx from '../fx.js';
import { sfx } from '../audio/sfx.js';
export const res = []; export const spots = [];         // lugares de uso: { x, y, z, yaw, pose, k, rota?, busy }
export const party = { v: 0 }; let chk = 0, here = null, rot = 0; export const byId = id => res.find(r => r.id === id);
export function add(id, m) { const b = baby(id); if (!b) return; if (!m) { const c = new Capy({ look: lookOf(b), baby: true }); G.scene.add(c.root); m = parade.makeMember(b, c); dress(m, id); } m.id = id; m.fix = false; m.st = 'livre'; m.at = rand(0, 2); m.pose = null; m.busy = 0; res.push(m); return m; }
export function dress(m, id) { const w = S.fam[id]?.wear; if (w || m.capy.wearing) wear(m.capy, w); }
export function drop(m, keep) { const i = res.indexOf(m); if (i >= 0) res.splice(i, 1); free(m); if (!keep) { G.scene.remove(m.capy.root); m.capy.dispose(); dropShadow(m.sh); } }
let amigoDe = () => null; export const setAmigo = f => amigoDe = f; export const solta = m => { free(m); m.pose = null; m.y = Math.max(groundY(m.x, m.z, m.y + 1), water(m.x, m.z)); };
const free = m => { if (m.spot) { m.spot.busy = null; m.spot = null; } m.noP = false; m.fix = false; };
const cap = () => [11, 18, 28][Q.level] + (party.v ? [5, 8, 12][Q.level] : 0);
function pickWho(p) { const l = dwellers(p.id).filter(i => !S.line.includes(i)); if (l.length <= cap()) return l; const sc = i => (S.fam[i].wb ? -3 : 0) - (S.fam[i].d >= clock.day - 1 ? 2 : 0) + ((parseInt(i, 36) || i.length * 7) * 13 + rot * 5) % 17 * .3; return l.sort((a, b) => sc(a) - sc(b)).slice(0, cap()); }
function place(m, p, first) { const w = isNight() || Math.random() < .5 ? null : wetSpot(p), s = w || drySpot(p) || [p.x + p.r + 3, p.z]; m.x = s[0]; m.z = s[1]; m.y = Math.max(groundY(m.x, m.z, 1e3), water(m.x, m.z)); m.yaw = rand(0, 6.28); }
export function clear() { for (const m of res.slice()) drop(m); here = null; }
export function lota() { chk = .7; for (let i = 0; i < 12; i++) fill(); }   // festa: todo mundo de uma vez
function fill() {
  let b = null, bd = 1e9; for (const p of PONDS) { if (!lives(p)) continue; const d = dist2(p.x, p.z, pl.pos.x, pl.pos.z) - p.r; if (d < bd) { bd = d; b = p; } } if (bd > 85) b = null; if (b !== here) { for (const m of res.slice()) drop(m); here = b; rot++; } if (!b) return;
  const want = pickWho(b); for (const m of res.slice()) if (!want.includes(m.id) && !m.hold) drop(m); let n = 0; for (const id of want) { if (byId(id) || n > 3) continue; const m = add(id); if (m) { place(m, b); n++; } }
}
// fim de tarde e noite: a mãe para na beira e os filhotes vêm se aninhar. Quando ela levanta, cada um volta para o seu canto
let coloT = 0; const COLO = [[1.45, 1.75], [-1.45, 1.75], [2.25, 2], [-2.25, 2], [.75, 2.1], [-.75, 2.1], [1.75, 3], [-1.75, 3]], noColo = m => m.st === 'colo';
function colo(dt) {
  const quieta = (clock.h > 17.3 || clock.h < 5.2) && pl.idle > 1.6 && pl.speed < .3 && !pl.swim && !pl.air && !pl.ride && !party.v && weather.rain < .3 && pl.lock < 1e8;
  if (!quieta) { if (pl.speed > 1 || pl.swim || pl.ride || party.v) for (const m of res) if (noColo(m)) { m.st = 'livre'; m.pose = null; m.at = rand(.1, 1.4); m.tgt = null; m.vaga = null; } return; }
  if ((coloT -= dt) > 0) return; coloT = .55; const n = [5, 6, 8][Q.level] - Math.min(3, parade.line.length), usadas = new Set(res.filter(noColo).map(m => m.vaga)); if (usadas.size >= n) return;
  let b = null, bd = 48; for (const m of res) { if (noColo(m) || m.hold || m.busy && m.spot?.rota || m.st === 'usa' && m.fase > 0 && m.spot?.k !== 'dorme') continue; const d = dist2(m.x, m.z, pl.pos.x, pl.pos.z); if (d < bd) { bd = d; b = m; } } if (!b) return;
  for (let i = 0; i < n; i++) { if (usadas.has(i)) continue; const [a, r] = COLO[i], x = pl.pos.x + Math.sin(pl.yaw + a) * r, z = pl.pos.z + Math.cos(pl.yaw + a) * r; if (water(x, z) - height(x, z) > .15 || Math.abs(groundY(x, z, pl.pos.y + 1) - pl.pos.y) > .9 || arvores(x, z).some(c => dist2(c.x, c.z, x, z) < c.r + .5)) { usadas.add(i); continue; } free(b); b.st = 'colo'; b.vaga = i; b.pose = null; b.tgt = [x, z]; b.at = 90; b.pres = 0; b.colT = 0; b.par = null; return; }
}
export const sleepy = () => U.uNight.value > .6 && !party.v;
function decide(m) {
  const p = here, r = Math.random(); free(m); m.at = rand(5, 14); m.pose = null; m.tgt = null; m.still = 'idle'; if (!p) return; const b = m.b, tr = b.tr;
  if (party.v) { m.st = 'festa'; const a = rand(0, 6.28), d = rand(3, 9.5); m.tgt = [party.x + Math.cos(a) * d, party.z + Math.sin(a) * d]; m.at = rand(14, 30); return; }
  if (U.uNight.value > .3) { const f = spots.filter(s => !s.busy && s.p === p.id && s.k === 'fogo'); if (f.length && Math.random() < .6) { use(m, pick(f)); m.at = rand(40, 80); return; } }
  if (sleepy() && tr !== 'cantor' || r < (tr === 'dorminhoco' ? .4 : .08)) { const c = spots.filter(s => !s.busy && s.p === p.id && (s.k === 'dorme')); m.st = 'dorme'; if (c.length && Math.random() < .8) return use(m, pick(c)); const am = byId(amigoDe(m.id)); const s = am && am.st === 'dorme' && !am.spot ? [am.x + Math.cos(b.voz * 40) * .95, am.z + Math.sin(b.voz * 40) * .95] : drySpot(p, (b.voz * 40) % 6.28, 1.1); if (s) m.tgt = s; m.at = rand(25, 60); return; }
  // chuva: todo mundo se amontoa debaixo da mesma copa, mais perto dos amigos do que seria preciso
  if (weather.rain > .3 && r < .72) { const c = copa(p); if (c) { const i = res.indexOf(m), a = i * 2.4, d = c.r + 1 + Math.sqrt(i) * .42; m.st = 'chuva'; m.copa = c; m.tgt = [c.x + Math.cos(a) * d, c.z + Math.sin(a) * d]; m.at = rand(18, 34); return; } }
  const day = spots.filter(s => !s.busy && s.p === p.id && s.k !== 'dorme'); if (day.length && r < .42) return use(m, pick(day)); if (r < .72) { const w = wetSpot(p); if (w) { m.st = 'nada'; m.tgt = w; m.at = rand(10, 24); return; } } if (r < .84) { const am = amigoDe(m.id), o = am && Math.random() < .7 && byId(am) || pick(res); if (o !== m && !o.hold && o.st !== 'dorme' && !o.spot) { m.st = 'brinca'; m.par = o; m.at = rand(6, 11); return; } } m.st = pick(['senta', 'come', 'olha', 'senta']); m.tgt = drySpot(p); m.at = rand(9, 20);
}
const abrigo = {}; function copa(p) { if (p.id in abrigo) return abrigo[p.id]; let b = null, bd = 1e9; const v = new Set(); for (let d = p.r + 3; d < p.r + 26; d += 5) for (let a = 0; a < 6.28; a += .4) { const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; for (const c of arvores(x, z)) { if (v.has(c) || !(c.r > .2 && c.r < 1.4)) continue; v.add(c); const q = dist2(c.x, c.z, p.x, p.z), h = height(c.x, c.z); if (q > p.r + 2 && q < bd && h - water(c.x, c.z) > .5 && Math.abs(height(c.x + 2, c.z) - h) < .8 && Math.abs(height(c.x, c.z + 2) - h) < .8 && c.copa) { bd = q; b = c; } } } return abrigo[p.id] = b; }
function use(m, s) { m.st = 'usa'; m.spot = s; s.busy = m; m.fase = 0; m.at = s.d ? s.d * rand(.8, 1.3) : rand(12, 26); if (s.k === 'dorme' && sleepy()) m.at = 60; m.q = 0; }
const V = {};
export function update(dt, beat) {
  if ((chk -= dt) < 0) { chk = .7; fill(); } colo(dt);
  for (const m of res) {
    m.t += dt; if (m.hold) { m.hold(m, dt); if (m.sync !== false) parade.sync(m, dt); continue; } m.at -= dt; const d = dist2(m.x, m.z, pl.pos.x, pl.pos.z); if (m.at < 0 && !(m.spot && m.fase === 1 && m.spot.rota)) decide(m); let still = m.still || 'idle';
    // cumprimenta a mãe na volta
    if (d < 7 && !m.oi && m.st !== 'dorme' && m.st !== 'colo' && !m.spot && pl.speed < 5) { m.oi = 1; m.st = 'oi'; m.at = rand(2.5, 4); m.tgt = null; m.capy.feel('feliz', 2); if (Math.random() < .5) sfx('filhote', { b: m.b, at: m, k: 'feliz', v: .7 }); if (Math.random() < .4) fx.puff('coracao', m.x, m.y + 1.2, m.z, { vy: .7, col: 0xff6a88, s: .3, d: 1.2 }); } if (d > 30) m.oi = 0;
    if (m.st === 'usa' && m.spot) { useTick(m, dt, beat); continue; }
    let go = 1e9; if (m.st === 'brinca' && m.par && res.includes(m.par)) { go = steer(m, m.par.x, m.par.z, 4.6, dt, 1.3); if (go < 1.5) { m.at = 0; hop(m, 4); hop(m.par, 4.5); m.par.st = 'brinca'; m.par.par = m; m.par.at = rand(2, 5); sfx('filhote', { b: m.b, at: m, k: 'ri', v: .7 }); } } else if (m.tgt) { const sp = m.st === 'nada' ? 1.5 : m.st === 'festa' ? 4 : m.st === 'colo' ? clamp(d * .5, 2.4, 6) : 2.1; go = steer(m, m.tgt[0], m.tgt[1], sp, dt, .5); if (go < .6 || (m.pres = (m.pres || 0) + dt) > 16) { m.tgt = null; m.pres = 0; if (m.st === 'nada' && Math.random() < .7) { const w = wetSpot(here || PONDS[0]); if (w && Math.random() < .6) m.tgt = w; } } } else { rest(m, dt); if (m.sw) { m.yaw += Math.sin(m.t * .21 + m.b.voz * 30) * .12 * dt; } }
    if (!m.tgt) { if (m.st === 'dorme') { still = 'sleep'; if (Math.random() < dt * .12 && d < 25) fx.puff('zzz', m.x, m.y + .9, m.z, { vy: .4, sway: .4, d: 2, s: .26 }); } else if (m.st === 'colo') { m.colT += dt; still = m.colT > 7 + m.b.voz * 9 ? 'sleep' : 'sit'; m.yaw = dampA(m.yaw, m.colT > 5 ? pl.yaw + (m.vaga & 1 ? .5 : -.5) : Math.atan2(pl.pos.x - m.x, pl.pos.z - m.z), 2.5, dt); if (m.colT < dt * 1.5) { m.capy.feel('feliz', 4); sfx('filhote', { b: m.b, at: m, k: 'feliz', v: .5 }); fx.puff('coracao', m.x, m.y + 1.2, m.z, { vy: .7, col: 0xff6a88, s: .3, d: 1.2 }); } } else if (m.st === 'senta' || m.st === 'oi') still = 'sit'; else if (m.st === 'chuva') { still = 'sit'; if (m.copa) m.yaw = dampA(m.yaw, Math.atan2(m.x - m.copa.x, m.z - m.copa.z), 3, dt); if (weather.rain < .15) m.at = Math.min(m.at, rand(.2, 3)); else if (!m.capy.act && Math.random() < dt * .1) m.capy.play('shake'); } else if (m.st === 'come') { still = 'idle'; if (!m.capy.act) m.capy.play('eat'); } else if (m.st === 'festa') { still = 'dance'; m.yaw = dampA(m.yaw, Math.atan2(party.x - m.x, party.z - m.z), 3, dt); } if (m.st === 'oi') m.yaw = dampA(m.yaw, Math.atan2(pl.pos.x - m.x, pl.pos.z - m.z), 5, dt); }
    if (m.sw && m.st === 'dorme' && !m.tgt) m.st = 'nada'; anim(m, dt, still, beat); if (m.sw && Math.random() < dt * (m.sp > .3 ? .9 : .25)) fx.ring({ x: m.x, y: water(m.x, m.z), z: m.z }, .9); if (!m.capy.act && still !== 'sleep' && Math.random() < dt * .05) m.capy.play(pick(['yawn', 'scratch', 'nod', 'sneeze'])); parade.sync(m, dt);
  }
}
// aproxima do lugar, pula para dentro, faz a pose. Com rota, percorre os pontos (escorregador, balanço, trampolim).
function useTick(m, dt, beat) {
  const s = m.spot, e = s.rota ? s.rota[0] : [s.x, s.y, s.z]; if (m.fase === 0) { const ex = s.ex ?? e[0], ez = s.ez ?? e[2], q = steer(m, ex, ez, 2.6, dt, .5); anim(m, dt); m.pres = (m.pres || 0) + dt; if (q < .75) { m.fase = .5; m.q = 0; m.p0 = [m.x, m.y, m.z]; m.capy.bump(1.2); m.pres = 0; } else if (m.pres > 22) { m.pres = 0; m.at = -1; free(m); } parade.sync(m, dt); return; }
  m.fix = true; m.noP = true; if (m.fase === .5) { m.q = Math.min(1, m.q + dt * 2.2); const k = m.q; m.x = m.p0[0] + (e[0] - m.p0[0]) * k; m.z = m.p0[2] + (e[2] - m.p0[2]) * k; m.y = m.p0[1] + (e[1] - m.p0[1]) * k + Math.sin(k * Math.PI) * .9; m.pose = 'air'; if (s.yaw != null) m.yaw = dampA(m.yaw, s.yaw, 8, dt); if (k >= 1) { m.fase = 1; m.q = 0; m.capy.bump(.78); } m.sw = false; m.sp = 0; anim(m, dt); m.pose = null; parade.sync(m, dt); return; }
  if (s.rota) { const R = s.rota, i = Math.min(R.length - 2, m.q | 0), a = R[i], b = R[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || .1; m.vel = damp(m.vel || 1, b[3] || 2, 2, dt); m.q += m.vel * dt / L; const k = clamp(m.q - i); m.x = a[0] + (b[0] - a[0]) * k; m.y = a[1] + (b[1] - a[1]) * k + (b[5] ? Math.sin(k * Math.PI) * b[5] : 0); m.z = a[2] + (b[2] - a[2]) * k; m.yaw = dampA(m.yaw, Math.atan2(b[0] - a[0], b[2] - a[2]), 12, dt); m.pose = b[4] || 'walk'; m.capy.groundPitch = 0; m.sp = m.vel; m.sw = false; anim(m, dt, 'idle', beat); parade.sync(m, dt); if (m.q >= R.length - 1) { m.vel = 0; m.pose = null; free(m); m.sw = false; m.y += .05; m.at = rand(2, 6); m.st = 'nada'; m.tgt = null; if (s.fim) s.fim(m); } return; }
  const q = s.mov ? s.mov(m.t, V) : s; m.x = q.x ?? s.x; m.y = q.y ?? s.y; m.z = q.z ?? s.z; m.yaw = q.yaw ?? s.yaw ?? m.yaw; m.pose = s.pose; m.sp = 0; m.sw = false; anim(m, dt, s.pose, beat); parade.sync(m, dt); if (s.tick && Math.random() < dt * .4) s.tick(m); if (m.at < .1) { free(m); m.pose = null; m.y += .1; m.st = 'livre'; m.at = -1; const x = s.ex ?? s.x + .9, z = s.ez ?? s.z + .9; m.x = x; m.z = z; m.y = groundY(x, z, m.y + 1); }
}
export const bodies = () => res.filter(m => !m.noP);
export function steerOut(m, a, dt) { steer(m, m.x + Math.sin(a) * 6, m.z + Math.cos(a) * 6, 5.5, dt); anim(m, dt); }
