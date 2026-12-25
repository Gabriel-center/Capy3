// Só com ?dev. Atalhos: &seed=7 &jump=serra &h=18 &w=chuva &noded &play &q=0..2 ; no console: game, ir(x,z), hora(h), pular(s), ponto('mata')
import * as T from '../vendor/three.js';
import { G, U } from './env.js';
import { S, setS, fresh, save } from './save.js';
import { BABIES } from './data/babies.js';
import { SPRINGS } from './world/terrain.js';
import { PROJ } from './game/projects.js';
import { FRUITS } from './data/fruits.js';
const P = new URLSearchParams(location.search);
// inicio, um, tres, joao, campina, mata, cerrado, pantanal, serra, lencois, farol, bento, festa, depois, tudo
export const PT = ['inicio', 'oi', 'um', 'tres', 'joao', 'campina', 'mata', 'cerrado', 'pantanal', 'serra', 'lencois', 'farol', 'bento', 'festa', 'depois', 'tudo'];
export function state(p) {
  const i = PT.indexOf(p), s = fresh(), f = s.flags, n = [0, 0, 1, 3, 4, 6, 11, 16, 21, 27, 33, 40, 40, 45, 45, 48][i]; if (i >= 1) f.oi = 1; const at = [[6.5, 44.5], [8, 44], [10, 44], [14, 42], [20, 42], [6, 118], [-242, -8], [240, 8], [-210, 232], [0, -232], [190, 270], [97, 372], [108, 446], [8, 50], [6, 46], [6, 46]][i];
  const h = b => { s.fam[b.id] = { h: 1, n: b.n, d: 1, t: 0 }; }; BABIES.filter(b => b.r < 6).slice(0, n).forEach(h); if (i >= 14) BABIES.filter(b => b.r === 6).forEach(h); if (n) s.names[1] = 'Lago do Aconchego'; if (i >= 3) { f.sindico = f.quer_sindico = 1; } if (i >= 4) { f.joao = 1; s.fruit = { manga: 4, goiaba: 3 }; s.got = { manga: 1, goiaba: 1 }; } if (i >= 5) s.proj.escorregador = 1;
  const k = Math.max(0, Math.min(6, i - 5)); SPRINGS.slice(0, k).forEach((q, j) => { s.springs.push(q.id); s.names[2 + j] = ['Poço da Alegria', 'Olho Verde', 'Poço do Pequi', 'Espelho', 'Lagoa Fria', 'Lagoa do Vento'][j]; }); if (i >= 6) { for (const q in FRUITS) { s.got[q] = 1; s.fruit[q] = 6; } for (const q in PROJ) if (PROJ[q].f <= n) s.proj[q] = 1; }
  if (i >= 5 && i <= 11) s.line = BABIES.filter(b => s.fam[b.id]).slice(0, 6).map(b => b.id); if (i >= 12) { f.farol = f.baleia = f.verso7 = 1; } if (i >= 13) { f.bento = 1; } if (i >= 14) { f.festa = f.viajantes = 1; } if (p === 'tudo') { const O = P.get('roupas') !== '0'; f.todos = 1; for (const q in PROJ) s.proj[q] = 1; s._o = O; } if (i >= 3) for (const q of ['d_mover', 'd_cantar']) f[q] = 1; s.pos = [...at, Math.PI]; s.h = +(P.get('h') || 9); s.day = 1 + i * 2; return s;
}
export async function ponto(p) { const s = state(p); if (s._o) { const { OUTFITS } = await import('./data/outfits.js'); for (const k in OUTFITS) if (!OUTFITS[k].npc) s.outfits[k] = 1; delete s._o; } setS(s); localStorage.setItem('santuario-das-capivaras-3', JSON.stringify(S)); }
if (P.has('jump')) await ponto(P.get('jump')); if (P.has('zero')) { localStorage.removeItem('santuario-das-capivaras-3'); localStorage.removeItem('santuario-das-capivaras-3.reserva'); }
window.ponto = async p => { await ponto(p); location.search = '?dev&noded&play&q=' + (P.get('q') ?? ''); };
window.ir = (x, z, y) => { const g = window.game; g.player.place(x, z, y ?? Math.PI); g.play.gather(); g.cam.snap(g.pl.pos, g.pl.yaw + Math.PI); };
window.hora = h => { window.game.clock.h = h; };
window.pular = (s, d = 1 / 30) => { const g = window.game; for (let t = 0; t < s; t += d) { if (g.G.mode === 'jogo') g.sim(d); } };
// quadro a quadro, sem depender do relógio (testes com renderizador lento)
window.passo = (n = 1, d = 1 / 30, des = true) => { G.manual = true; for (let i = 0; i < n; i++) { const r = window.game.gfx; window.semdesenho = !des || i < n - 1; window.game.frame(d); } window.semdesenho = false; return [window.game.gfx.perf.calls, window.game.gfx.perf.tris]; };
// bancada: poses, filhotes e roupas lado a lado
const { Capy, makeLook, randomLook } = await import('./actors/capy.js'); const { OUTFITS, wear } = await import('./data/outfits.js'); const { rng } = await import('./util.js'); let L0 = [];
window.lineup = (mode, cx = 60, cz = 30, zoom = 1, yaw = 0) => { const g = window.game, tr = g.terrain; for (const c of L0) G.scene.remove(c.root); L0 = []; const r = rng(4), gy = tr.height(cx, cz); const add = (o, x, z, ry, pose, emo, w) => { const c = new Capy(o); c.root.position.set(cx + x, tr.height(cx + x, cz + z), cz + z); c.root.rotation.y = ry; c.pose = pose; if (emo) c.feel(emo, 99); if (w) wear(c, w); G.scene.add(c.root); L0.push(c); return c; };
  if (mode === 'poses') ['idle', 'walk', 'walk', 'sit', 'lie', 'sleep', 'slide', 'dance', 'cry', 'air', 'glide', 'bath'].forEach((p, i) => { const c = add({ look: randomLook(r), baby: false }, (i % 6 - 2.5) * 2.6, (i / 6 | 0) * 4 - 2, .6, p); if (p === 'walk') c.speed = i === 1 ? 3 : 7.5; c.beat = .7; }); if (mode === 'baby') for (let i = 0; i < 14; i++) add({ look: randomLook(r), baby: true }, (i % 7 - 3) * 1.25, (i / 7 | 0) * 1.8 - 1, .4 + (i % 3) * .5, ['idle', 'sit', 'cry', 'idle', 'lie', 'dance', 'sleep'][i % 7], ['ok', 'feliz', '', 'susto', 'bravo', '', ''][i % 7]); if (mode === 'face') { add({ look: makeLook('mel', 'barriga') }, -1.1, 0, .5, 'idle'); add({ look: makeLook('caramelo', 'sardas meias'), baby: true }, .6, .7, -.1, 'idle'); add({ look: makeLook('ruiva', 'focinho'), baby: true }, 1.7, .5, -.5, 'sit', 'feliz'); } if (mode[0] === 'w') Object.keys(OUTFITS).slice(+mode.slice(1) * 15, +mode.slice(1) * 15 + 15).forEach((id, i) => { const o = OUTFITS[id]; add({ look: randomLook(r), baby: i % 3 === 2 }, (i % 5 - 2) * 2.5, (i / 5 | 0) * 2.7 - 2, .75, 'idle', 'ok', o.slot === 'head' ? { head: id } : { body: id }); }); for (let k = 0; k < 60; k++) for (const c of L0) c.update(1 / 40);
  const d = { poses: 15, baby: 9, face: 4.6 }[mode] || 13, c = G.camera; c.position.set(cx + Math.sin(yaw) * d * zoom, gy + d * .3 * zoom, cz + Math.cos(yaw) * d * zoom); c.lookAt(cx, gy + .7, cz); c.updateMatrixWorld(); U.uCam.value.copy(c.position); g.gfx.render(); };
