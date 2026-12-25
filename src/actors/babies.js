// Filhotes perdidos: cada um numa situação. Achar é sempre uma ceninha.
import * as T from '../../vendor/three.js';
import { G, U } from '../env.js';
import { S } from '../save.js';
import { BABIES, NOMES } from '../data/babies.js';
import { TR } from '../data/traits.js';
import { FRUITS } from '../data/fruits.js';
import { L } from '../i18n.js';
import { Capy, makeLook, randomLook, FURS } from './capy.js';
import { pl, groundY, addPlat, plats } from './player.js';
import * as parade from './parade.js';
import { steer, rest, anim, hop } from './move.js';
import { dropShadow } from './shadow.js';
import { provide } from '../game/interact.js';
import { SPECIES, matLush, matSolid, near, addCollider, removeCollider, plant, trees } from '../world/flora.js';
import { height, water, slope, isPath } from '../world/terrain.js';
import { cyl, cone, blob, join, ball, limb, xf, paint } from '../geo.js';
import { VM } from './rig.js';
import { emit, on, after, rand, rng, dist2, damp, dampA, TAU, clamp, strHash, pick, wrapA } from '../util.js';
import { clock, weather, isNight } from '../world/sky.js';
import { sfx } from '../audio/sfx.js';
import * as fx from '../fx.js';
import { makeDuck } from './animals.js';

export const wild = []; export const open = [true, false, false, false, false, false, false]; export const pausedW = { v: false };
export function lookOf(b) { if (b.look) return b.look; const h = strHash(b.id), o = { seed: h % 40, size: .92 + (h % 17) / 100 }; b.look = makeLook(b.fur.replace('0', ''), b.mk || '', o); if (b.fur.endsWith('0')) b.look.gold = false; return b.look; }
// viajantes: gente nova que segue chegando. Tudo sai da semente.
const FT = Object.keys(TR), SIT = ['moita', 'tronco', 'dorme', 'pega', 'esconde', 'fome', 'medo', 'aberto', 'vitoria', 'noite'];
export function traveller(seed) { const r = rng(seed * 7919 + 13), gold = r() < .035, look = randomLook(r); if (gold) Object.assign(look, makeLook('dourada', 'sardas', { seed: look.seed, size: look.size })); const n = NOMES[(r() * NOMES.length) | 0], keys = Object.keys(FRUITS); return { id: 't' + seed, n, trav: seed, look, gold, tr: FT[(r() * 12) | 0], voz: .3 + r() * .6, f: keys[(r() * keys.length) | 0], s: SIT[(r() * SIT.length) | 0], q: r() }; }
const cache = {}; export function baby(id) { if (cache[id]) return cache[id]; const b = BABIES.find(b => b.id === id); if (b) return cache[id] = b; if (id[0] === 't') { const t = S.trav.find(t => t.id === id); return cache[id] = Object.assign(traveller(+id.slice(1)), t ? { n: t.n } : {}); } if (id[0] === 'o') { const t = S.trav.find(t => t.id === id); return t && (cache[id] = { ...t, look: { ...t.look }, voz: (strHash(id) % 60) / 100 + .3 }); } }
export const nameOf = id => S.fam[id]?.n || baby(id)?.n || '?';
export const forget = () => { for (const k in cache) if (k[0] === 't' || k[0] === 'o') delete cache[k]; };

