// Cenas: o encontro, a chegada em casa, a nascente que acorda. Curtas, com carinho, e sempre dá para apressar.
import * as T from '../../vendor/three.js';
import { G, U, Q } from '../env.js';
import { S } from '../save.js';
import { cam, shot, endShots, snap, floorAt } from '../camera.js';
import { pl, groundY } from '../actors/player.js';
import * as parade from '../actors/parade.js';
import * as bb from '../actors/babies.js';
import * as resid from '../actors/residents.js';
import { hop, steer, anim, rest } from '../actors/move.js';
import * as ui from '../ui/ui.js';
import * as fx from '../fx.js';
import { sfx } from '../audio/sfx.js';
import { sting } from '../audio/music.js';
import { harmony } from '../audio/harmony.js';
import { duck } from '../audio/synth.js';
import { L } from '../i18n.js';
import { TR } from '../data/traits.js';
import { block } from './interact.js';
import { setMenu, buzz, I, LABEL } from '../input.js';
import { icon } from '../ui/icons.js';
import { after, emit, rand, clamp, damp, dampA, TAU, on, easeInOut } from '../util.js';
import { water, height } from '../world/terrain.js';
import { clock } from '../world/sky.js';
import { pond, wetSpot } from './ponds.js';
export const cut = { n: 0, fast: 1 }; let q = Promise.resolve();
export const busy = () => cut.n > 0;
export function begin() { cut.n++; pl.lock = 1e9; block.v++; if (cut.n === 1) ui.clearPlace(); document.body.classList.add('cena'); }
export function end() { cut.n = Math.max(0, cut.n - 1); block.v = Math.max(0, block.v - 1); if (!cut.n) { pl.lock = .12; cut.fast = 1; pl.auto = null; pl.pose = null; document.body.classList.remove('cena'); if (cam.shot) endShots(pl); snapBack(); } }
function snapBack() { const c = G.camera.position; cam.yaw = Math.atan2(c.x - pl.pos.x, c.z - pl.pos.z); cam.tgt.set(pl.pos.x, pl.pos.y + 1.15, pl.pos.z); cam.d = Math.min(cam.dist, c.distanceTo(cam.tgt)); cam.pitch = .3; cam.up = clamp(Math.asin(clamp((c.y - cam.tgt.y) / Math.max(.1, c.distanceTo(cam.tgt)), -.1, .9)), .05, .9); cam.idle = 0;
  if (cut.bebe) { const b = cut.bebe; cut.bebe = null; const a = Math.atan2(b.x - pl.pos.x, b.z - pl.pos.z), c1 = a + 1.15, c2 = a - 1.15; cam.yaw = Math.cos(c1 - cam.yaw) > Math.cos(c2 - cam.yaw) ? c1 : c2; } }   // filhote novo fica do lado da câmera, nunca escondido atrás dela
