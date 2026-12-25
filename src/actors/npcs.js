// A vizinhança: quem fala, o que quer e o que tem para contar.
import * as T from '../../vendor/three.js';
import { G, U } from '../env.js';
import { S } from '../save.js';
import { Capy, makeLook } from './capy.js';
import { pl, groundY } from './player.js';
import * as parade from './parade.js';
import { makeQua, ave, bicho, sapo, bird, quad } from './animals.js';
import { wear } from '../data/outfits.js';
import { height, water } from '../world/terrain.js';
import { fit, inParade, nameOf, wild } from './babies.js';
import { steer, rest, anim } from './move.js';
import { box, cyl, limb, join, cone, ball } from '../geo.js';
import { provide } from '../game/interact.js';
import { emit, dist2, dampA, damp, rand, pick, after, clamp } from '../util.js';
import * as fx from '../fx.js';
import { sfx } from '../audio/sfx.js';
import { blobShadow, dropShadow } from './shadow.js';
import { weather } from '../world/sky.js';
export const npcs = {}; export const list = [];
const has = (k, n) => (S.fruit[k] || 0) >= n;
// quem é quem: nome, voz, lugar, quando aparece
export const DEF = {
  capitu: { n: ['Vó Capitu', 'Gran Capitu'], f: 215, at: [12.5, 45.5], cap: ['nuvem', 'focinho'], wear: { body: 'xale' }, r: .8 },
  sindico: { n: ['Síndico', 'The Warden'], f: 330, at: [30.5, 33.5], mk: makeQua, on: () => S.flags.quer_sindico || S.flags.sindico, r: .4, sz: 1.5 },
  joao: { n: ['João-de-barro', 'João the Ovenbird'], f: 520, at: [26, 40], mk: () => ave('joao'), on: () => S.flags.sindico, r: .5, perch: 1.15, sz: 1.9 },
  zuzu: { n: ['Zuzu', 'Zuzu'], f: 610, at: [-24, 47], mk: () => ave('zuzu'), on: () => S.springs.length > 0, r: .8, perch: 1.5, sz: 1.5, stand: 'atelie' },
  pressa: { n: ['Dona Pressa', 'Mrs. Haste'], f: 150, at: [-219, 7], mk: () => bicho('preguica'), r: .7, sz: 1.5, slow: 1 },
  lobo: { n: ['Seu Duzentos', 'Mr. Two Hundred'], f: 185, at: [228, 12], mk: () => bicho('lobo'), r: .8, sz: 1.25 },
  tamandua: { n: ['Abraão, o abraço', 'Hugo the Hugger'], f: 200, at: [286, 40], mk: () => bicho('tamandua'), r: .9, sz: 1.35 },
  juca: { n: ['Jacaré Juca', 'Juca the Caiman'], f: 120, at: [-246, 208], mk: () => bicho('jacare'), r: 1.1, sz: 1.35 },
  tuiuiu: { n: ['Seu Tuiuiú', 'Mr. Jabiru'], f: 240, at: [-158, 251], mk: () => ave('tuiuiu'), r: .6, sz: 1.5 },
  gralha: { n: ['Gralha Azulina', 'Azulina the Jay'], f: 560, at: [23, -178], mk: () => ave('gralha'), r: .5, perch: 1, sz: 1.7 },
  mare: { n: ['Dona Maré', 'Mrs. Tide'], f: 170, at: [148, 351], mk: () => bicho('tartaruga'), r: 1, sz: 1.7 },
  sapo: { n: ['Sapo-cururu', 'Cururu Toad'], f: 95, at: [-46, 112], mk: sapo, r: .5, sz: 1.4 },
  bento: { n: ['Bento', 'Bento'], f: 175, at: [112, 458], cap: ['cinza', 'focinho cinta'], wear: { head: 'chapeu_palha' }, on: () => S.flags.baleia, r: .8 },
};
export const nm = k => DEF[k].n; export const vf = k => ({ f: DEF[k].f });
function make(k) {
  const d = DEF[k], o = npcs[k] = { id: k, d, t: rand(0, 9), r: d.r, fix: true, yaw: 0 }; const home = k === 'bento' && S.flags.bento ? [21.5, 45] : S.npc[k + '_p'] || d.at; /* longe da caixa de correio */ const q = fit(home[0], home[1], { pad: d.r + .3, sl: .5 }); o.x = q[0]; o.z = q[1]; o.y = groundY(o.x, o.z, 1e3); o.sh = blobShadow(d.r * 1.1);
  if (d.cap) { const c = o.capy = new Capy({ look: makeLook(d.cap[0], d.cap[1], { seed: 7, size: 1.02, old: 1 }) }); wear(c, d.wear); G.scene.add(c.root); o.vx = o.vz = o.vy = o.sp = 0; o.b = { voz: .1 }; o.idle = 0; }
  else { const a = o.a = d.mk(); o.g = new T.Group(); a.g.scale.multiplyScalar(d.sz || 1); o.g.add(a.g); G.scene.add(o.g); if (d.perch) { const p = perch(d); p.position.set(o.x, o.y, o.z); p.rotation.y = Math.atan2(-o.x, -o.z); G.scene.add(p); o.py = d.perch; o.poste = p; } }
  o.yaw = Math.atan2(-o.x, -o.z); list.push(o); return o;
}
import { matSolid } from '../world/flora.js';
function perch(d) { const w = 0x8a6444; const g = d.stand === 'atelie' ? [cyl(.09, .11, 1.5, w, 6).translate(0, .75, 0), box(1.1, .08, .1, w).translate(0, 1.5, 0), [-2.2, 2.2].map(s => cyl(.08, .1, 2.4, w, 6).translate(s, 1.2, -.9)), limb([-2.2, 2.3, -.9], [2.2, 2.3, -.9], .02, .02, 0xe0cfa0, 3), [0xf6b3a6, 0xf7d06a, 0xb7d79b, 0xa8d4dc, 0xd3b9e0].map((c, i) => box(.5, .75, .04, c, { jit: .05 }).translate(-1.5 + i * .75, 1.88 + Math.abs(i - 2) * .05, -.9)), box(1.2, .6, .7, 0xa67c54).translate(1.8, .3, .2), box(.5, .1, .5, 0xc8372d).translate(1.7, .65, .2)] : [cyl(.09, .12, d.perch, w, 6).translate(0, d.perch / 2, 0), box(.7, .09, .12, w).translate(0, d.perch, 0), cone(.18, .2, 0xb0683c, 6).translate(.25, .08, .2)]; const m = new T.Mesh(join(g.flat(9)), matSolid); m.castShadow = true; return m; }
export function build() { for (const k in DEF) if (!DEF[k].on || DEF[k].on()) make(k); }
export function appear(k, x, z) { const o = npcs[k] || make(k); if (x != null) { o.tgt = null; o.then = null; o.x = x; o.z = z; o.y = groundY(x, z, 1e3); if (o.poste) o.poste.position.set(x, o.y, z); } fx.burst('poeira', o, 10, { s: .8, v: 1.6 }); return o; }
export function sai(k) { const o = npcs[k]; if (!o) return; fx.burst('poeira', o, 8, { s: .8, v: 1.4 }); G.scene.remove(o.capy ? o.capy.root : o.g); o.capy?.dispose(); if (o.poste) G.scene.remove(o.poste); dropShadow(o.sh); list.splice(list.indexOf(o), 1); delete npcs[k]; }
export const moveTo = (k, x, z) => { const o = npcs[k]; if (!o) return; o.tgt = [x, z]; };
let talkTo = null; export const setTalk = f => talkTo = f; export const busyN = { v: null };
provide.push(offer => { for (const o of list) { if (o.hide || o.tgt) continue; offer(o.x, o.y, o.z, 3.2 + (o.r > .9 ? .6 : 0), { icon: o.ic || 'falar', label: o.lb || ['Falar', 'Talk'], pri: 1.2, h: o.capy ? 2.1 : (o.py || 0) + 1.2, dy: 3.4, do: () => o.d.fala ? o.d.fala(o) : talkTo(o.id, o) }); } });
export function update(dt, beat) {
  for (const o of list) {
    const d = dist2(o.x, o.z, pl.pos.x, pl.pos.z), vis = d < 95 && !o.hide; (o.capy ? o.capy.root : o.g).visible = vis; o.sh.visible = vis && !o.py; if (!vis) continue; o.t += dt; if (o.ride) { o.ride(o, dt); continue; }
    if (o.capy) { if (o.tgt) { const q = steer(o, o.tgt[0], o.tgt[1], o.vel || 3, dt); if (q < .7) { o.tgt = null; o.then?.(); o.then = null; } } else { rest(o, dt); if (d < 9 && !o.noface) o.yaw = dampA(o.yaw, Math.atan2(pl.pos.x - o.x, pl.pos.z - o.z), 3, dt); else if (o.look) o.yaw = dampA(o.yaw, Math.atan2(o.look[0] - o.x, o.look[1] - o.z), 3, dt); } anim(o, dt, o.still || (d < 9 ? 'idle' : 'sit'), beat); if (!o.capy.act && Math.random() < dt * .08) o.capy.play(pick(['yawn', 'nod', 'eat'])); parade.sync(o, dt); continue; }
    if (o.tgt) { const dx = o.tgt[0] - o.x, dz = o.tgt[1] - o.z, q = Math.hypot(dx, dz); if (q < .3) { o.tgt = null; o.then?.(); o.then = null; } else { const s = Math.min(q, (o.vel || 3) * dt); o.x += dx / q * s; o.z += dz / q * s; o.yaw = dampA(o.yaw, Math.atan2(dx, dz), 6, dt); } } else if (d < 9) o.yaw = dampA(o.yaw, Math.atan2(pl.pos.x - o.x, pl.pos.z - o.z), o.d.slow ? .5 : 4, dt);
    const g = Math.max(groundY(o.x, o.z, o.y + 1), water(o.x, o.z)); o.y = damp(o.y, g, 12, dt); const bob = o.tgt ? Math.abs(Math.sin(o.t * 11)) * .12 : busyN.v === o.id ? Math.abs(Math.sin(o.t * 8)) * .06 : 0; o.g.position.set(o.x, o.y + (o.py || 0) + bob, o.z); o.g.rotation.y = o.yaw; o.sh.position.set(o.x, o.y + .05, o.z); if (o.a.st) o.a.st.walk = o.tgt ? 1 : 0; o.a.tick(o.t);
    if (o.id === 'sindico' && !o.tgt && d > 12 && Math.random() < dt * .12) { const w = fit(rand(20, 36), rand(16, 34), {}); o.tgt = w; o.vel = 1.6; }
  }
}
export const bodies = () => list.filter(o => (o.len ??= o.capy ? .92 : .2, !o.hide && !o.ride));
export const setNpcDress = () => {};
