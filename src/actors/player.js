// A mamãe: peso, embalo, barrigada, mergulho e voo de folha.
import * as T from '../../vendor/three.js';
import { G, U, Q } from '../env.js';
import { I, took, buzz } from '../input.js';
import { cam } from '../camera.js';
import { clamp, damp, dampA, lerp, wrapA, emit, rand, smooth } from '../util.js';
import { height, water, flow, slope, biome, lushAt, B, ISLE } from '../world/terrain.js';
import { near } from '../world/flora.js';
import { Capy, makeLook } from './capy.js';
import { blobShadow } from './shadow.js';
import * as fx from '../fx.js';
import { sfx } from '../audio/sfx.js';
import { leaf, limb, join } from '../geo.js';
import { VM } from './rig.js';

export const plats = [];                               // tábuas e pontes: { x, z, ry, hw, hd, y, y2 }
export function platY(x, z, y) { let b = -1e9; for (const p of plats) { const dx = x - p.x, dz = z - p.z; if (Math.abs(dx) > p.R || Math.abs(dz) > p.R) continue; const c = Math.cos(p.ry), s = Math.sin(p.ry), u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) > p.hw || Math.abs(v) > p.hd) continue; const h = p.y + (p.y2 != null ? (p.y2 - p.y) * (v / p.hd * .5 + .5) : 0) + (p.arc ? p.arc * (1 - (v / p.hd) ** 2) : 0); if (h <= y + .75 && h > b) b = h; } return b; }
export const addPlat = p => { p.R = Math.hypot(p.hw, p.hd) + .5; plats.push(p); return p; };
export function groundY(x, z, y) { let h = Math.max(height(x, z), platY(x, z, y)); for (const c of near(x, z)) if (c.top < 1e8 && y > c.top - .45 && (x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r) h = Math.max(h, c.top); return h; }
export function pushOut(o, r, y) { let hit = null; for (const c of near(o.x, o.z)) { if (c.off || y > c.top - .4 || y < c.y - 3) continue; const dx = o.x - c.x, dz = o.z - c.z, m = c.r + r, d2 = dx * dx + dz * dz; if (d2 < m * m && d2 > 1e-6) { const d = Math.sqrt(d2); o.x = c.x + dx / d * m; o.z = c.z + dz / d * m; hit = c; } } return hit; }

export const pl = { pos: new T.Vector3(8, 0, 44), yaw: 0, vx: 0, vz: 0, vy: 0, speed: 0, ground: true, swim: false, slide: false, glide: false, slopeF: 0, jumps: 0, coyote: 0, buf: 0, lock: 0, capy: null, can: { duplo: false, folha: false }, idle: 0, trail: [], ride: null, pose: null, walls: [], stepP: 0, distTot: 0 };
export function build() {
  pl.capy = new Capy({ look: makeLook('castanha', 'barriga', { seed: 2, size: 1 }) }); G.scene.add(pl.capy.root); pl.shadow = blobShadow(1.05);
  const g = join([leaf(3.1, 1.25, 0x6cb84c, { droop: .5, lift: .28, fold: .16, n: 6 }).translate(0, 0, -1.25), limb([0, -.05, -1.6], [0, .1, .2], .05, .04, 0x8ab04a, 5)]); const n = g.attributes.position.count; g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
  pl.leaf = new T.Mesh(g, VM); pl.leaf.position.set(0, 1.62, .35); pl.leaf.scale.setScalar(.001); pl.leaf.castShadow = true; pl.capy.root.add(pl.leaf);
}
export function place(x, z, yaw = pl.yaw) { pl.pos.set(x, 0, z); const w = water(x, z); pl.pos.y = Math.max(groundY(x, z, 1e3), w); pl.yaw = yaw; pl.vx = pl.vz = pl.vy = 0; pl.ground = true; pl.slide = pl.glide = pl.swim = false; pl.trail.length = 0; pl.capy.root.position.copy(pl.pos); pl.capy.root.rotation.y = yaw; }
const S = {}, tmp = new T.Vector3();
export function update(dt) {
  const p = pl.pos, c = pl.capy; if (pl.ride) { pl.ride(dt); c.root.position.copy(p); c.root.rotation.y = pl.yaw; c.update(dt); pl.shadow.visible = false; return; }
  let mx = 0, mz = 0; const free = pl.lock <= 0 && !cam.shot; pl.lock = Math.max(0, pl.lock - dt);
  if (free) { const a = cam.yaw, s = Math.sin(a), k = Math.cos(a); mx = I.x * k + I.y * s; mz = -I.x * s + I.y * k; } else if (pl.auto) { const dx = pl.auto.x - p.x, dz = pl.auto.z - p.z, d = Math.hypot(dx, dz); if (d < .5) { const f = pl.auto.then; pl.auto = null; f?.(); } else { mx = dx / d * (pl.auto.m || .5); mz = dz / d * (pl.auto.m || .5); } }
  if (free && I.dragging && 0) pl.idle = 0; const m = Math.min(1, Math.hypot(mx, mz)); if (m > .05) pl.idle = 0; else pl.idle += dt;
  const wl = water(p.x, p.z), gy = groundY(p.x, p.z, p.y + .1), deep = wl - gy; slope(p.x, p.z, S); const onPlat = gy > height(p.x, p.z) + .05; if (onPlat) S.x = S.z = S.m = 0;
  const fx0 = Math.sin(pl.yaw), fz0 = Math.cos(pl.yaw); pl.slopeF = damp(pl.slopeF, S.x * fx0 + S.z * fz0, 10, dt);
  if (took('jump') && free) pl.buf = .14; pl.buf -= dt; if (!free) pl.buf = 0;
  const wasSwim = pl.swim; pl.swim = deep > .62 && p.y < wl + .08 && !(pl.vy > 1);
  if (pl.swim && !wasSwim) { sfx('splash', { v: clamp(.4 + Math.abs(pl.vy) * .07 + pl.speed * .04) }); fx.splash(tmp.set(p.x, wl, p.z), 16, 2 + Math.abs(pl.vy) * .2); pl.vy *= .2; pl.slide = pl.glide = false; c.bump(.8); buzz(25); emit('agua'); }
  if (!pl.swim && wasSwim && pl.vy <= 1) { c.wet = 1; pl.shakeT = 1.1; }
  // ---- velocidade pretendida
  const walk = m < .5 ? m * 6.2 : lerp(3.1, pl.can.vento ? 8.7 : 7.4, (m - .5) * 2); let want = walk, acc = 13;
  if (pl.swim) { want = m * (pl.can.nado ? 6.6 : 4.7); acc = 5; } else if (pl.glide) { want = m > .1 ? 10 : 6.5; acc = 2.2; } else if (!pl.ground) { want = Math.max(walk, m * 7.4); acc = 4.5; } else want *= clamp(1 - Math.max(0, S.x * mx + S.z * mz) * .5, .45, 1);
  if (!pl.swim && deep > .12) want *= .78;
  let tx = m > .01 ? mx / m * want : 0, tz = m > .01 ? mz / m * want : 0;
  if (pl.glide && m <= .1) { tx = fx0 * want; tz = fz0 * want; }
  // ---- barrigada: ladeira abaixo correndo, o chão vira escorregador
  if (pl.ground && !pl.swim && !onPlat && !pl.slide && S.m > .36 && pl.speed > 4.6 && (S.x * pl.vx + S.z * pl.vz) < -.3 * pl.speed) { pl.slT = (pl.slT || 0) + dt; if (pl.slT > .22) { pl.slide = true; sfx('barrigada'); emit('barrigada'); c.bump(.8); } } else if (!pl.slide) pl.slT = 0;
  if (pl.slide) {
    pl.vx += (-S.x * 19 + mx * 9) * dt; pl.vz += (-S.z * 19 + mz * 9) * dt; const fr = Math.exp(-(S.m > .2 ? .42 : 1.5) * dt); pl.vx *= fr; pl.vz *= fr; const v = Math.hypot(pl.vx, pl.vz); if (v > 15) { pl.vx *= 15 / v; pl.vz *= 15 / v; }
    if (Math.random() < dt * 26) fx.dust(tmp.set(p.x - fx0 * .5, p.y, p.z - fz0 * .5), 1, biome(p.x, p.z) === B.lencois ? 0xfff2d0 : 0xa8c878); if (v < 4 || !pl.ground && pl.vy < -9) { pl.slide = false; pl.slT = 0; }
  } else { const k = 1 - Math.exp(-(m > .01 || !pl.ground ? acc : pl.swim ? 2.6 : 15) * dt); pl.vx += (tx - pl.vx) * k; pl.vz += (tz - pl.vz) * k; }
  // correnteza
  let cx = 0, cz = 0; if (pl.swim) { const f = flow(p.x, p.z); cx = f.x * 1.9; cz = f.z * 1.9; }
  // ---- pulo
  pl.coyote = pl.ground || pl.swim ? .12 : pl.coyote - dt; if (pl.ground || pl.swim) pl.jumps = 0;
  if (pl.buf > 0 && pl.coyote > 0) { pl.vy = pl.swim ? 7.4 : 8.6; if (pl.swim) { fx.splash(tmp.set(p.x, wl, p.z), 10); sfx('splash', { v: .35 }); pl.swim = false; } pl.ground = false; pl.coyote = 0; pl.buf = 0; pl.jumps = 1; pl.jy = p.y; if (pl.slide) { pl.slide = false; pl.slT = -.3; } c.bump(1.22); sfx('pulo'); fx.dust(p, 3); emit('pulo'); }
  else if (pl.buf > 0 && !pl.ground && !pl.swim) {
    if (pl.can.duplo && pl.jumps < 2) { pl.jumps = 2; pl.vy = 8.2; pl.glide = false; pl.buf = 0; c.bump(1.25); c.play('spin', .45); sfx('pulo2'); fx.burst('petala', p, 8, { col: [0xffc93c, 0xff9db8, 0xffffff], v: 2, vy: .6, g: 2, s: .22, spin: 1 }); emit('pulo2'); }
    else if (pl.can.folha && !pl.glide) { pl.glide = true; pl.buf = 0; sfx('folha'); c.bump(1.1); emit('planar'); } else if (pl.glide) { pl.glide = false; pl.buf = 0; }
  }
  if (pl.ground || pl.swim) pl.agarra = 0;
  else if (!pl.glide && !pl.agarra && m > .3 && pl.vy < 5) { // focinho na beirada: ela se puxa para cima
    const hx = p.x + mx / m * 1.1, hz = p.z + mz / m * 1.1; for (const k of near(hx, hz)) { const up = k.top - p.y; if (k.off || up < .2 || up > 1.15 || Math.hypot(hx - k.x, hz - k.z) > k.r + .15) continue; pl.agarra = 1; pl.boost = true; pl.vy = Math.max(pl.vy, Math.sqrt(44 * (up + .3))); c.bump(1.16); sfx('pulo', { p: 1.2, v: .6 }); break; }
  }
  if (!pl.ground && !pl.swim) { let g = 22; if (pl.vy > 0 && !I.jumpHeld && pl.jumps === 1 && !pl.boost) g = 30; pl.vy -= g * dt; if (pl.glide) { const lift = U.uWind.value > .8 ? -1.2 : -1.9; pl.vy = Math.max(pl.vy, lift); if (pl.vy < lift + .1) pl.vy = damp(pl.vy, lift, 5, dt); } pl.vy = Math.max(pl.vy, -26); if (pl.vy < 0) pl.boost = false; }
  // correntes de ar quente: a folha sobe
  if (pl.glide) for (const t of pl.therm || []) if ((p.x - t.x) ** 2 + (p.z - t.z) ** 2 < t.r * t.r && p.y < t.top) pl.vy = damp(pl.vy, 6.5, 4, dt);
  // ---- integra e colide
  const ox = p.x, oz = p.z; let nx = p.x + (pl.vx + cx) * dt, nz = p.z + (pl.vz + cz) * dt; const nh = groundY(nx, nz, p.y + .1), rise = nh - p.y, run = Math.hypot(nx - ox, nz - oz);
  if (!pl.swim && run > 1e-5 && rise / run > 1.35 && rise > .06 && pl.ground || !pl.ground && rise > .5) { // paredão: escorrega de lado
    slope(nx, nz, S); const l = S.m || 1, ux = S.x / l, uz = S.z / l, d = (nx - ox) * ux + (nz - oz) * uz; if (d > 0) { nx -= ux * d * 1.05; nz -= uz * d * 1.05; const q = pl.vx * ux + pl.vz * uz; if (q > 0) { pl.vx -= ux * q; pl.vz -= uz * q; } } if (groundY(nx, nz, p.y + .1) - p.y > .5) { nx = ox; nz = oz; }
  }
  p.x = nx; p.z = nz; const hit = pushOut(p, .42, p.y); if (hit && pl.speed > 6.5 && !pl.hitT && (pl.vx * (hit.x - p.x) + pl.vz * (hit.z - p.z)) > 3) { pl.hitT = .8; emit('topada', hit); sfx('toc'); c.bump(.8); pl.vx *= .4; pl.vz *= .4; if (hit.x !== undefined) fx.burst('folha', { x: hit.x, y: p.y + 2.4, z: hit.z }, 5, { col: [0x7cbf50, 0x5fa64a], v: .8, vy: .2, g: 1.2, sway: 1, spin: 1, d: 2.2, s: .3 }); } pl.hitT = Math.max(0, (pl.hitT || 0) - dt) || 0;
  // a cabeça também ocupa lugar: nada de focinho dentro da pedra
  if (!pl.swim) { const sx = Math.sin(pl.yaw), sz = Math.cos(pl.yaw), hd = { x: p.x + sx * .95, z: p.z + sz * .95 }, hx = hd.x, hz = hd.z; pushOut(hd, .3, p.y + .3); p.x += hd.x - hx; p.z += hd.z - hz; }
  for (const w of pl.walls) { const dx = p.x - w.x, dz = p.z - w.z, d = Math.hypot(dx, dz); if (w.on && d < w.r) { p.x = w.x + dx / d * w.r; p.z = w.z + dz / d * w.r; emit('neblina', w); } }
  const di = Math.hypot(p.x - ISLE.x, p.z - ISLE.z); if (di < ISLE.r + 22) { if (di > ISLE.r + 6) { const k = (di - ISLE.r - 6) * 3 * dt / di; pl.vx -= (p.x - ISLE.x) * k; pl.vz -= (p.z - ISLE.z) * k; if (di > ISLE.r + 16) { p.x = ISLE.x + (p.x - ISLE.x) / di * (ISLE.r + 16); p.z = ISLE.z + (p.z - ISLE.z) / di * (ISLE.r + 16); emit('marforte'); } } } else if (p.z > 412) { p.z = Math.min(p.z, 424); pl.vz -= (p.z - 412) * 3 * dt; emit('marforte'); } p.x = clamp(p.x, -376, 376); p.z = Math.max(p.z, -352);
  const gy2 = groundY(p.x, p.z, p.y + .35), wl2 = water(p.x, p.z);
  if (pl.swim) { p.y = damp(p.y, Math.max(wl2, gy2), 9, dt); pl.vy = 0; pl.ground = false; if (wl2 - gy2 < .55) { pl.swim = false; pl.ground = true; p.y = Math.max(p.y - .0, gy2); c.wet = 1; pl.shakeT = 1.1; } }
  else if (pl.ground) { if (gy2 < p.y - .55) { pl.ground = false; pl.vy = pl.slide ? Math.min(0, -pl.slopeF) : 0; pl.jy = p.y; } else p.y = gy2 > p.y ? gy2 : damp(p.y, gy2, 26, dt); }
  else { p.y += pl.vy * dt; if (p.y <= gy2 && pl.vy <= 0) { const imp = -pl.vy; p.y = gy2; pl.ground = true; pl.glide = false; pl.vy = 0; if (imp > 3) { c.bump(clamp(1 - imp * .022, .62, .92)); sfx('pouso', { v: clamp(imp / 16) }); fx.dust(p, 3 + imp * .4 | 0); if (imp > 13) { buzz(30); cam.shake = Math.max(cam.shake, .35); } } emit('pouso', (pl.jy ?? p.y) - p.y); } }
  pl.air = !pl.ground && !pl.swim;
  // ---- giro e pose
  pl.speed = Math.hypot(pl.vx, pl.vz); const oy = pl.yaw; if (pl.speed > .35) pl.yaw = dampA(pl.yaw, Math.atan2(pl.vx, pl.vz), pl.slide ? 6 : pl.glide ? 3 : 11, dt); c.turn = damp(c.turn, clamp(wrapA(pl.yaw - oy) / (dt || .016) * .22, -1, 1), 8, dt);
  c.speed = pl.speed; c.vy = pl.vy; c.groundPitch = pl.ground && !pl.swim ? Math.atan(pl.slopeF) * .85 : 0;
  c.pose = pl.pose || (pl.swim ? pl.speed < .3 && pl.idle > 5 ? 'float' : 'swim' : pl.glide ? 'glide' : pl.air ? 'air' : pl.slide ? 'slide' : pl.idle > 26 ? 'lie' : pl.idle > 9 ? 'sit' : 'walk'); if (pl.pose && m > .2 && free) pl.pose = null;
  if (pl.shakeT > 0 && pl.ground && !pl.swim) { pl.shakeT -= dt; if (pl.shakeT <= 0) { c.play('shake'); sfx('sacode'); fx.burst('gota', p, 18, { col: [0xffffff, 0xbfeaf2], v: 3, vy: 2.6, g: 8, s: .16, d: .7, up: .9, R: .5 }); emit('sacode'); } }
  { let ly = 0, lx = 0; if (pl.idle > 1.1 && !pl.pose && pl.lock <= 0 && !cam.shot && !pl.air) { const cyc = (pl.idle * .22 | 0) % 3; let a = null; if (cyc < 2 && pl.olha) a = Math.atan2(pl.olha.x - p.x, pl.olha.z - p.z); else if (cyc < 2 || cyc === 2 && !pl.olha) a = cam.yaw; if (a != null) { ly = clamp(wrapA(a - pl.yaw), -1.05, 1.05); lx = .1; } } c.lookY = damp(c.lookY, ly, 3.2, dt); c.lookX = damp(c.lookX, lx, 3, dt); }
  if (pl.idle > 4 && pl.idle < 25 && !c.act && Math.random() < dt * .14) c.play(['yawn', 'scratch', 'eat', 'nod'][(Math.random() * 4) | 0]);
  const ls = damp(pl.leaf.scale.x, pl.glide ? 1 : .001, 14, dt); pl.leaf.scale.setScalar(Math.max(.001, ls)); pl.leaf.visible = ls > .02; pl.leaf.rotation.set(Math.sin(U.uTime.value * 7) * .04 - .1, 0, -c.turn * .3); pl.lift = pl.glide ? .8 : 0;
  // ---- passos
  if (pl.ground && pl.speed > .6 && !pl.slide) { pl.stepP += dt * (3.2 + pl.speed * 1.55) / Math.PI * (pl.speed > 5 ? .8 : 1); if (pl.stepP > 1) { pl.stepP = 0; sfx('passo', { v: clamp(.25 + pl.speed * .06), s: deep > .02 ? 'agua' : onPlat ? 'madeira' : [B.lencois, B.mar].includes(biome(p.x, p.z)) ? 'areia' : 'grama' }); if (deep > .02) { fx.ring(tmp.set(p.x, wl2, p.z), .8); if (pl.speed > 4) fx.splash(tmp, 4, 1); } else if (pl.speed > 6 && Math.random() < .6) fx.dust(p, 1); } }
  if (pl.swim) { pl.stepP += dt * (pl.speed > .5 ? 1.5 : .45); if (pl.stepP > 1) { pl.stepP = 0; fx.ring(tmp.set(p.x, wl2 + .02, p.z), 1.4); if (pl.speed > .5) sfx('remada'); } }
  c.root.position.set(p.x, p.y, p.z); c.root.rotation.y = pl.yaw; c.update(dt); pl.shadow.visible = !pl.swim; const sy = groundY(p.x, p.z, p.y + .3); pl.shadow.position.set(p.x, sy + .05, p.z); pl.shadow.scale.setScalar(1.05 / (1 + (p.y - sy) * .12)); pl.shadow.quaternion.setFromUnitVectors(UP, NV.set(-S.x, 1, -S.z).normalize());
  { const n = U.uNado.value; n.x = Math.sin(pl.yaw); n.y = Math.cos(pl.yaw); n.z = damp(n.z, pl.swim ? 1 : 0, 8, dt); n.w = damp(n.w, pl.swim ? clamp(pl.speed / 4) : 0, 2.5, dt); }
  U.uPlayer.value.copy(p); pl.distTot += Math.hypot(p.x - ox, p.z - oz); record();
}
const UP = new T.Vector3(0, 1, 0), NV = new T.Vector3();
// rastro: os filhotes refazem exatamente o caminho da mãe, inclusive pulos e voos
function record() {
  const t = pl.trail, p = pl.pos, l = t[0], st = pl.swim ? 1 : pl.slide ? 2 : pl.glide ? 3 : pl.air ? 4 : 0; if (l && Math.hypot(p.x - l.x, p.z - l.z) < .22 && !(st && Math.abs(p.y - l.y) > .35)) { return; }
  t.unshift({ x: p.x, y: p.y, z: p.z, yaw: pl.yaw, st, d: (l ? l.d + Math.hypot(p.x - l.x, p.z - l.z) : 0) }); if (t.length > 240) t.length = 240;
}