// ---- achar um lugar decente perto do ponto pedido
export function fit(x, z, o = {}) { const s = {}; for (let i = 0; i < 260; i++) { const a = i * 2.4, r = Math.sqrt(i) * (o.st || 1.6), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, d = water(px, pz) - height(px, pz); if (o.water ? d < (o.deep || .9) : d > -.35) continue; if (!o.water) { slope(px, pz, s); if (s.m > (o.sl || .38)) continue; } let ok = true; if (!o.free) for (const c of near(px, pz)) if (dist2(px, pz, c.x, c.z) < c.r + (o.pad || 1.1)) { ok = false; break; } if (ok) return [px, pz]; } return [x, z]; }
const mesh = (geo, mat = VM) => { const m = new T.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; G.scene.add(m); return m; };
let logG, padG, bushG; const props = {
  moita(w) { bushG ||= SPECIES.arbusto.g(); const m = mesh(bushG, matLush); m.position.set(w.x, height(w.x, w.z) - .1, w.z); m.scale.setScalar(1.55); return m; },
  tronco(w) { logG ||= (() => { const o = new T.CylinderGeometry(.78, .82, 2.5, 12, 1, true).rotateX(Math.PI / 2), i = new T.CylinderGeometry(.62, .62, 2.5, 12, 1, true).rotateX(Math.PI / 2); const ix = i.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k]; ix[k] = ix[k + 1]; ix[k + 1] = t; } const ring = z => { const g = new T.RingGeometry(.62, .8, 12); if (z < 0) g.rotateY(Math.PI); return paint(g.translate(0, 0, z), 0xd2ab7c); }; return join([paint(o, 0x7a5a3e, { jit: .2 }), paint(i, 0x3a2a1e), ring(1.25), ring(-1.25), blob(.4, 0x6fa84c, { flat: .35 }).translate(.15, .8, -.3), blob(.3, 0x82b858, { flat: .35 }).translate(-.2, .78, .5), limb([.6, .3, -.6], [1.15, .85, -.8], .14, .08, 0x7a5a3e)]); })(); const m = mesh(logG); m.position.set(w.x, height(w.x, w.z) + .68, w.z); m.rotation.y = w.yaw; return m; },
  pad(w) { padG ||= (() => { const g = SPECIES.vitoria.g(); return g; })(); const m = mesh(padG, matLush); m.scale.setScalar(1.15); return m; },
};
// ---- nascer e sumir conforme a mãe anda
export function spawn(b, o = {}) {
  const k = b.s.split(':')[0], w = { b, k, t: rand(0, 5), cry: rand(1, 4), n: 0, x: b.p[0], z: b.p[1], yaw: (strHash(b.id) % 628) / 100, r: .5, sp: 0, ...o };
  if (!b.fit) b.fit = o.at || (k === 'alto' || k === 'planar' || k === 'alto2' && b.top ? b.p : fit(b.p[0], b.p[1], k === 'vitoria' || k === 'vitoria2' || k === 'deriva' ? { water: true } : { sl: k === 'alto2' ? .9 : .38 })); [w.x, w.z] = b.fit; if (k === 'alto') { w.x -= 1; w.z -= .3; } w.hx = w.x; w.hz = w.z;
  const c = w.capy = new Capy({ look: lookOf(b), baby: true }); G.scene.add(c.root); Object.assign(w, { m: null }); const mm = parade.makeMember(b, c); mm.x = w.x; mm.z = w.z; w.m = mm; mm.yaw = w.yaw; mm.y = groundY(w.x, w.z, 1e3); mm.fix = true; mm.wild = w; w.ready = k === 'aberto' || k === 'alto' || k === 'alto2' || k === 'planar' || k === 'ilha' || k === 'npc';
  if (k === 'moita') w.prop = props.moita(w); if (k === 'tronco') { w.prop = props.tronco(w); w.cols = [-1, 0, 1].map(i => addCollider({ x: w.x + Math.sin(w.yaw) * i * .8, z: w.z + Math.cos(w.yaw) * i * .8, r: .75, y: mm.y, top: mm.y + 1.5 })); mm.x += Math.sin(w.yaw) * .5; mm.z += Math.cos(w.yaw) * .5; }
  if (k === 'vitoria' || k === 'deriva' || k === 'vitoria2') { w.prop = props.pad(w); w.float = true; }
  if (k === 'pato') { w.ducks = Array.from({ length: 5 }, (_, i) => { const d = makeDuck(i); d.a = i / 5 * TAU; G.scene.add(d.g); return d; }); }
  if (k === 'rastro') { const a = w.yaw; w.path = b.trilha || [0, 1, 2, 3].map(i => fit(w.x + Math.sin(a) * (3 - i) * 13 + Math.cos(a) * (i % 2 ? 6 : -6) * (i < 3), w.z + Math.cos(a) * (3 - i) * 13 - Math.sin(a) * (i % 2 ? 6 : -6) * (i < 3))); w.path[3] = [w.x, w.z]; }
  if (k === 'pega') w.spots = [1, 2, 3].map(i => fit(w.x + Math.cos(w.yaw + i * 2.2) * 11, w.z + Math.sin(w.yaw + i * 2.2) * 11));
  if (k === 'esconde') { w.spots = hideSpots(w); [mm.x, mm.z] = w.spots[0]; }
  wild.push(w); return w;
}
function hideSpots(w) { const o = [], used = new Set(); for (let r = 4; r < 32 && o.length < 3; r += 4) for (let a = 0; a < 6.2; a += .6) { const x = w.x + Math.cos(a) * r, z = w.z + Math.sin(a) * r; for (const c of near(x, z)) { if (used.has(c) || c.r > 1.6 || c.r < .28 || o.length >= 3) continue; if (o.some(q => dist2(q[0], q[1], c.x, c.z) < 7)) continue; const an = Math.atan2(c.x - w.x, c.z - w.z), px = c.x + Math.sin(an) * (c.r + .75), pz = c.z + Math.cos(an) * (c.r + .75); if (water(px, pz) - height(px, pz) > -.2) continue; used.add(c); o.push([px, pz]); } } while (o.length < 3) o.push(fit(w.x + rand(-9, 9), w.z + rand(-9, 9))); return o; }
export function despawn(w, keep) { const i = wild.indexOf(w); if (i >= 0) wild.splice(i, 1); if (w.prop) { G.scene.remove(w.prop); } w.cols?.forEach(removeCollider); w.ducks?.forEach(d => G.scene.remove(d.g)); if (!keep) { G.scene.remove(w.capy.root); w.capy.dispose(); dropShadow(w.m.sh); } }
const inLine = id => S.line.includes(id); export const known = id => !!S.fam[id] || inLine(id);
export const active = b => !known(b.id) && !S.found[b.id] && open[b.r] && !(b.s.startsWith('npc') && !S.npc[b.s.slice(4) + '_ok']) && !(b.r === 6 && !S.flags.baleia) && !(b.s === 'vitoria2' && !S.springs.includes('lencois'));
// viajante do momento: um por vez por região aberta, sempre a uma caminhada de distância
export const travs = []; let tt = 0;
function tickTravel() {
  if (!S.flags.viajantes) return; const rs = [0, 1, 2, 3, 4, 5].filter(r => open[r] && !BABIES.some(b => b.r === r && active(b) && !/noite|chuva|planar/.test(b.s))); for (const r of rs) { if (travs.some(b => b.r === r)) continue; let sd = S.today?.trav?.[r]; if (!S.today) return; S.today.trav ||= {}; if (!sd) { sd = ++S.tseed; S.today.trav[r] = sd; } if (S.fam['t' + sd] || inLine('t' + sd)) { S.today.trav[r] = 0; continue; } const b = traveller(sd); b.r = r; const R = [[0, 60, 120], [-240, -20, 95], [245, 0, 95], [-205, 225, 90], [-5, -235, 95], [190, 262, 85]][r], q = rng(sd + 5); for (let i = 0; i < 40; i++) { const a = q() * TAU, d = Math.sqrt(q()) * R[2], x = R[0] + Math.cos(a) * d, z = R[1] + Math.sin(a) * d, w = water(x, z) - height(x, z); if (b.s === 'vitoria' ? w > .9 : w < -.5 && slope(x, z, {}).m < .35) { b.p = [x, z]; break; } } if (!b.p) { b.s = 'aberto'; b.p = [R[0], R[1]]; } travs.push(b); }
}
export const pool = () => [...BABIES, ...travs];
export function nearest(x, z, f) { let r = null, d = 1e9; for (const b of pool()) if (active(b) && (!f || f(b))) { const q = dist2(x, z, (b.fit || b.p)[0], (b.fit || b.p)[1]); if (q < d) { d = q; r = b; } } return r && { b: r, d, x: (r.fit || r.p)[0], z: (r.fit || r.p)[1] }; }
const has = t => parade.line.some(m => m.b.tr === t); export const inParade = has;
// ---- a cada quadro
const V = new T.Vector3(); let chk = 0;
export function update(dt) {
  if ((chk -= dt) < 0) { chk = .5; tickTravel(); for (let i = travs.length - 1; i >= 0; i--) if (known(travs[i].id)) travs.splice(i, 1); for (const b of pool()) { if (!active(b)) continue; const q = b.fit || b.p, d = dist2(q[0], q[1], pl.pos.x, pl.pos.z), w = wild.find(w => w.b === b); if (!w && d < 78) { if (b.s === 'noite' && !isNight() || b.s === 'chuva' && weather.rain < .4) continue; spawn(b); } else if (w && !w.busy && (d > 100 || b.s === 'noite' && !isNight() && d > 25)) despawn(w); } }
  for (const w of wild.slice()) tick(w, dt);
}
const seen = w => dist2(w.m.x, w.m.z, pl.pos.x, pl.pos.z);
function face(m, dt, k = 4) { m.yaw = dampA(m.yaw, Math.atan2(pl.pos.x - m.x, pl.pos.z - m.z), k, dt); }
function tick(w, dt) {
  const m = w.m, c = w.capy, d = seen(w), k = w.k; w.t += dt; m.t += dt; if (w.busy) { parade.sync(m, dt); return; }
  // choro
  if ((w.cry -= dt) < 0 && !pausedW.v) { w.cry = d < 14 ? rand(5, 8) : rand(6, 11); if (d < 62 && k !== 'dorme' && k !== 'deriva') { const kind = k === 'pega' || k === 'esconde' ? 'ri' : w.ready && d < 6 ? 'manha' : 'chora'; sfx('filhote', { b: w.b, at: m, k: kind, v: kind === 'ri' ? .9 : 1 }); c.sing = kind === 'chora' ? .9 : .4; emit('choro', { x: m.x, y: m.y, z: m.z, d, v: 1 }); } else if (d < 40) { fx.puff('zzz', m.x, m.y + 1, m.z, { vy: .5, sway: .5, d: 2, s: .35 }); if (d < 30) sfx('filhote', { b: w.b, at: m, k: 'sono' }); } }
  if (k === 'aberto' || k === 'npc' || k === 'ilha' || k === 'alto' || k === 'alto2' || k === 'planar' || k === 'noite' || k === 'chuva') {
    rest(m, dt); const near = d < 11; if (near && !w.saw) { w.saw = true; c.feel('susto', .6); hop(m, 3.6); sfx('filhote', { b: w.b, at: m, k: 'oi' }); fx.puff('exclama', m.x, m.y + 1.4, m.z, { vy: .3, s: .5, d: .8 }); } if (near) face(m, dt); anim(m, dt, near ? (w.t % 5 < 1.4 ? 'dance' : 'sit') : k === 'chuva' ? 'bath' : 'cry', w.t * 1.8); if (near && c.emo === 'ok') c.feel('feliz', 1); w.ready = true;
    if (k === 'noite' && Math.random() < dt * 5) fx.puff('vaga', m.x + rand(-3, 3), m.y + rand(.3, 2.4), m.z + rand(-3, 3), { s: .22, d: 2.6, sway: .8, vy: .15, col: 0xd8ff7a, glow: 2.4, inn: .8 });
  } else if (k === 'moita') {
    m.x = w.x; m.z = w.z; rest(m, dt); c.root.visible = d < 26; m.pose = 'hide'; anim(m, dt); const s = Math.max(0, Math.sin(w.t * 2.1)) ** 8; w.prop.rotation.z = Math.sin(w.t * 38) * .07 * s * (d < 30 ? 1 : 0); w.prop.scale.y = 1.55 + s * .1; if (s > .9 && Math.random() < dt * 14 && d < 24) { fx.burst('folha', V.set(w.x, m.y + .9, w.z), 1, { col: [0x7cbf50, 0x5fa64a], v: 1, g: 2, spin: 1, s: .26 }); if (!w.rus) { w.rus = 1; sfx('moita', { at: m, v: .5 }); } } if (s < .1) w.rus = 0; if (d < 9) face(m, dt); w.ready = true;
  } else if (k === 'tronco') { rest(m, dt); m.pose = 'hide'; m.yaw = w.yaw; anim(m, dt); w.ready = true; }
  else if (k === 'vitoria' || k === 'vitoria2' || k === 'deriva') {
    if (k === 'deriva') { const a = w.t * .09; m.x = w.x + Math.cos(a) * 6; m.z = w.z + Math.sin(a) * 6; if (water(m.x, m.z) - height(m.x, m.z) < .5) { m.x = w.x; m.z = w.z; } } const y = water(m.x, m.z); m.y = y + .08 + Math.sin(w.t * 1.4) * .03; w.prop.position.set(m.x, m.y - .1, m.z); w.prop.rotation.set(Math.sin(w.t * 1.1) * .03, w.yaw, Math.cos(w.t * 1.3) * .03); if (Math.random() < dt * .5) fx.ring(V.set(m.x, y, m.z), 1.8); m.sp = 0; m.pose = k === 'deriva' ? 'sleep' : d < 12 ? 'sit' : 'cry'; if (d < 12 && k !== 'deriva') face(m, dt); anim(m, dt); w.ready = true;
  } else if (k === 'dorme') { rest(m, dt); m.pose = 'sleep'; anim(m, dt); w.ready = d < 6; }
  else if (k === 'fome') { rest(m, dt); if (d < 11) face(m, dt); anim(m, dt, d < 11 ? 'sit' : 'cry'); if (d < 14 && (w.bub = (w.bub || 0) - dt) < 0) { w.bub = 2.6; emit('balao', { at: m, fruta: w.b.f, t: 2.4 }); } w.ready = true; }
  else if (k === 'pega') {
    if (w.n < 3) { const s = w.spots[w.n]; if (w.go) { const q = steer(m, s[0], s[1], 6.4, dt); anim(m, dt); if (q < .6 || (w.go += dt) > 5) { w.go = 0; w.n++; sfx('filhote', { b: w.b, at: m, k: 'ri' }); c.play('spin'); } } else { rest(m, dt); face(m, dt); anim(m, dt, w.t % 3 < 1.5 ? 'dance' : 'idle', w.t * 2); if (d < 3.6 && w.n < 3) { w.go = .01; hop(m, 4); sfx('filhote', { b: w.b, at: m, k: 'ri' }); fx.dust(m, 5); if (w.n === 0) emit('dica', 'pega'); } } } else { rest(m, dt); m.pose = 'lie'; anim(m, dt); if (Math.random() < dt) fx.puff('gota', m.x, m.y + 1, m.z, { vy: .8, s: .18, d: .7 }); c.feel('feliz', .5); w.ready = true; }
  } else if (k === 'esconde') {
    if (w.go) { const s = w.spots[w.n]; const q = steer(m, s[0], s[1], 7, dt); anim(m, dt); if (q < .7 || (w.go += dt) > 6) w.go = 0; } else { rest(m, dt); if (w.t % 7 > 5.6) { c.lookX = -.3; } else c.lookX = 0; face(m, dt, 2); m.pose = 'hide'; anim(m, dt); if (d < 2.7) { m.pose = null; hop(m, 5); sfx('filhote', { b: w.b, at: m, k: 'ri' }); fx.puff('exclama', m.x, m.y + 1.4, m.z, { vy: .3, s: .5, d: .8 }); if (w.n < 2) { w.n++; w.go = .01; emit('dica', 'esconde'); } else { w.k = 'aberto'; w.ready = true; } } else w.ready = false; }
  } else if (k === 'medo') {
    const safe = has('valente'), run = pl.speed > 4.4 && !safe; w.calm = clamp((w.calm || 0) + (d < 7 && !run ? dt * .42 : -dt * .1)); if (d < 9 && run && !w.go) { const a = Math.atan2(m.x - pl.pos.x, m.z - pl.pos.z) + rand(-.5, .5), q = fit(m.x + Math.sin(a) * 8, m.z + Math.cos(a) * 8, { st: 1 }); if (dist2(q[0], q[1], w.x, w.z) < 26) w.spots = q; else w.spots = [w.x, w.z]; w.go = .01; w.calm = 0; c.feel('susto', 1.6); sfx('filhote', { b: w.b, at: m, k: 'susto' }); fx.puff('exclama', m.x, m.y + 1.4, m.z, { vy: .3, s: .5, d: .8 }); emit('dica', 'medo'); }
    if (w.go) { const q = steer(m, w.spots[0], w.spots[1], 6.4, dt); anim(m, dt); if (q < .6 || (w.go += dt) > 3) w.go = 0; } else { rest(m, dt); if (d < 13) face(m, dt); m.pose = w.calm > .6 ? null : 'hide'; anim(m, dt, 'sit'); if (w.calm > .6) c.feel('ok', .1); } w.ready = w.calm > .6 || safe;
  } else if (k === 'pato') { rest(m, dt); anim(m, dt, 'dance', w.t * 1.7); const op = w.n >= 3; w.op = damp(w.op || 0, op ? 1 : 0, 1.6, dt); w.ducks.forEach((u, i) => { const a = u.a + w.t * .5 * (1 - w.op), r = 2.1 + w.op * (2 + i * .5), x = w.x + Math.cos(a) * r, z = w.z + Math.sin(a) * r; u.g.position.set(x, groundY(x, z, m.y + 1) + Math.abs(Math.sin(w.t * 7 + i)) * (w.hop > 0 ? .35 : .07), z); u.g.rotation.y = op ? Math.atan2(pl.pos.x - x, pl.pos.z - z) : -a; u.tick(w.t); }); w.hop = Math.max(0, (w.hop || 0) - dt); if (!op) { const dx = pl.pos.x - w.x, dz = pl.pos.z - w.z, q = Math.hypot(dx, dz); if (q < 2.9 && q > .01) { pl.pos.x = w.x + dx / q * 2.9; pl.pos.z = w.z + dz / q * 2.9; if (!w.bump) { w.bump = 1; sfx('quac', { at: m, n: 3 }); w.hop = .5; emit('dica', 'pato'); } } else w.bump = 0; } w.ready = op; }
  else if (k === 'gol') { rest(m, dt); face(m, dt); anim(m, dt, w.t % 4 < 2 ? 'dance' : 'sit', w.t * 1.6); w.ready = !!w.gol; }
  else if (k === 'rastro') { if (w.n < 3 && dist2(pl.pos.x, pl.pos.z, w.path[w.n + 1][0], w.path[w.n + 1][1]) < 6) w.n++; if (w.n < 3) w.ready = d < 5; else w.ready = true; rest(m, dt); if (d < 9) face(m, dt); anim(m, dt, d < 9 ? 'sit' : 'cry'); }
  parade.sync(m, dt); if (k === 'tronco') m.sh.visible = false; if (k === 'moita') m.sh.visible = false; if (w.float) m.sh.visible = false;
}
on('gol', () => { for (const w of wild) if (w.k === 'gol' && seen(w) < 60) { w.gol = 1; w.capy.play('spin'); hop(w.m, 5); } });
// a mãe cantou: quem ouve responde
export function heard(range) {
  let n = 0; for (const w of wild) { const d = seen(w); if (d > range || w.busy) continue; n++; after(.95 + d * .012 + Math.random() * .3, () => { if (w.busy || !wild.includes(w)) return; w.capy.sing = 1; sfx('filhote', { b: w.b, at: w.m, k: w.k === 'dorme' && d > 8 ? 'sono' : 'responde', v: 1.6 }); emit('choro', { x: w.m.x, y: w.m.y, z: w.m.z, d, v: 2 }); });
    if (w.k === 'dorme' && d < 8 || w.k === 'deriva' && d < 7) after(1, () => meet(w, 'acorda')); if (w.k === 'pato' && d < 9) { w.n++; w.hop = .8; after(.7, () => sfx('quac', { at: w.m, n: w.n, f: 300 + w.n * 40 })); if (w.n < 3) emit('dica', 'pato'); }
    if (w.k === 'rastro') { const a = [w.path[w.n][0], w.path[w.n][1]], b = w.path[Math.min(3, w.n + 1)]; if (dist2(pl.pos.x, pl.pos.z, a[0], a[1]) < 24) steps(a, b); else steps([pl.pos.x, pl.pos.z], a); } } return n;
}
export function steps(a, b, col = 0xffe9a0) { const d = dist2(a[0], a[1], b[0], b[1]), n = Math.min(26, d / .85 | 0), an = Math.atan2(b[0] - a[0], b[1] - a[1]); for (let i = 0; i < n; i++) after(.25 + i * .085, () => { const q = (i + .5) / n, sd = i & 1 ? .22 : -.22, x = a[0] + (b[0] - a[0]) * q + Math.cos(an) * sd, z = a[1] + (b[1] - a[1]) * q - Math.sin(an) * sd, y = Math.max(height(x, z), water(x, z)); for (const [u, v, s] of [[0, 0, .34], [.12, .2, .15], [0, .26, .15], [-.12, .2, .15]]) fx.puff('poeira', x + Math.cos(an) * u + Math.sin(an) * v, y + .09, z - Math.sin(an) * u + Math.cos(an) * v, { flat: 1, s, d: 9, col, glow: 1.5, inn: .3 }); if (i % 3 === 0) sfx('vagalume', { v: .8 }); }); }
// ---- o encontro
let meeting = null; export const isMeeting = () => !!meeting; export const setMeet = f => meetScene = f; let meetScene = null;
export function meet(w, how) { if (w.busy || meeting) return; w.busy = true; meeting = w; S.found[w.b.id] = 1; meetScene(w, how, () => { meeting = null; const m = w.m; despawn(w, true); m.fix = false; m.wild = null; m.pose = null; m.t = 0; parade.join(m); S.line.push(w.b.id); delete S.found[w.b.id]; w.capy.root.visible = true; emit('entrou', w.b); }); }
provide.push(offer => {
  if (pausedW.v) return; for (const w of wild) { if (w.busy || !w.ready) continue; const m = w.m, k = w.k; if (/^alto/.test(k) && !w.dica && m.y - pl.pos.y > 1 && dist2(m.x, m.z, pl.pos.x, pl.pos.z) < 7) { w.dica = 1; emit('dica', 'pular'); } if (k === 'alto' && m.y - pl.pos.y > 1.5 && dist2(m.x, m.z, pl.pos.x, pl.pos.z) < 6.5 && (w.perto = (w.perto || 0) + (G.dt || .016)) > 10 && pl.ground) { offer(m.x, m.y, m.z, 5, { icon: 'canto', label: ['Chamar pra baixo', 'Call them down'], pri: 2, dy: 4.5, do: () => { w.desce = 1; meet(w, k); } }); continue; } /* quem não consegue subir também resgata */ const r = /^alto/.test(k) ? 3.3 : k === 'moita' || k === 'tronco' || w.float ? 3.1 : 2.5;
    if (k === 'dorme' || k === 'deriva') { offer(m.x, m.y, m.z, k === 'deriva' ? 4 : 5, { icon: 'canto', label: ['Cantar baixinho', 'Sing softly'], pri: 2, do: 'cantar' }); continue; }
    if (k === 'fome') { const f = w.b.f, h = S.fruit[f] || 0; offer(m.x, m.y, m.z, 2.8, h ? { icon: f, label: ['Dar ' + L([FRUITS[f].n[0]]), 'Give ' + FRUITS[f].n[1]], pri: 2, do: () => { S.fruit[f]--; emit('frutas'); meet(w, 'come'); } } : { icon: f, label: ['Quer ' + FRUITS[f].n[0], 'Wants ' + FRUITS[f].n[1]], pri: 1, do: () => { sfx('filhote', { b: w.b, at: m, k: 'manha' }); emit('dica', { fome: f }); } }); continue; }
    offer(m.x, m.y, m.z, r, { icon: k === 'moita' ? 'espiar' : 'chamego', label: k === 'moita' ? ['Espiar', 'Peek'] : k === 'tronco' ? ['Chamar', 'Call'] : ['Chamego', 'Nuzzle'], pri: 2, dy: /^alto/.test(k) ? 1.5 : 3.2, do: () => meet(w, k) }); }
});
