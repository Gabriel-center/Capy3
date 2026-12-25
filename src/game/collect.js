// Fruta no pé, varal espalhado, lugares, bichos: tudo que se junta no caminho.
import * as T from '../../vendor/three.js';
import { G, U, Q } from '../env.js';
import { S } from '../save.js';
import { pl, groundY } from '../actors/player.js';
import * as parade from '../actors/parade.js';
import { inParade, open } from '../actors/babies.js';
import { trees, touch, near, matSolid } from '../world/flora.js';
import { FRUITS } from '../data/fruits.js';
import { OUTFITS, wear } from '../data/outfits.js';
import { PLACES, REGN } from '../data/places.js';
import { KA } from '../actors/capy.js';
import { VM } from '../actors/rig.js';
import { join, ball, box, limb, cyl } from '../geo.js';
import { provide } from './interact.js';
import * as ui from '../ui/ui.js';
import * as fx from '../fx.js';
import { sfx } from '../audio/sfx.js';
import { sting } from '../audio/music.js';
import { L } from '../i18n.js';
import { height, water, slope, isPath, biome, REG } from '../world/terrain.js';
import { rng, rand, dist2, after, emit, on, clamp, TAU, tween } from '../util.js';
import { clock } from '../world/sky.js';
import { buzz } from '../input.js';
import { sits } from '../world/props.js';
import * as sky from '../world/sky.js';
// ---- frutas que voam até a mãe
const fly = []; const geoF = {}; const fgeo = k => geoF[k] ||= join([ball(k === 'coco' ? .26 : k === 'jabuticaba' || k === 'pitanga' ? .15 : .2, FRUITS[k].c, { d: 1 }).scale(1, k === 'banana' ? 1.6 : 1.1, 1), limb([0, .16, 0], [.04, .28, 0], .02, .02, 0x4f7a3a, 4)]);
export function give(k, n, p, quiet) { for (let i = 0; i < n; i++) { const m = new T.Mesh(fgeo(k), matSolid); m.castShadow = true; const a = rand(0, TAU); m.position.set(p.x + Math.cos(a) * .4, p.y, p.z + Math.sin(a) * .4); G.scene.add(m); fly.push({ m, k, vx: Math.cos(a) * rand(1, 2.4), vy: rand(1, 3), vz: Math.sin(a) * rand(1, 2.4), t: -i * .09, i, g: 0 }); } }
function flyTick(dt) { for (let i = fly.length - 1; i >= 0; i--) { const f = fly[i], p = f.m.position; f.t += dt; if (f.t < 0) continue; f.m.rotation.x += dt * 5; f.m.rotation.z += dt * 4; if (f.t < .75) { f.vy -= 14 * dt; p.x += f.vx * dt; p.y += f.vy * dt; p.z += f.vz * dt; const g = Math.max(height(p.x, p.z), water(p.x, p.z)) + .2; if (p.y < g) { p.y = g; if (f.vy < -2) { sfx('plop', { v: .3, at: p, p: 1 + f.i * .06 }); f.vy *= -.45; f.vx *= .5; f.vz *= .5; } } } else { const k = 1 - Math.exp(-(6 + f.t * 9) * dt); p.x += (pl.pos.x - p.x) * k; p.y += (pl.pos.y + 1.1 - p.y) * k; p.z += (pl.pos.z - p.z) * k; if (dist2(p.x, p.z, pl.pos.x, pl.pos.z) < .55 || f.t > 2.6) { G.scene.remove(f.m); fly.splice(i, 1); S.fruit[f.k] = (S.fruit[f.k] || 0) + 1; S.stat.frutas++; sfx('fruta', { i: f.i }); buzz(12); if (!S.got[f.k]) { S.got[f.k] = 1; ui.toast({ t: `<b>${L(FRUITS[f.k].n)}</b>`, sub: L(['Fruta nova no álbum', 'New fruit in your album']), i: f.k, cls: 'sol' }); emit('novo', 'frutas'); } emit('frutas'); } } } }
// ---- pés de fruta
const shake = []; const STP = { bananeira: 1.5 };
export function shakeTree(t) {
  pl.vx = pl.vz = 0; pl.lock = .55; const a = Math.atan2(t.x - pl.pos.x, t.z - pl.pos.z); pl.yaw = a; pl.capy.bump(1.15); after(.16, () => { pl.capy.bump(.72); sfx('toc'); sfx('arvore', { at: t }); buzz(25); shake.push({ t, q: 0 }); fx.burst('folha', { x: t.x, y: t.y + 3, z: t.z }, 12, { R: 1.8, col: [0x7cbf50, 0x5fa64a], v: .8, vy: .3, g: 1.3, sway: 1.2, spin: 1, d: 2.6, s: .3 }); if (t.full > 0) { let n = 3 + (inParade('comilao') ? 1 : 0); t.full = 0; t.at = G.t + 260; give(t.fruit, n, { x: t.x + Math.sin(a + Math.PI) * 1.2, y: t.y + 2.9, z: t.z + Math.cos(a + Math.PI) * 1.2 }); } });
}
provide.push(offer => { if (pl.swim) return; for (const t of trees) { if (!t.full || Math.abs(t.x - pl.pos.x) > 4 || Math.abs(t.z - pl.pos.z) > 4) continue; offer(t.x, pl.pos.y, t.z, (t.col?.r || .4) + 1.75, { icon: t.fruit, label: ['Balançar: ' + FRUITS[t.fruit].n[0], 'Shake: ' + FRUITS[t.fruit].n[1]], h: 2, do: () => shakeTree(t) }); } });
function treeTick(dt) { for (let i = shake.length - 1; i >= 0; i--) { const s = shake[i]; s.q += dt; s.t.tilt0 ??= s.t.ry; s.t.ry = s.t.tilt0 + Math.sin(s.q * 34) * .09 * Math.max(0, 1 - s.q * 1.6); touch(s.t); if (s.q > .65) { s.t.ry = s.t.tilt0; touch(s.t); shake.splice(i, 1); } } }
let trT = 0; const treeRefill = dt => { if ((trT -= dt) > 0) return; trT = 3; for (const t of trees) if (!t.full && G.t > t.at) t.full = 1; };
// ---- roupas do varal espalhadas pelo mundo
export const CLOTHES = []; const GIFT = new Set(['gorro_noel', 'chapeu_festa', 'veu_noiva', 'terno_noivo', 'chapeu_junino', 'vestido_chita', 'camisa_xadrez', 'laranja', 'capacete_astro', 'fita_brasil', 'casaco_marrom', 'chapeu_cangaco', 'poncho', 'brotinho', 'boia', 'pedrinhas_zen', 'vitoria_regia', 'mochilinha']);
export const isGift = id => GIFT.has(id);
const REGO = [ // roupas por região, na ordem dos esconderijos
  ['margarida', 'cesta_frutas', 'bone', 'laco_rosa', 'passarinho', 'estrelinha', 'patinho', 'chapeu_palha', 'cerejas', 'selinha'], ['capa_heroi', 'coco', 'flor_rosa', 'joaninha', 'pena', 'oculos', 'cogumelo', 'borboleta_rosa', 'folhinha'], ['bandeirinha', 'abacaxi', 'girassol', 'colete_salvavidas', 'flor_lombo', 'tartaruguinha', 'bone_verde', 'chapeu_boiadeiro', 'orelhas_coelho'], ['sapinho', 'jacarezinho', 'capa_chuva', 'coroa', 'sueter_listrado', 'fantasia_dino'], ['gorro', 'cachecol', 'asinhas', 'caracol', 'pijama_estrelas', 'chifre_unicornio', 'fantasia_abelha'], ['concha_hat', 'melancia', 'borboleta_azul', 'oculos_sol', 'siri_hat', 'cartola', 'armadura'], ['tiara', 'laco_grande'],
];
let bundle; const twig = () => [limb([0, -.2, 0], [0, 1.5, 0], .06, .045, 0x8a6444, 6), limb([-.55, 1.42, 0], [.55, 1.5, 0], .045, .035, 0x8a6444, 5)];
function geoOf(id) { const o = OUTFITS[id]; if (o.slot === 'wrap') return join([twig(), ball(.36, 0xc8372d, { d: 1 }).scale(1, .8, 1).translate(0, 1, 0), [0, 1, 2, 3].map(i => ball(.05, 0xfff3da, { d: 0 }).translate(Math.cos(i * 1.6) * .3, 1 + Math.sin(i * 2) * .1, Math.sin(i * 1.6) * .3)), [-1, 1].map(s => ball(.13, 0xc8372d, { d: 0 }).scale(1.5, .7, .6).rotateZ(s * .5).translate(s * .15, 1.32, 0))].flat(9)); const g = o.g(KA.P).flat(9).filter(Boolean); for (const q of g) q.scale(1.15, 1.15, 1.15).translate(0, 1.55 + (o.slot === 'head' ? 0 : .05), 0); return join([...twig(), ...g]); }
export function placeClothes() {
  const taken = []; REGO.forEach((l, r) => l.forEach((id, i) => { const R = r === 6 ? { x: 112, z: 463, r: 17 } : REG[r], q = rng(r * 100 + i * 7 + 5); let b = null; for (let k = 0; k < 400; k++) { const a = q() * TAU, d = Math.sqrt(q()) * R.r * (r === 0 ? .92 : .86), x = R.x + Math.cos(a) * d, z = R.z + Math.sin(a) * d; if (r < 6 && biome(x, z) !== r) continue; if (water(x, z) - height(x, z) > -.4 || slope(x, z, {}).m > .4 || isPath(x, z) > .2) continue; if (r === 0 && Math.hypot(x, z) < (i === 0 ? 46 : 62)) continue; if (i === 0 && r === 0 && Math.hypot(x, z) > 75) continue; if (taken.some(t => dist2(x, z, t[0], t[1]) < (r === 6 ? 8 : 30))) continue; if (near(x, z).some(c => dist2(x, z, c.x, c.z) < c.r + 1.1)) continue; b = [x, z]; break; } if (b) { taken.push(b); CLOTHES.push({ id, x: b[0], z: b[1], r }); } else console.warn('sem lugar', id); }));
}
export function gainOutfit(id, why) { if (S.outfits[id]) return; S.outfits[id] = 1; const o = OUTFITS[id]; ui.toast({ t: `<b>${L(o.n)}</b>`, sub: why || L(['Do varal da Chuvarada pro seu guarda-roupa', 'From the storm’s clothesline to your wardrobe']), fig: ['roupa', id], cls: 'lil', d: 3.6 }); sting('item'); buzz(40); emit('novo', 'roupas'); emit('roupa', id); }
let ckT = 0; function clothesTick(dt) { if ((ckT -= dt) < 0) { ckT = .5; for (const c of CLOTHES) { const d = dist2(c.x, c.z, pl.pos.x, pl.pos.z), want = !S.outfits[c.id] && d < 70; if (want && !c.m) { c.m = new T.Mesh(geoOf(c.id), VM); if (!c.m.geometry.attributes.uv) c.m.geometry.setAttribute('uv', new T.BufferAttribute(new Float32Array(c.m.geometry.attributes.position.count * 2), 2)); c.y = height(c.x, c.z); c.m.position.set(c.x, c.y, c.z); c.m.castShadow = true; G.scene.add(c.m); } else if (!want && c.m) { G.scene.remove(c.m); c.m.geometry.dispose(); c.m = null; } } } for (const c of CLOTHES) if (c.m) { c.m.rotation.y = Math.sin(G.t * .8 + c.x) * .35; c.m.rotation.z = Math.sin(G.t * 1.7 + c.z) * .04; if (Math.random() < dt * 1.6) fx.puff('brilho', c.x + rand(-.5, .5), c.y + rand(1, 2), c.z + rand(-.5, .5), { vy: .35, s: .22, d: 1.1, spin: 1, col: 0xfff0b0, glow: 1.3 }); } }
provide.push(offer => { for (const c of CLOTHES) if (c.m) offer(c.x, c.y, c.z, 2.2, { icon: 'roupa', label: ['Pegar', 'Take'], pri: 1, h: 2.3, do: () => { G.scene.remove(c.m); c.m = null; fx.spark({ x: c.x, y: c.y + 1.2, z: c.z }, 16); pl.capy.play('hop'); gainOutfit(c.id); if (!S.flags.vestiu) emit('dica', 'roupa'); } }); });
// ---- lugares
let plT = 0, lastReg = -1; function placesTick(dt) { if ((plT -= dt) > 0) return; plT = .4; if (document.body.classList.contains('cena')) return; const p = pl.pos; for (const k in PLACES) { const q = PLACES[k]; if (S.places[k]) continue; const rr = k === 'mae_mata' || k === 'ilha' ? 14 : q.s != null ? 18 : 10; if (dist2(p.x, p.z, q.p[0], q.p[1]) < rr && (k !== 'porto' || 1)) { S.places[k] = clock.day; ui.place(L(q.n), L(q.t || ['', ''])); sfx('brilho'); sting('item'); emit('novo', 'lugares'); return; } } const r = biome(p.x, p.z); if (r !== lastReg && r < 6 && !(r === 0 && p.z > 250)) { if (lastReg >= 0 && G.mode === 'jogo' && (!S.flags['reg' + r])) { S.flags['reg' + r] = 1; ui.place(L(REGN[r].n), L(REGN[r].s)); } lastReg = r; } }
export const region = () => lastReg;
// ---- sentar e olhar
provide.push(offer => { if (pl.pose) return; for (const s of sits) if (Math.abs(s.x - pl.pos.x) < 4) offer(s.x, s.y, s.z, 1.9, { icon: 'sentar', label: ['Sentar', 'Sit'], pri: -.6, do: () => emit('sentar', s) }); });
export function update(dt) { flyTick(dt); treeTick(dt); treeRefill(dt); clothesTick(dt); placesTick(dt); }
