// Câmera: segue com calma, nunca entra no morro nem na água, e sabe fazer cinema.
import * as T from '../vendor/three.js';
import { G, U, Q } from './env.js';
import { I, took } from './input.js';
import { clamp, damp, dampA, lerp, easeInOut, wrapA } from './util.js';
import { height, water } from './world/terrain.js';
import { muros } from './world/flora.js';
export const cam = { yaw: Math.PI, pitch: .3, dist: 8.5, d: 8.5, idle: 9, shot: null, extra: 0, pos: new T.Vector3(), tgt: new T.Vector3(), shake: 0, fov: 0, freeze: false, fila: 0, fk: 0, gente: [], ge: 0 };   // fila: quantos vêm atrás; a câmera abre para caber todo mundo
const v = new T.Vector3(), w = new T.Vector3(), L = new T.Vector3();
export const floorAt = (x, z) => Math.max(height(x, z), water(x, z));
export function snap(p, yaw) { cam.yaw = yaw; cam.tgt.copy(p); cam.tgt.y += 1.1; cam.pitch = .3; cam.d = cam.dist; place(1); }
function arm(tx, ty, tz, yaw, pitch, dist) { // encurta o braço até a linha de visão ficar livre
  const cp = Math.cos(pitch), sx = Math.sin(yaw) * cp, sy = Math.sin(pitch), sz = Math.cos(yaw) * cp; let ok = dist; const MU = muros.filter(m => { const q = Math.hypot(tx - m.x, tz - m.z); return q < dist + m.r && q > m.r; }); /* casa e tronco grande são parede: a lente nunca fica do outro lado */
  for (let i = 1; i <= 14; i++) { const d = dist * i / 14, x = tx + sx * d, z = tz + sz * d, y = ty + sy * d, e = Math.min(.8, d * .16), f = Math.max(height(x, z), height(x + e, z), height(x - e, z), height(x, z + e), height(x, z - e), water(x, z)) + Math.min(.55, .12 + d * .1); if (y < f || MU.length && MU.some(m => y > m.y0 && y < m.y1 && Math.hypot(x - m.x, z - m.z) < m.r)) { ok = Math.max(1.6, d - dist / 14); break; } }
  return ok;
}
function place(k) {
  const t = cam.tgt; const pe = G.camera.aspect < 1; let pitch = Math.min(1.25, cam.pitch + cam.fk * (pe ? .3 : .17) + (cam.mao || 0) * .5), want = cam.dist * (I.zoom || 1) * (1 + cam.extra + cam.fk * (pe ? .78 : .62)) * (G.camera.aspect < 1 ? 1.12 : 1), d = arm(t.x, t.y, t.z, cam.yaw, pitch, want);
  // se o morro atrapalha, primeiro sobe, depois aproxima
  // costas contra o paredão: a câmera gira sozinha para o lado aberto
  if (d < want * .7 && k !== 1 && cam.idle > .35) { if (!cam.gira) { let b = 0, bd = d; for (const q of [.5, -.5, 1, -1, 1.5, -1.5, 2.1, -2.1]) { const e = arm(t.x, t.y, t.z, cam.yaw + q, pitch, want) - Math.abs(q) * .4; if (e > bd + .8) { bd = e; b = q; } } cam.gira = Math.sign(b); } cam.vg = damp(cam.vg || 0, cam.gira * 1.5, 4, k); } else { cam.vg = damp(cam.vg || 0, 0, 5, k); if (Math.abs(cam.vg) < .05) cam.gira = 0; } if (k !== 1) cam.yaw += cam.vg * k;
  for (let i = 0; i < 10 && d < want * .8 && pitch < 1.32; i++) { pitch += .11; d = arm(t.x, t.y, t.z, cam.yaw, pitch, want); }
  cam.up = damp(cam.up ?? pitch, pitch, 7, k === 1 ? 9 : k); cam.d = d < cam.d ? damp(cam.d, d, 16, k === 1 ? 9 : k) : damp(cam.d, d, 3, k === 1 ? 9 : k); const c = Math.cos(cam.up);
  v.set(t.x + Math.sin(cam.yaw) * c * cam.d, t.y + Math.sin(cam.up) * cam.d, t.z + Math.cos(cam.yaw) * c * cam.d); const f = floorAt(v.x, v.z) + .6; if (v.y < f) v.y = f; cam.pos.copy(v);
}
export function update(dt, pl) {
  const C = G.camera; let fov = C.userData.base + cam.fov;
  if (cam.shot) { runShot(dt); fov = cam.shot?.fov || C.userData.base; }
  else if (!cam.freeze) {
    const lx = I.lookX, ly = I.lookY; I.lookX = I.lookY = 0; if (lx || ly) { cam.idle = 0; cam.yaw -= lx; cam.pitch = clamp(cam.pitch + ly, -.12, 1.25); } else cam.idle += dt; cam.fk = damp(cam.fk, 1 - Math.exp(-cam.fila / 5), .9, dt);
    if (took('recenter')) { cam.idle = 9; cam.rec = .6; } if (cam.rec > 0) { cam.rec -= dt; cam.yaw = dampA(cam.yaw, pl.yaw + Math.PI, 7, dt); }
    if (cam.idle > (I.device === 'touch' ? .7 : 1.4) && pl.speed > 1) { const da = wrapA(pl.yaw + Math.PI - cam.yaw), s = Math.abs(da) > 2.4 ? 0 : 1; cam.yaw += da * s * (1 - Math.exp(-(.55 + pl.speed * .12) * dt)); cam.pitch = damp(cam.pitch, pl.swim ? .36 : clamp(.3 - pl.slopeF * .4, .12, .55), 1, dt); }
    { // vizinho parado bem na frente da lente: a câmera dá um passinho de lado
      let q = 0; if (cam.idle > .7 && pl.speed < 1.2) for (const c of cam.gente) { const o = c.m || c; if (c.hide || o.ride) continue; const dx = o.x - pl.pos.x, dz = o.z - pl.pos.z, m = Math.hypot(dx, dz), W = Math.atan2(c.m ? 1.75 : 1.15, m); if (m < 1 || m > (c.m ? 5 : cam.d * .95) || Math.abs(o.y - pl.pos.y) > 3) continue; const da = wrapA(cam.yaw - Math.atan2(dx, dz) + (c.m ? Math.PI : 0)); /* vizinho: na frente da lente; filhote perdido: escondido atrás da mãe */ if (Math.abs(da) < W) q += (Math.sign(da) || 1) * (1.25 - Math.abs(da) / W); }
      cam.ge = damp(cam.ge, clamp(q, -1, 1) * 1.1, 3, dt); if (Math.abs(cam.ge) > .003) cam.yaw += cam.ge * dt; }
    const la = clamp(pl.speed * .16, 0, 1.3); w.set(pl.pos.x + Math.sin(pl.yaw) * la, pl.pos.y + 1.15 + (pl.lift || 0), pl.pos.z + Math.cos(pl.yaw) * la);
    if (cam.fila) { const pe = C.aspect < 1, fq = pe ? .72 : .5; let ox = (cam.cx - pl.pos.x) * fq, oz = (cam.cz - pl.pos.z) * fq; const o = Math.hypot(ox, oz); let m = Math.min(1, (pe ? 4.3 : 3) / (o || 1)) * cam.fk; for (let i = 0; i < 4 && height(w.x + ox * m, w.z + oz * m) > pl.pos.y + .45; i++) m = i === 3 ? 0 : m * .5; /* o alvo nunca entra na ladeira */ cam.fo = damp(cam.fo ?? 0, m, m < (cam.fo ?? 0) ? 8 : 2, dt); { /* só recua no eixo da lente: a mãe fica sempre no meio da tela e empurrar pra frente é ir reto */ const sx = Math.sin(cam.yaw), sz = Math.cos(cam.yaw), e0 = (ox * sx + oz * sz) * cam.fo; let e = e0; for (let i = 0; i < 5 && muros.some(m => Math.hypot(w.x + sx * e - m.x, w.z + sz * e - m.z) < m.r + .4); i++) e = i === 4 ? 0 : e * .5; /* nem entra na casa */ w.x += sx * e; w.z += sz * e; } } cam.tgt.x = damp(cam.tgt.x, w.x, 9, dt); cam.tgt.z = damp(cam.tgt.z, w.z, 9, dt); cam.tgt.y = Math.max(damp(cam.tgt.y, w.y, pl.ground ? 7 : 4.5, dt), height(cam.tgt.x, cam.tgt.z) + .75); place(dt); C.position.copy(cam.pos); L.copy(cam.tgt); if (C.aspect < 1) L.y += cam.d * .15 * (1 - cam.fk * .55); C.up.set(0, 1, 0); C.lookAt(L);
    cam.fov = damp(cam.fov, Q.reduced ? 0 : clamp((pl.speed - 6) * 1.5, 0, 11), 3, dt);
  }
  if (cam.shake > 0 && !Q.reduced) { cam.shake = Math.max(0, cam.shake - dt * 1.8); const s = cam.shake * cam.shake * .22; C.position.x += (Math.random() - .5) * s; C.position.y += (Math.random() - .5) * s; }
  if (Math.abs(C.fov - fov) > .02) { C.fov = damp(C.fov, fov, 6, dt || 1); C.updateProjectionMatrix(); }
  { const q = cam.shot?.palco, k = U.uPalK.value; if (q) { U.uPalco.value.set(q[0].x, q[0].z, q[1].x, q[1].z); k.y = Math.min(q[0].y, q[1].y); } k.x = damp(k.x, q ? 1 : 0, q ? 7 : 12, dt || 1); }
  C.updateMatrixWorld(); U.uCena.value = damp(U.uCena.value, cam.shot ? 1 : 0, 6, dt || 1); U.uCam.value.copy(C.position); U.uFocus.value.copy(cam.shot ? cam.shot.cur || cam.tgt : cam.tgt);
}
// plano de cinema: {from,to,look,look2,t,fov,ease}; posições podem ser funções. Termina e devolve o controle com um corte macio.
export function shot(s) { return new Promise(r => { cam.shot = { q: 0, ...s, done: r }; }); }
export function endShots(pl) { if (cam.shot) { const d = cam.shot.done; cam.shot = null; d?.(); } if (pl) { cam.tgt.set(pl.pos.x, pl.pos.y + 1.15, pl.pos.z); } }
const val = (a, o) => typeof a === 'function' ? o.copy(a()) : o.copy(a); const a1 = new T.Vector3(), a2 = new T.Vector3(), b1 = new T.Vector3(), b2 = new T.Vector3();
function runShot(dt) {
  const s = cam.shot, C = G.camera; I.lookX = I.lookY = 0; s.q += dt; const k = (s.ease || easeInOut)(clamp(s.q / s.t)); val(s.from, a1); val(s.to || s.from, a2); val(s.look, b1); val(s.look2 || s.look, b2); a1.lerp(a2, k); b1.lerp(b2, k); const f = floorAt(a1.x, a1.z) + .5; if (a1.y < f && !s.free) a1.y = f;
  if (s.blend) { s.p0 ||= C.position.clone(); s.l0 ||= (s.cur0 || cam.tgt).clone(); const j = easeInOut(clamp(s.q / s.blend)); a1.lerpVectors(s.p0, a1.clone(), j); b1.lerpVectors(s.l0, b1.clone(), j); }
  C.position.copy(a1); s.cur = (s.cur || new T.Vector3()).copy(b1); C.up.set(0, 1, 0); C.lookAt(b1); if (s.q >= s.t && !s.hold) { const d = s.done; cam.shot = null; d(); }
}
