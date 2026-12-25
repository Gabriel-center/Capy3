// Um botão só: a cada quadro os sistemas oferecem o que dá para fazer, e ganha o mais perto e mais à frente.
import { pl } from '../actors/player.js';
const L = []; export let best = null; export const provide = []; export const block = { v: 0 };
export const offer = (x, y, z, r, o) => { const dx = x - pl.pos.x, dz = z - pl.pos.z, d = Math.hypot(dx, dz); if (d > r || Math.abs(y - pl.pos.y) > (o.dy || 2.6)) return false; const f = d > .5 ? (dx * Math.sin(pl.yaw) + dz * Math.cos(pl.yaw)) / d : 1; o.sc = d - f * 1.1 - (o.pri || 0); o.x = x; o.y = y; o.z = z; L.push(o); return true; };
export function update() { L.length = 0; best = null; if (block.v > 0 || pl.lock > 0 || pl.ride && !pl.rideAct) return null; for (const f of provide) f(offer); for (const o of L) if (!best || o.sc < best.sc) best = o; return best; }