export const wait = t => new Promise(r => after(t, r));
// uma cena por vez, na ordem em que foram pedidas
export function scene(f) { return q = q.then(async () => { begin(); try { await f(); } catch (e) { console.error(e); } end(); }); }
export const v3 = (x, y, z) => new T.Vector3(x, y, z);
// melhor lado para filmar: livre de morro e de tronco
export function side(p, dist, h, base, look = p) { let b = null, bs = -1e9; for (let i = 0; i < 12; i++) { const a = base + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5, x = p.x + Math.sin(a) * dist, z = p.z + Math.cos(a) * dist, y = Math.max(p.y + h, floorAt(x, z) + .5); let s = -Math.abs(i) * .12 - Math.max(0, y - p.y - h) * 1.5; for (let k = 1; k < 6; k++) { const t = k / 6, px = p.x + (x - p.x) * t, pz = p.z + (z - p.z) * t, py = p.y + .7 + (y - p.y - .7) * t; if (height(px, pz) > py - .2) s -= 2; for (const c of near(px, pz)) if (c.top > py && Math.hypot(px - c.x, pz - c.z) < c.r + .5) s -= 1.6; } if (s > bs) { bs = s; b = v3(x, y, z); } } return b; }
import { near } from '../world/flora.js';
// dois bichos de perfil: testa os dois lados e fica com o que mostra as duas carinhas inteiras
function perfil(mid, d, h, a, pts, extra, lados = [1.45, -1.45, 1.2, -1.2, 1.7, -1.7, .95, -.95]) { let b = null, bs = 1e9; lados.forEach((l, i) => { const x = mid.x + Math.sin(a + l) * d, z = mid.z + Math.cos(a + l) * d, y = Math.max(mid.y + h, floorAt(x, z) + .5), c = v3(x, y, z); let s = (i >> 1) * .22 + Math.max(0, y - mid.y - h) * .6 + (extra ? extra(c) : 0); for (const p of pts) s += obst(c, p, .3); if (s < bs) { bs = s; b = c; } }); return b; }
// ---- cartão do encontro
let card = null; export function meetCard(b) { return new Promise(r => { const tr = TR[b.tr]; card?.remove(); const nm = bb.nameOf(b.id); card = ui.$(`<div id="encontro" class="pap ${{ 0: 'sol', 1: 'mato', 2: 'rosa', 3: 'ceu', 4: 'lil', 5: 'sol', 6: 'ceu' }[b.r] || 'sol'}"><h2>${nm}</h2>${b.oi ? `<p>“${L(b.oi)}”</p>` : ''}<em>${L(tr.n)}</em></div>`, document.getElementById('ui')); let done = false; const go = () => { if (done) return; done = true; setMenu(null); card?.remove(); card = null; r(); }; const t0 = G.t * 1000; setMenu(n => { if ((n === 'ok' || n === 'back') && G.t * 1000 - t0 > 700) go(); }); card.onclick = () => G.t * 1000 - t0 > 500 && go(); const c2 = document.getElementById('c'), h = () => { c2.removeEventListener('pointerdown', h); if (G.t * 1000 - t0 > 700) go(); }; c2.addEventListener('pointerdown', h); after(b.oi ? 6.5 : 3.2, go); }); }
// ---- o encontro: olhar, focinho com focinho, e mais um na fila
export function meetScene(w, how, done) {
  const m = w.m, b = w.b; duck(.5, 2);
  scene(async () => {
    const c = w.capy; c.root.visible = true; const dx = pl.pos.x - m.x, dz = pl.pos.z - m.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d; pl.vx = pl.vz = 0; const hold = !pl.swim && !w.float; let lx = ux, lz = uz;
    // os dois no mesmo degrau: procura em volta da mãe o lugar mais plano (e livre) para o filhote pular
    if (hold && w.k !== 'tronco') { let bs = 1e9; const a0 = Math.atan2(-ux, -uz), y0 = pl.pos.y; for (const o of w.desce ? [1.57, -1.57, 1, -1, 2.1, -2.1, .5, -.5, 0, 2.7, -2.7] : [0, .4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6, 2.1, -2.1, 2.7, -2.7]) { const X = pl.pos.x + Math.sin(a0 + o) * 2.6, Z = pl.pos.z + Math.cos(a0 + o) * 2.6, g = groundY(X, Z, y0 + .7); let e = Math.abs(o - (w.desce ? 1.57 : 0)) * .12 + Math.max(0, Math.abs(g - y0) - .15) * 2 + (water(X, Z) > g + .15 ? 4 : 0); for (const q of near(X, Z)) if (q.top > g + .5 && Math.hypot(X - q.x, Z - q.z) < q.r + .45) e += 2; if (e < bs) { bs = e; lx = -Math.sin(a0 + o); lz = -Math.cos(a0 + o); } } }
    if (w.prop && w.k === 'moita') { fx.burst('folha', { x: w.x, y: m.y + .8, z: w.z }, 16, { col: [0x7cbf50, 0x5fa64a, 0xa8d860], v: 3, vy: 3, g: 6, spin: 2, s: .34 }); sfx('moita', { at: m }); G.scene.remove(w.prop); w.prop = null; }
    m.wild = null; const s0 = { x: m.x, y: m.y, z: m.z }; let tx = hold ? pl.pos.x - lx * 2.6 : m.x, tz = hold ? pl.pos.z - lz * 2.6 : m.z, px = pl.pos.x, pz = pl.pos.z; const p0x = px, p0z = pz;
    // tronco: o filhote sai engatinhando pela boca e os dois se encontram ali fora, no chão
    if (w.k === 'tronco') { const sx = Math.sin(w.yaw), sz = Math.cos(w.yaw), e = (px - w.x) * sx + (pz - w.z) * sz < 0 ? -1 : 1, l = (px - w.x) * sz - (pz - w.z) * sx < 0 ? -1 : 1; tx = w.x + sx * e * 3.1; tz = w.z + sz * e * 3.1; const vx = sz * l + sx * e * .35, vz = -sx * l + sz * e * .35, q = Math.hypot(vx, vz); px = tx + vx / q * 2.6; pz = tz + vz / q * 2.6; s0.x = w.x + sx * e * 1.1; s0.z = w.z + sz * e * 1.1; s0.y = height(s0.x, s0.z); w.cols?.forEach(q => q.r = .01); }
    // na água ou na vitória-régia: a mãe chega de frente, sem entrar no filhote
    else if (!hold && (pl.swim || w.float) && d < 2.5) { px = m.x + ux * 2.5; pz = m.z + uz * 2.5; }
    const anda = px !== p0x || pz !== p0z; let t = 0; m.pose = null; const by = w.k === 'tronco' ? height(tx, tz) : hold ? groundY(tx, tz, pl.pos.y + .7) : m.y, mid = v3((px + tx) / 2, w.k === 'tronco' ? Math.max(height(px, pz), by) : Math.max(by, (pl.pos.y + by) / 2), (pz + tz) / 2);
    const step = dt => { t += dt; if (anda) { const k = easeInOut(clamp(t / .8)); pl.pos.x = p0x + (px - p0x) * k; pl.pos.z = p0z + (pz - p0z) * k; if (!pl.swim) pl.pos.y = groundY(pl.pos.x, pl.pos.z, pl.pos.y + .5); } const ya = Math.atan2(pl.pos.x - m.x, pl.pos.z - m.z); m.yaw = dampA(m.yaw, ya, 7, dt); pl.yaw = dampA(pl.yaw, ya + Math.PI, 7, dt); const k = clamp((t - .25) / .5); if (hold && k > 0) { m.x = s0.x + (tx - s0.x) * k; m.z = s0.z + (tz - s0.z) * k; const g = groundY(m.x, m.z, k < 1 ? Math.max(m.y, s0.y) + .7 : Math.max(by, m.y > by + 1 ? by : m.y) + .7); m.y = s0.y + ((k < 1 ? by : g) - s0.y) * k + Math.sin(k * Math.PI) * (w.k === 'tronco' ? .25 : 1.05); if (k >= 1) m.y = g; c.pose = k < 1 ? 'air' : 'sit'; } else if (!hold) c.pose = 'sit'; m.sp = 0; c.speed = 0; }; ticks.add(step);
    // de pé no celular: mãe dos ombros pra frente e o filhote inteiro, juntos no meio da tela
    const pe = G.camera.aspect < 1, lg = Math.hypot(tx - px, tz - pz), A0 = Math.atan2(tx - px, tz - pz), e0 = pe ? .1 : -.5, e1 = lg + .75, c0 = (e0 + e1) / 2; mid.x = px + Math.sin(A0) * c0; mid.z = pz + Math.cos(A0) * c0;
    const baixo = !pe && innerHeight < 500, dc = (baixo ? 1.12 : 1) * clamp((e1 - e0) / 2 / (Math.tan(20 * Math.PI / 180) * G.camera.aspect) * 1.08, pe ? 7.4 : 4.9, 13), cb = v3(tx, by, tz), cm = v3(px + Math.sin(A0) * .9, pl.pos.y, pz + Math.cos(A0) * .9);
    const p = perfil(mid, dc, pe ? 1 : 1.2, A0, [mid, cb, cm], c => (w.k === 'tronco' && Math.hypot(c.x - w.x, c.z - w.z) < Math.hypot(c.x - mid.x, c.z - mid.z) + .6 ? 2.5 : 0) + bb.wild.concat(parade.line.map(q => ({ m: q }))).reduce((s, q) => { const o = q.m; if (!o || o === m) return s; const X = c.x - mid.x, Z = c.z - mid.z, D = Math.hypot(X, Z), t = ((o.x - mid.x) * X + (o.z - mid.z) * Z) / D; return s + (t > .4 && t < D + 1 && Math.abs((o.x - mid.x) * Z - (o.z - mid.z) * X) / D < 1.8 ? 1.5 : 0); }, 0)); const look = mid.clone(); look.y += pe ? .72 + dc * .012 : baixo ? .62 : .45; if (baixo) { const vx = look.x - p.x, vz = look.z - p.z, q = Math.hypot(vx, vz) || 1; look.x -= vz / q * dc * .24; look.z += vx / q * dc * .24; } const fila = pl.swim || w.float ? null : plateia(mid.x, mid.z, p, lg); shot({ from: p, to: p.clone().lerp(look, .12), look, t: 9, fov: 40, blend: .8, hold: true, palco: [cb, cm] });
    c.feel('susto', .7); sfx('filhote', { b, at: m, k: how === 'acorda' ? 'sono' : 'oi' }); after(.75, () => { c.bump(.76); fx.dust(m, 4); }); await wait(.95); c.feel('feliz', 7); pl.capy.feel('feliz', 5); pl.capy.nuz = 1; c.nuz = 1; pl.capy.play('nuzzle', 1.4); c.play('nuzzle', 1.4); sfx('chamego', {}); await wait(.35); sting('achou'); fx.hearts({ x: mid.x, y: mid.y + 1, z: mid.z }, 11, { v: 1.3 }); buzz(40); if (how === 'come') { fx.burst('gota', { x: m.x, y: m.y + .6, z: m.z }, 8, { col: 0xffb84a, v: 1.4, vy: 1.6, g: 6, s: .18 }); c.play('eat'); }
    await wait(.55); sfx('filhote', { b, at: m, k: 'feliz' }); await meetCard(b); ticks.delete(step); if (fila && parade.stand.v === fila) parade.stand.v = null; c.speed = 0; done(); cut.bebe = m; sfx('coracao');
  });
}
bb.setMeet(meetScene);
export const ticks = new Set(); export const tick = dt => { for (const f of [...ticks]) f(dt); };
// ---- chegar em casa: um mergulho por filhote, uma nota por mergulho
export let arriving = false;
export function homecoming(pid) {
  if (arriving) return; const news = parade.line.filter(m => !S.fam[m.b.id]); if (!news.length) return; arriving = true; const p = pond(pid);
  return scene(async () => {
    const a = Math.atan2(pl.pos.x - p.x, pl.pos.z - p.z); pl.vx = pl.vz = 0; duck(.6, 3); const wl = water(p.x, p.z); let sr = p.r; for (let r = 0; r < p.r + 6; r += .7) { const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (water(x, z) - height(x, z) < .15) { sr = r; break; } } const inR = Math.max(1.2, sr - 4.5);
    const pe = G.camera.aspect < 1, far = (pe ? 10.4 : 8) + Math.min(pe ? 7 : 4, (news.length - 1) * (pe ? 1.15 : .6)), ex = p.x + Math.sin(a) * sr, ez = p.z + Math.cos(a) * sr, look = v3(p.x + Math.sin(a) * (inR + 1.9), wl + (pe ? 1.35 : .9), p.z + Math.cos(a) * (inR + 1.9)), olha = dt => { if (pl.auto && Math.hypot(pl.auto.x - pl.pos.x, pl.auto.z - pl.pos.z) > .8) return; pl.auto = null; pl.yaw = dampA(pl.yaw, a + Math.PI, 5, dt); }; ticks.add(olha);
    // a câmera boia no lago, de frente para a margem: a carinha da mãe ao fundo, o mergulho vindo na nossa direção
    const lado = Math.random() < .5 ? .24 : -.24, from = v3(look.x - Math.sin(a + lado) * far, wl + 2.5, look.z - Math.cos(a + lado) * far), to = v3(look.x - Math.sin(a + lado * .5) * far * .82, wl + 1.9, look.z - Math.cos(a + lado * .5) * far * .82); if (pl.swim) { } else { const sx = ex + Math.sin(a) * 1.6, sz = ez + Math.cos(a) * 1.6; if (Math.hypot(pl.pos.x - sx, pl.pos.z - sz) < 26) pl.auto = { x: sx, z: sz, m: .62 }; }
    shot({ from, to, look, t: 3 + news.length * 1.1, fov: 46, blend: 1.1, hold: true }); await wait(.7); const all = []; let i = 0; for (const m of news) { all.push(dive(m, p, a + (i - (news.length - 1) / 2) * .2, inR, i, wl)); await wait(Math.max(.55, 1.15 - i * .06) / cut.fast); i++; } await Promise.all(all); S.line = S.line.filter(id => !S.fam[id]); sting(news.length > 2 ? 'casa' : 'casa'); pl.capy.feel('feliz', 3); pl.capy.sing = .8; await wait(1.3); ticks.delete(olha); arriving = false; emit('casa', { pid, news: news.map(m => m.b.id) });
  });
}
function dive(m, p, a, r, i, wl) { return new Promise(res => {
  parade.leave(m); const id = m.b.id, tx = p.x + Math.sin(a) * r, tz = p.z + Math.cos(a) * r; m.pose = null; m.capy.act = null; let f = 0, t = 0; const x0 = {}; m.noP = true;
  const step = dt => { dt *= cut.fast; t += dt; m.t += dt; if (f === 0) { const d = steer(m, tx, tz, 7.6, dt); m.sw && (f = 2); anim(m, dt); if (d < 4.4 || t > 3.2) { f = 1; Object.assign(x0, { x: m.x, y: m.y, z: m.z, q: 0 }); m.capy.bump(1.3); sfx('pulo', { p: 1.35, v: .6, at: m }); } } else if (f === 1) { x0.q = Math.min(1, x0.q + dt * 1.55); const k = x0.q; m.x = x0.x + (tx - x0.x) * k; m.z = x0.z + (tz - x0.z) * k; m.y = x0.y + (wl - x0.y) * k + Math.sin(k * Math.PI) * 2.3; m.capy.pose = 'air'; m.capy.vy = Math.cos(k * Math.PI) * 6; m.yaw = Math.atan2(tx - x0.x, tz - x0.z); if (i % 3 === 1) m.yaw += k * TAU; if (k >= 1) f = 2; }
    if (f === 2) { f = 3; m.y = wl; m.sw = true; fx.splash({ x: m.x, y: wl, z: m.z }, 26, 3.4); fx.ring({ x: m.x, y: wl, z: m.z }, 4); sfx('splash', { v: .85, p: 1 + i * .04, at: m }); sfx('nome', { i }); buzz(30); after(.12, () => sfx('filhote', { b: m.b, at: m, k: 'feliz' })); fx.hearts({ x: m.x, y: wl + .4, z: m.z }, 5); const b = m.b; S.fam[id] = { h: p.id, n: S.fam[id]?.n || b.n, d: clock.day, t: Date.now(), ...(b.r != null ? {} : {}) }; if (b.trav && !S.trav.some(q => q.id === id)) S.trav.push({ id, n: b.n }); S.stat.resgates++; ui.fam(true); m.capy.pose = 'float'; m.capy.feel('feliz', 5); m.capy.bump(.7); t = 0; m.lab = 3.4; }
    if (f === 3) { rest(m, dt); anim(m, dt, 'float'); m.capy.pose = 'float'; if (t > .5) { ticks.delete(step); m.noP = false; resid.add(id, m); m.st = 'nada'; m.at = rand(5, 9); const w = wetSpot(p); m.tgt = w; m.oi = 1; m.lab = 4; const fica = q => { rest(q, G.dt || .016); q.sw = true; q.capy.pose = 'float'; q.yaw = dampA(q.yaw, Math.atan2(G.camera.position.x - q.x, G.camera.position.z - q.z), 5, G.dt || .016); }; m.hold = fica; after(2.4, () => { if (m.hold === fica) m.hold = null; }); res(); return; } }
    parade.sync(m, 0); m.capy.update(dt); }; ticks.add(step); }); }
