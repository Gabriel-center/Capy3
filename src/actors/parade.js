// O desfile: cada filhote segue o rastro da mãe a uma distância fixa. Um passo final de separação garante que ninguém atravessa ninguém.
import * as T from '../../vendor/three.js';
import { G, U } from '../env.js';
import { pl, groundY, pushOut } from './player.js';
import { clamp, damp, dampA, rand, wrapA, emit, pick } from '../util.js';
import { water, height } from '../world/terrain.js';
import { blobShadow } from './shadow.js';
import * as fx from '../fx.js';
import { sfx } from '../audio/sfx.js';
export const line = [];                                 // { b, capy, x, y, z, yaw, vx, vz, ... }
export const GAP = 1.45, FIRST = 1.95;
export const bodies = [];                               // todo bicho que ocupa espaço
export function makeMember(b, capy) { const r = capy.root.position; return { b, capy, x: r.x, y: r.y, z: r.z, yaw: capy.root.rotation.y, vx: 0, vz: 0, vy: 0, sp: 0, idle: 0, r: .5, sh: blobShadow(.62), t: rand(0, 9), actT: rand(2, 7) }; }
export function join(m, front = false) { front ? line.unshift(m) : line.push(m); emit('desfile', line.length); }
export function leave(m) { const i = line.indexOf(m); if (i >= 0) line.splice(i, 1); emit('desfile', line.length); }
function at(dist, o) { const t = pl.trail; if (!t.length) { o.x = pl.pos.x - Math.sin(pl.yaw) * dist; o.z = pl.pos.z - Math.cos(pl.yaw) * dist; o.y = pl.pos.y; o.st = 0; return o; } const head = t[0].d + Math.hypot(pl.pos.x - t[0].x, pl.pos.z - t[0].z), want = head - dist; let i = 0; while (i < t.length - 1 && t[i].d > want) i++; const a = t[i]; if (a.d > want) { const k = a.d - want; o.x = a.x - Math.sin(a.yaw) * k; o.z = a.z - Math.cos(a.yaw) * k; o.y = a.y; o.st = 0; } else { const b = t[Math.max(0, i - 1)], q = b.d > a.d ? clamp((want - a.d) / (b.d - a.d)) : 0; o.x = a.x + (b.x - a.x) * q; o.z = a.z + (b.z - a.z) * q; o.y = a.y + (b.y - a.y) * q; o.st = a.st; } return o; }
const O = {}, V = new T.Vector3(); export const stand = { v: null }, ride = { v: false };   // roda marcada pela cena
export function update(dt, beat) {
  for (let i = 0; i < line.length; i++) {
    const m = line[i], c = m.capy; m.t += dt; if (m.rideP) { m.x = m.rideP.x; m.y = m.rideP.y; m.z = m.rideP.z; m.yaw = m.rideP.yaw; m.sp = 0; c.speed = 0; c.pose = 'sit'; m.sw = false; continue; } at(FIRST + i * GAP, O); const sv = stand.v?.[i]; if (sv) { O.x = sv.x; O.z = sv.z; O.st = 0; } let dx = O.x - m.x, dz = O.z - m.z; const d = Math.hypot(dx, dz);
    if (d > 46) { m.x = O.x; m.z = O.z; m.y = groundY(O.x, O.z, 1e3); fx.burst('poeira', m, 5, { s: .5 }); continue; }
    const still = pl.speed < .4 && d < 2.2, max = Math.max(3.4, pl.speed * 1.35 + 1.2) + Math.max(0, d - 3) * 1.6; let want = still ? Math.max(0, d - .35) * 2.4 : d * 5; want = Math.min(want, max); if (d < .12) want = 0;
    const k = 1 - Math.exp(-14 * dt); m.vx += ((d ? dx / d * want : 0) - m.vx) * k; m.vz += ((d ? dz / d * want : 0) - m.vz) * k; m.x += m.vx * dt; m.z += m.vz * dt; m.hop = O.st;
    const g = groundY(m.x, m.z, m.y + .6), w = water(m.x, m.z), sw = w - g > .4, fly = (O.st === 3 || O.st === 4) && d < 2.6 && O.y > g + .1; let ty = sw ? w : g; if (fly) { m.y = damp(m.y, Math.max(O.y, ty), 18, dt); m.vy = 0; m.up = true; } else if (m.y > ty + .06) { m.vy -= 22 * dt; m.y = Math.max(ty, m.y + m.vy * dt); if (m.y <= ty && m.up) { m.up = false; c.bump(.76); if (Math.random() < .5) fx.dust(m, 2); } } else { m.y = damp(m.y, ty, 20, dt); if (ty > m.y) m.y = Math.max(m.y, ty - .25); m.vy = 0; if (m.up) { m.up = false; c.bump(.8); } }
    m.sp = Math.hypot(m.vx, m.vz); if (sw && !m.sw) { fx.splash(V.set(m.x, w, m.z), 6, 1.4); sfx('splash', { v: .22, p: 1.4, at: m }); } if (!sw && m.sw) { c.wet = 1; m.shk = rand(.7, 1.4); } m.sw = sw;
    if (m.shk > 0 && !sw && (m.shk -= dt) <= 0) { c.play('shake'); fx.burst('gota', m, 7, { col: 0xd8f4fa, v: 2, vy: 1.8, g: 8, s: .12, d: .6, up: .5 }); sfx('sacode', { v: .3, p: 1.5, at: m }); }
    const oy = m.yaw; if (m.sp > .3) { m.yaw = dampA(m.yaw, Math.atan2(m.vx, m.vz), 9, dt); m.idle = 0; } else { m.idle += dt; if (sv) m.yaw = dampA(m.yaw, sv.yaw, 6, dt); else if (m.idle > .6 && m.idle < 2.2) m.yaw = dampA(m.yaw, Math.atan2(pl.pos.x - m.x, pl.pos.z - m.z), 3, dt); } c.turn = damp(c.turn, clamp(wrapA(m.yaw - oy) / (dt || .016) * .16, -1, 1), 7, dt);
    c.speed = m.sp; c.vy = m.vy || pl.vy; c.beat = beat; c.pose = m.pose || (sw ? 'swim' : fly && O.st === 3 ? 'glide' : m.up ? 'air' : O.st === 2 && m.sp > 4 ? 'slide' : m.idle > 5 + i * .4 ? rest(m) : 'walk'); personality(m, i, dt);
  }
}
const rest = m => ({ dorminhoco: 'sleep', dancarino: 'dance', carinhoso: 'sit' })[m.b.tr] || (m.t % 26 < 13 ? 'sit' : 'walk');
function personality(m, i, dt) {
  const c = m.capy; m.actT -= dt; if (m.actT > 0 || c.act) return; m.actT = rand(4, 11); const tr = m.b.tr, up = V.set(m.x, m.y, m.z), moving = m.sp > 1;
  if (tr === 'cantor') { c.sing = 1.1; fx.puff('nota', m.x, m.y + 1.2, m.z, { vy: .8, sway: .6, col: pick([0xffd24a, 0x7fd0e8, 0xff9db8]), d: 1.5, s: .35 }); sfx('filhote', { b: m.b, at: m, k: 'canta' }); }
  else if (tr === 'bagunceiro') { c.play('spin'); sfx('filhote', { b: m.b, at: m, k: 'ri' }); } else if (tr === 'dorminhoco') { c.play('yawn'); fx.puff('zzz', m.x, m.y + 1.1, m.z, { vy: .5, sway: .4, d: 1.6, s: .3 }); }
  else if (tr === 'comilao' && !moving) { c.play('eat'); } else if (tr === 'carinhoso') { c.feel('feliz', 1.6); fx.puff('coracao', m.x, m.y + 1.1, m.z, { vy: .7, col: 0xff6a88, s: .3, d: 1.2 }); } else if (tr === 'dancarino') c.play('hop'); else if (tr === 'curioso') { c.lookY = rand(-.7, .7); setTimeout(() => c.lookY = 0, 1400); if (Math.random() < .4) fx.puff('duvida', m.x, m.y + 1.2, m.z, { vy: .3, s: .4, d: 1.1 }); }
  else if (tr === 'medroso' && U.uNight.value > .5) c.feel('susto', 1.2); else if (tr === 'valente' && moving) c.play('hop'); else if (!moving) c.play(pick(['yawn', 'scratch', 'eat', 'nod', 'sneeze'])); else if (Math.random() < .3) sfx('filhote', { b: m.b, at: m, k: 'oi' });
}
// separação dura entre todos os corpos (mãe incluída), por projeção: nunca sobra sobreposição
export function separate(extra) {
  const L = bodies; L.length = 0; if (!ride.v) for (const m of line) if (!m.noP) L.push(m); if (extra) for (const e of extra) L.push(e); const n = L.length, p = pl.pos;
  // corpo comprido: o raio cresce na direção do focinho e do rabo
  const RR = (o, r, l, ux, uz) => { const c = ux * o._s + uz * o._c; return r * (1 + l * c * c); }; /* de focinho com focinho, bicho grande guarda distância */ const NZ = (o, r, ux, uz) => { const c = Math.max(0, ux * o._s + uz * o._c); return r * (1 + .92 * c * c + .78 * c * c * c); }; for (const a of L) { a._s = Math.sin(a.yaw || 0); a._c = Math.cos(a.yaw || 0); } p._s = Math.sin(pl.yaw); p._c = Math.cos(pl.yaw);
  for (let it = 0; it < 3; it++) {
    for (let i = 0; i < n; i++) { const a = L[i], la = a.len ?? .72, ra = a.len == null ? .43 : a.r; { const dx = a.x - p.x, dz = a.z - p.z, q = dx * dx + dz * dz; const big = a.len > .9; if (q < (big ? 12 : 4.6) && Math.abs(a.y - p.y) < 1.2 && !pl.ride) { const d = Math.sqrt(q) || .01, ux = q > 1e-4 ? dx / d : Math.cos(i), uz = q > 1e-4 ? dz / d : Math.sin(i), m = big ? NZ(a, ra, -ux, -uz) + NZ(p, .62, ux, uz) : RR(a, ra, la, ux, uz) + RR(p, .62, .92, ux, uz), s = m - d; if (s > 0) { if (a.fix) { p.x -= ux * s; p.z -= uz * s; } else { a.x += ux * s; a.z += uz * s; } } } }
      for (let j = i + 1; j < n; j++) { const b = L[j]; if (a.fix && b.fix) continue; const dx = b.x - a.x, dz = b.z - a.z, q = dx * dx + dz * dz; if (q > 5 || Math.abs(a.y - b.y) > 1.1) continue; const d = Math.sqrt(q), ux = d > 1e-3 ? dx / d : Math.cos(i * 2.4 + j), uz = d > 1e-3 ? dz / d : Math.sin(i * 2.4 + j), m = RR(a, ra, la, ux, uz) + RR(b, b.len == null ? .43 : b.r, b.len ?? .72, ux, uz), s = m - d; if (s <= 0) continue; const ka = a.fix ? 0 : b.fix ? 1 : .5; a.x -= ux * s * ka; a.z -= uz * s * ka; b.x += ux * s * (1 - ka); b.z += uz * s * (1 - ka); } }
  }
  for (const a of L) if (!a.fix) pushOut(a, .3, a.y);
}
export function sync(m, dt) { const c = m.capy; c.root.position.set(m.x, m.y, m.z); c.root.rotation.y = m.yaw; c.groundPitch = 0; if (m.sh) { m.sh.visible = !m.sw && c.root.visible; const g = groundY(m.x, m.z, m.y + .3); m.sh.position.set(m.x, g + .05, m.z); } c.update(dt); }
