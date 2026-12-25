// Lugares onde a família mora: o lago de casa e cada nascente acordada.
import { S } from '../save.js';
import { LAKE, SPRINGS, waterOff, water, height } from '../world/terrain.js';
import { TAU } from '../util.js';
export const PONDS = [{ id: 1, k: 'casa', x: LAKE.x, z: LAKE.z, r: LAKE.r }, ...SPRINGS.map((s, i) => ({ id: 2 + i, k: s.id, x: s.x, z: s.z, r: s.r, spring: i }))];
export const pond = id => PONDS.find(p => p.id === id); export const lives = p => p.id === 1 || S.springs.includes(p.k);
export const dwellers = id => Object.keys(S.fam).filter(k => S.fam[k].h === id);
export const pondAt = (x, z, pad = 6) => PONDS.find(p => lives(p) && Math.hypot(x - p.x, z - p.z) < p.r + pad);
export function wetSpot(p, deep = .65) { for (let i = 0; i < 24; i++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * p.r * .8, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (water(x, z) - height(x, z) > deep) return [x, z]; } return null; }
export function drySpot(p, a0, sp = TAU) { for (let i = 0; i < 24; i++) { const a = a0 == null ? Math.random() * TAU : a0 + (Math.random() - .5) * sp, d = p.r * (.95 + Math.random() * .45), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, w = water(x, z) - height(x, z); if (w < -.12 && w > -2.5) return [x, z]; } return null; }
export const LAKEOFF = [-2.55, -1.9, -1.1, -.45, 0];                        // o lago sobe em cinco degraus