// conversa com câmera: enquadra quem fala e a mãe
// de pé, a câmera fica bem de lado: os dois rostos no meio da tela e os corpos saindo pelas beiradas
// filhote solto (ou vizinho) parado entre a lente e a conversa
const tapa = (c, mid) => bb.wild.reduce((s, q) => { const o = q.m, X = c.x - mid.x, Z = c.z - mid.z, D = Math.hypot(X, Z) || 1, t = ((o.x - mid.x) * X + (o.z - mid.z) * Z) / D; return s + (t > -.2 && t < D + 1 && Math.abs((o.x - mid.x) * Z - (o.z - mid.z) * X) / D < 1.9 ? 1.6 : 0); }, 0);
// quem está no desfile vira plateia: assiste do outro lado, de frente para a câmera
function plateia(mx, mz, fr, q1, pula) {
  if (!parade.line.length || parade.stand.v) return null; const cx = fr.x - mx, cz = fr.z - mz, q = Math.hypot(cx, cz) || 1, bx = -cx / q, bz = -cz / q; const fila = parade.line.map((m, i) => { const k = i % 4, r = i >> 2, x = mx + bx * (2.3 + r * 1.4) - bz * (k - 1.5) * 1.25, z = mz + bz * (2.3 + r * 1.4) + bx * (k - 1.5) * 1.25; const sl = { x, z, yaw: Math.atan2(-bx, -bz) }; if ((m.x - mx) * bx + (m.z - mz) * bz < .6) { const vx = -bz, vz = bx, l = (m.x - mx) * vx + (m.z - mz) * vz, e = (l < 0 ? -1 : 1) * (q1 * .5 + 2.6); sl.via = [{ x: mx + vx * e - bx * 1.2, z: mz + vz * e - bz * 1.2 }, { x: mx + vx * e + bx * 1.6, z: mz + vz * e + bz * 1.6 }]; } return sl; }); parade.stand.v = fila; if (pula) parade.line.forEach((m, i) => { m.x = fila[i].x; m.z = fila[i].z; }); return fila;
}
export async function chat(npc, f, o = {}) {
  return scene(async () => {
    const n = npc.p || npc, port = G.camera.aspect < 1, alto = o.alto || 0, gap = Math.max(o.gap || 0, port ? 3 : 0); pl.vx = pl.vz = 0; const a = Math.atan2(pl.pos.x - n.x, pl.pos.z - n.z), q0 = Math.hypot(pl.pos.x - n.x, pl.pos.z - n.z), q1 = pl.swim ? q0 : Math.max(q0, gap), mid0 = q1 * .5; let mx = n.x + Math.sin(a) * mid0, mz = n.z + Math.cos(a) * mid0; const mid = v3(mx, Math.min(n.y, pl.pos.y + 2) * .5 + pl.pos.y * .5, mz);
    const face = dt => { pl.yaw = dampA(pl.yaw, Math.atan2(n.x - pl.pos.x, n.z - pl.pos.z), 6, dt); if (gap && !pl.swim) { const dx = pl.pos.x - n.x, dz = pl.pos.z - n.z, q = Math.hypot(dx, dz) || 1; if (q < gap) { const s = Math.min(gap - q, dt * 2.6); pl.pos.x += dx / q * s; pl.pos.z += dz / q * s; pl.pos.y = groundY(pl.pos.x, pl.pos.z, pl.pos.y + .4); } else if (q > q1 + .1 && q < q1 + 3) { pl.slide = false; pl.vx = pl.vz = 0; pl.pos.x = n.x + dx / q * (q1 + .1); pl.pos.z = n.z + dz / q * (q1 + .1); pl.pos.y = groundY(pl.pos.x, pl.pos.z, pl.pos.y + .6); } } }; ticks.add(face);
    let d = Math.max(o.d || 5, alto * 2.3), fr, look; if (port) { const gr = (o.gap || 0) >= 3.5 || o.capy, e0 = o.capy ? -.1 : gr ? .1 : 1.25, larg = (q1 - .35 + e0) / 2, meio = (q1 - .35 - e0) / 2, ux = Math.sin(a), uz = Math.cos(a); mx = n.x + ux * meio; mz = n.z + uz * meio; mid.x = mx; mid.z = mz; d = clamp(larg / (Math.tan(21 * Math.PI / 180) * G.camera.aspect) * 1.24, Math.max(7.6, alto * 3), 16) * (1 + Math.min(.5, Math.max(0, Math.abs(n.y - pl.pos.y) - .8) * .2)); const h0 = Math.max(o.h2 || 1.5, alto * .55), poe = (l, h) => { const x = mid.x + Math.sin(a + l) * d, z = mid.z + Math.cos(a + l) * d; return v3(x, Math.max(mid.y + h, floorAt(x, z) + .6), z); }, lados = [1.32, -1.32, 1.05, -1.05, 1.62, -1.62, 1.4, -1.4].map((l, i) => poe(l, i > 5 ? h0 + 2 : h0)); const A = v3(n.x + ux * .5, n.y + alto * .3, n.z + uz * .5), B = v3(n.x + ux * (q1 - 1), pl.pos.y, n.z + uz * (q1 - 1)), ob = lados.map((c, i) => tapa(c, mid) + (i > 5 ? 1.2 : 0) + (i >> 1) * .15 + obst(c, mid, .3) + obst(c, A, .3) + obst(c, B, .3) + parade.line.reduce((s, m) => s + ((m.x - mx) * (c.x - mx) + (m.z - mz) * (c.z - mz) > 0 ? .45 : 0), 0) + bb.wild.reduce((s, w) => { const m = w.m; if (!m) return s; const X = c.x - mx, Z = c.z - mz, D = Math.hypot(X, Z), t = ((m.x - mx) * X + (m.z - mz) * Z) / D; return s + (t > .5 && t < D + 1 && Math.abs((m.x - mx) * Z - (m.z - mz) * X) / D < 2.8 ? 3 : 0); }, 0)); fr = lados.map((c, i) => i).sort((i, j) => ob[i] - ob[j]).map(i => lados[i])[0]; look = v3(mx, mid.y + Math.max(.8, alto * .5) + d * .11, mz); }
    else { { const h = Math.max(o.h || 1.5, alto * .6), c1 = side(mid, d, h, a + 1.05), c2 = side(mid, d, h, a - 1.05), ve = c => tapa(c, mid) + obst(c, mid, .5) + obst(c, v3(n.x, n.y, n.z), .5) + obst(c, pl.pos, .5), n1 = ve(c1), n2 = ve(c2); fr = n1 === n2 ? (Math.random() < .5 ? c1 : c2) : n1 < n2 ? c1 : c2; } look = v3(mx, mid.y + Math.max(o.ly ?? .55, alto * .46), mz); }
    if (alto > 1.6 && !port) { look.x += (n.x - mx) * .45; look.z += (n.z - mz) * .45; }
    // quem está no desfile assiste do outro lado, nunca entre a câmera e os dois
    let fila = pl.swim ? null : plateia(mx, mz, fr, q1, o.pulaFila);
    shot({ from: fr, to: fr.clone().lerp(look, .06), look, t: 12, fov: 42, blend: .8, hold: true, palco: [n, pl.pos] }); await wait(.35); try { await f(); } finally { ticks.delete(face); if (fila && parade.stand.v === fila) parade.stand.v = null; }
  });
}
// de que lado a câmera enxerga melhor: testa ângulos em volta do preferido
export function claro(p, d, h, base, voltas = [0, -1, 1, -1.7, 1.7, -2.5, 2.5, 3.14]) { let b = base, bs = 1e9; for (const q of voltas) { const a = base + q, c = v3(p.x + Math.sin(a) * d, p.y + h, p.z + Math.cos(a) * d), s = obst(c, p) + Math.abs(q) * .12; if (s < bs) { bs = s; b = a; } } return b; }
const obst = (c, m, pl = 1) => { let n = 0; for (let k = 1; k < 8; k++) { const t = k / 8, x = m.x + (c.x - m.x) * t, z = m.z + (c.z - m.z) * t, y = m.y + .7 + (c.y - m.y - .7) * t; if (height(x, z) > y - .15) n += 2; for (const q of near(x, z)) if (q.top > y - .75 && Math.hypot(x - q.x, z - q.z) < q.r + .5) n += pl; } return n; };
