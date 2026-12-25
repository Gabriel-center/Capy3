// Passos de quem não é a mãe: andar, nadar, subir em coisas, sem escorregar nem afundar.
import { water, height } from '../world/terrain.js';
import { groundY } from './player.js';
import { damp, dampA, clamp, wrapA } from '../util.js';
import * as fx from '../fx.js';
import { sfx } from '../audio/sfx.js';
// leva m até (tx,tz) com velocidade sp. Devolve a distância que falta.
export function steer(m, tx, tz, sp, dt, stop = .25) {
  const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz), w = water(m.x, m.z), g = groundY(m.x, m.z, m.y + .7), sw = w - g > (m.sink || .4); let v = d > stop ? Math.min(sp * (sw ? .62 : 1), d * 3 + .3) : 0;
  const ty = d > .05 ? Math.atan2(dx, dz) : m.yaw, oy = m.yaw; if (v > .05) m.yaw = dampA(m.yaw, ty, sw ? 2.6 : 6, dt); const al = Math.max(0, Math.cos(wrapA(ty - m.yaw))); m.sp = damp(m.sp || 0, v * (.25 + .75 * al), sw ? 3 : 7, dt); m.vx = Math.sin(m.yaw) * m.sp; m.vz = Math.cos(m.yaw) * m.sp; m.x += m.vx * dt; m.z += m.vz * dt; settle(m, dt, g, w, sw); if (m.capy) m.capy.turn = damp(m.capy.turn, clamp(wrapA(m.yaw - oy) / (dt || .016) * .16, -1, 1), 6, dt); return d;
}
export function rest(m, dt) { m.sp = damp(m.sp || 0, 0, 7, dt); m.vx = m.vz = 0; const w = water(m.x, m.z), g = groundY(m.x, m.z, m.y + .7); settle(m, dt, g, w, w - g > (m.sink || .4)); }
function settle(m, dt, g, w, sw) {
  const ty = sw ? w : g; if (m.y > ty + .08) { m.vy = (m.vy || 0) - 20 * dt; m.y = Math.max(ty, m.y + m.vy * dt); m.up = true; if (m.y <= ty) { m.capy?.bump(.76); m.up = false; if (sw) { fx.splash({ x: m.x, y: w, z: m.z }, 9, 1.8); sfx('splash', { v: .4, p: 1.25, at: m }); } } } else { m.y = damp(m.y, ty, 16, dt); m.vy = 0; m.up = false; }
  if (!sw && m.sw && m.capy) { m.capy.wet = 1; m.shk = .9; } m.sw = sw; if (m.shk > 0 && !sw && (m.shk -= dt) <= 0) m.capy?.play('shake');
}
export const hop = (m, v = 6.5) => { m.vy = v; m.y += .1; m.up = true; m.capy?.bump(1.2); };
export function anim(m, dt, still = 'idle', beat = 0) { const c = m.capy; c.speed = m.sp || 0; c.vy = m.vy || 0; c.beat = beat; c.pose = m.pose || (m.up && !m.sw ? 'air' : m.sw ? (m.sp < .2 ? 'float' : 'swim') : m.sp > .15 ? 'walk' : still); }
