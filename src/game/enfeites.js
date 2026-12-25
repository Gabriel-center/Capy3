// Enfeites que a pessoa põe onde quiser. Um desenho por tipo (instâncias), até MAX no chão.
import * as T from '../../vendor/three.js';
import { G, U } from '../env.js';
import { S, save, beforeSave } from '../save.js';
import { L } from '../i18n.js';
import { DEC } from '../data/enfeites.js';
import { join, ball } from '../geo.js';
import { height, water, slope } from '../world/terrain.js';
import { matSolid, addCollider, removeCollider, near } from '../world/flora.js';
import { at } from '../world/props.js';
import { pl, groundY } from '../actors/player.js';
import { spots, res, party } from '../actors/residents.js';
import { list as npcs } from '../actors/npcs.js';
import { hop } from '../actors/move.js';
import { PONDS, lives } from './ponds.js';
import { glows } from './projects.js';
import { provide } from './interact.js';
import { busy } from './cutscene.js';
import * as ui from '../ui/ui.js';
import * as fx from '../fx.js';
import { sfx } from '../audio/sfx.js';
import { note, now } from '../audio/synth.js';
import { sting } from '../audio/music.js';
import { harmony } from '../audio/harmony.js';
import { LABEL, I, took } from '../input.js';
import { icon } from '../ui/icons.js';
import { DECGEO } from '../ui/figs.js';
import { emit, on, after, dist2, rand, pick, damp } from '../util.js';
import { cam } from '../camera.js';
export const MAX = 90; const D = () => (S.deco ||= { on: [], inv: {} }); export const placed = () => D().on; export const have = k => D().inv[k] || 0; export const total = () => D().on.length + Object.values(D().inv).reduce((a, b) => a + b, 0);
export const gain = (k, n = 1, quiet) => { D().inv[k] = (D().inv[k] || 0) + n; if (!quiet) { ui.toast({ t: `<b>${L(DEC[k].n)}</b>`, sub: L(['Ponha onde quiser: pausa, Enfeites', 'Place it anywhere: pause, Decorations']), fig: ['enfeite', k], cls: 'mato', d: 4.5 }); sting('item'); } };
const geoC = {}; export const geo = (k, p = 'g') => geoC[k + p] ||= (() => { const g = join([DEC[k][p]()].flat(9)); return g; })();
DECGEO.g = geo; DECGEO.mv = k => DEC[k].mv && DEC[k].mp;
const lumMat = new T.MeshBasicMaterial({ color: 0xffe0a0 }); let lumG; const inst = {}, own = []; let gone = null;
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), ONE = new T.Vector3(1, 1, 1);
const baseY = (k, x, z) => DEC[k].agua ? water(x, z) : height(x, z);
const kill = k => { for (const m of inst[k]?.ms || []) { G.scene.remove(m); m.dispose(); } delete inst[k]; };
function build(k) {
  kill(k); const l = D().on.filter(o => o[0] === k && !(gone && dist2(o[1], o[2], gone.x, gone.z) < gone.r)); if (!l.length) return; const d = DEC[k], it = inst[k] = { l, ms: [], d }; const mk = (g, mat) => { const m = new T.InstancedMesh(g, mat, l.length); m.castShadow = mat === matSolid; m.receiveShadow = m.castShadow; m.frustumCulled = false; G.scene.add(m); it.ms.push(m); return m; };
  it.b = mk(geo(k), matSolid); if (d.mv) it.m = mk(geo(k, 'mv'), matSolid); if (d.lum) it.l0 = mk(lumG ||= ball(1, 0xffffff), lumMat); mats(it, 0, true);
}
function mats(it, t, all) { const d = it.d; it.l.forEach((o, i) => { const bob = d.agua ? Math.sin(t * 1.3 + o[1]) * .045 : 0, y = baseY(o[0], o[1], o[2]) + bob; if (all || d.agua) { E.set(d.agua ? Math.sin(t * 1.1 + o[2]) * .05 : 0, o[3], d.agua ? Math.sin(t * .9 + o[1]) * .05 : 0); it.b.setMatrixAt(i, M.compose(P.set(o[1], y, o[2]), Q.setFromEuler(E), ONE)); }
  if (it.l0 && (all || d.agua)) { const q = at(o[1], o[2], o[3], d.lum[0], d.lum[2]); it.l0.setMatrixAt(i, M.makeScale(d.lum[3], d.lum[3] * 1.2, d.lum[3]).setPosition(q[0], y + d.lum[1], q[1])); }
  if (it.m) { const q = at(o[1], o[2], o[3], d.mp[0], d.mp[2]), w = U.uWind.value, h = t + o[1] * .7; if (d.gira === 'z') E.set(0, o[3], h * d.sp * (.6 + w)); else if (d.gira === 'pend') E.set(Math.sin(h * 1.7) * .12 * (w + .3), o[3] + Math.sin(h * .5) * .4, Math.cos(h * 1.3) * .12 * (w + .3) + (o.toca || 0) * Math.sin(h * 9) * .25); else { E.set(.5 + Math.sin(h * .9) * .12, o[3] + Math.sin(h * .6) * .3, Math.sin(h * 1.2) * .25); q[0] += Math.sin(h * .7) * .35; } if (o.toca) o.toca = Math.max(0, o.toca - .02); it.m.setMatrixAt(i, M.compose(P.set(q[0], y + d.mp[1] + (d.gira === 'pipa' ? Math.sin(h * .8) * .25 : 0), q[1]), Q.setFromEuler(E), ONE)); } });
  it.b.instanceMatrix.needsUpdate = true; if (it.m) it.m.instanceMatrix.needsUpdate = true; if (it.l0) it.l0.instanceMatrix.needsUpdate = true; }
const pondOf = (x, z) => { let b = null, bd = 34; for (const p of PONDS) { if (!lives(p)) continue; const d = dist2(x, z, p.x, p.z) - p.r; if (d < bd) { bd = d; b = p; } } return b; };
function solta(s) { const m = s.busy; if (m && m.spot === s) { m.spot = null; m.noP = m.fix = false; m.pose = null; m.at = -1; m.st = 'livre'; const q = at(s.x, s.z, s.yaw, 0, 1.4); m.x = q[0]; m.z = q[1]; m.y = Math.max(groundY(m.x, m.z, m.y + 1), water(m.x, m.z)); } s.busy = null; const i = spots.indexOf(s); if (i >= 0) spots.splice(i, 1); }
function wire(o) { // corpo sólido, luz e lugares de uso
  const [k, x, z, r] = o, d = DEC[k], y = baseY(k, x, z), w = { cols: [], sp: [], gl: [] }; const col = (dx, dz, rr) => { const q = at(x, z, r, dx, dz); w.cols.push(addCollider({ x: q[0], z: q[1], r: rr, y, top: y + (d.top || (k === 'fusca' ? 1.5 : k === 'banco' ? .56 : k === 'fonte' ? .45 : 60)) })); };
  if (k === 'cerca' || k === 'banco' || k === 'canteiro' || k === 'canteiro2') [-.65, 0, .65].forEach(q => col(q, 0, k === 'cerca' ? .25 : .42)); else if (k === 'fusca') [-1, 0, 1].forEach(q => col(0, q, .85)); else if (k === 'bandeira') [-1.9, 1.9].forEach(q => col(q, 0, .16)); else if (d.lados) [-1, 1].forEach(q => col(q * d.lados, 0, .2)); else if (d.r) col(0, 0, d.r);
  const p = pondOf(x, z); if (p) for (const s of d.s || []) { const q = at(x, z, r, s.x, s.z), f = at(x, z, r, s.x * 1.2, s.z + (d.r || .5) + .9), sy = d.agua ? .28 : s.y; const sp = { p: p.id, k: s.dorme ? 'dorme' : 'brinca', x: q[0], z: q[1], y: y + sy, yaw: r + s.yaw, pose: s.k, d: 24, ex: f[0], ez: f[1] }; if (d.agua) sp.mov = (t, V) => { V.x = sp.x; V.z = sp.z; V.y = water(x, z) + .28 + Math.sin(G.t * 1.3 + x) * .045; V.yaw = sp.yaw; return V; }; spots.push(sp); w.sp.push(sp); }
  if (d.luz) { const g = [x, y + d.luz, z, 9, 0]; glows.push(g); w.gl.push(g); } w.o = o; own.push(w);
}
function unwire(o) { const i = own.findIndex(w => w.o === o); if (i < 0) return; const w = own[i]; w.cols.forEach(removeCollider); w.sp.forEach(solta); for (const g of w.gl) { const j = glows.indexOf(g); if (j >= 0) glows.splice(j, 1); } own.splice(i, 1); }
export function restore() { for (const k in inst) kill(k); for (const w of own.slice()) unwire(w.o); if (D().mao) { if (!mao.volta && !D().on.some(o => o[1] === D().mao[1] && o[2] === D().mao[2])) D().on.push(D().mao); delete D().mao; } D().on = D().on.filter(o => DEC[o[0]]); for (const o of D().on) wire(o); for (const k in DEC) build(k); }
export function folga(x, z, r) { gone = x == null ? null : { x, z, r }; for (const k in DEC) if (inst[k] || D().on.some(o => o[0] === k)) build(k); }   // cenas grandes pedem chão livre
// ---- pôr no chão
export const mao = { k: null, r: 0, ok: false, x: 0, z: 0, volta: null }; let ghost = null, ring = null, bar = null;
export const arr = { v: false };
beforeSave(() => { if (mao.volta) D().mao = mao.volta; else if (S.deco) delete S.deco.mao; });   // o que está na pata também vai para o caderno: fechar o jogo não perde nada
export function pega(k, volta) { solte(true); mao.k = k; mao.r = Math.PI; mao.volta = volta || null; ghost = new T.Group(); ghost.add(new T.Mesh(geo(k), matSolid)); if (DEC[k].mv) { const m = new T.Mesh(geo(k, 'mv'), matSolid); m.position.set(...DEC[k].mp); ghost.add(m); } G.scene.add(ghost); ring ||= new T.Mesh(new T.RingGeometry(.86, 1, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: .9, depthWrite: false })); G.scene.add(ring); barra(); sfx('plop'); }
function solte(q) { if (ghost) G.scene.remove(ghost); ghost = null; if (ring) G.scene.remove(ring); if (mao.volta && q !== 'pos') { D().on.push(mao.volta); wire(mao.volta); build(mao.volta[0]); } mao.k = null; mao.volta = null; barra(); }
const K = n => I.device === 'touch' ? '' : `<kbd>${L(n === 'jump' && LABEL.jump[I.device] === 'Espaço' ? ['Espaço', 'Space'] : LABEL[n][I.device])}</kbd>`; let bk = '';
function barra() { const k = mao.k ? 'm' + mao.k : arr.v ? 'a' : ''; const key = k + I.device + have(mao.k) + L(['p', 'e']); if (key === bk) return; bk = key; if (!bar) { bar = ui.$('<div id="por"></div>', document.getElementById('hud')); on('dispositivo', () => { bk = ''; barra(); }); } bar.innerHTML = ''; bar.hidden = !k; document.body.classList.toggle('pondo', !!mao.k); document.body.classList.toggle('arruma', !mao.k && arr.v); if (!k) return; const b = (ic, t, n, f, cls) => { const e = ui.$(`<button class="op pap ${cls}">${icon(ic)}<span>${L(t)}</span>${K(n)}</button>`, bar); e.onclick = v => { v.stopPropagation(); f(); }; e.addEventListener('pointerdown', v => v.stopPropagation()); };
  if (mao.k) { b('ok', ['Pôr', 'Place'], 'act', ponha, 'mato'); b('volta', ['Girar', 'Turn'], 'sing', gira, 'sol'); b('x', ['Guardar', 'Put away'], 'pause', guarda, ''); } else b('ok', ['Terminei', 'Done'], 'pause', () => { arr.v = false; barra(); save(true); }, 'mato'); }
export const barraJa = () => { bk = ''; barra(); };
const gira = () => { mao.r += Math.PI / 4; sfx('toc', { v: .5 }); };
const guarda = () => { if (mao.volta) { const k = mao.volta[0]; mao.volta = null; D().inv[k] = have(k) + 1; solte('pos'); } else solte(); sfx('volta'); save(true); };
function livre(k, x, z) { const d = DEC[k], r = d.r || .5, w = water(x, z) - height(x, z); if (d.agua ? w < .4 : w > -.08) return false; if (!d.agua && slope(x, z, {}).m > .55) return false; for (const c of near(x, z)) if (dist2(x, z, c.x, c.z) < c.r + r * .85) return false; for (const n of npcs) if (!n.hide && dist2(x, z, n.x, n.z) < r + 1.5) return false; for (const o of D().on) if (dist2(x, z, o[1], o[2]) < ((DEC[o[0]].r || .7) + r) * .7) return false; return true; }
function ponha() {
  if (!mao.k) return; if (!mao.ok) { sfx('nao'); ui.toast({ t: L(DEC[mao.k].agua ? ['Esse vai na água', 'This one goes on water'] : ['Aqui não cabe', 'It doesn’t fit here']), i: 'x', d: 1.6 }); return; } const k = mao.k, o = [k, +mao.x.toFixed(2), +mao.z.toFixed(2), +((pl.yaw + mao.r) % 6.2832).toFixed(2)]; const old = mao.volta; if (old?.[4]) o[4] = old[4]; if (!old) { D().inv[k]--; if (D().inv[k] <= 0) delete D().inv[k]; } mao.volta = null; D().on.push(o); wire(o); build(k); const y = baseY(k, o[1], o[2]); if (DEC[k].agua) { fx.splash({ x: o[1], y, z: o[2] }, 8, 1.6); sfx('splash', { v: .35, p: 1.3 }); } else { fx.dust({ x: o[1], y, z: o[2] }, 8); sfx('martelo'); } fx.spark({ x: o[1], y: y + .8, z: o[2] }, 6); pl.capy.play('nod'); emit('enfeitou', o);
  for (const m of res) if (dist2(m.x, m.z, o[1], o[2]) < 9 && !m.spot && m.st !== 'dorme') { hop(m, 4); m.capy.feel('feliz', 3); m.st = 'olha'; m.tgt = at(o[1], o[2], rand(0, 6), 0, 2.2); m.at = 6; }
  const again = !old && have(k) > 0; solte('pos'); if (again) pega(k); if (DEC[k].txt && !o[4]) ui.askName(L(['O que vai escrito?', 'What should it say?']), L(['Até vinte e quatro letras. Capivara lê devagar.', 'Up to twenty-four letters. Capybaras read slowly.']), L(pick(PL)), v => { o[4] = v; save(true); }, { max: 24, icon: 'texto', cls: 'sol', rand: () => L(pick(PL)) }); save(true);
}
const PL = [['Devagar: capivara', 'Slow: capybaras'], ['Proibido ter pressa', 'No hurrying'], ['Banho grátis', 'Free baths'], ['Cuidado: fofo', 'Beware: cute'], ['Volto já (2009)', 'Back soon (2009)'], ['Aqui mora gente boa', 'Good folk live here'], ['Fila do escorregador', 'Slide queue'], ['Praia do Zé Ninguém', 'Nobody’s Beach']];
export function keys() { // devolve true quando a tecla é dos enfeites
  if (!mao.k && !arr.v) return false; if (took('pause')) { if (mao.k) guarda(); else { arr.v = false; barra(); save(true); } return true; } if (mao.k) { if (took('act')) ponha(); if (took('sing')) gira(); took('map'); took('album'); took('photo'); return true; } return false;
}
// ---- mexer, tocar, sentar
provide.push(offer => {
  if (mao.k) return; for (const w of own) { const o = w.o, d = DEC[o[0]]; if (Math.abs(o[1] - pl.pos.x) > 5 || Math.abs(o[2] - pl.pos.z) > 5) continue; const y = baseY(o[0], o[1], o[2]), R = (d.r || .5) + 1.7; if (arr.v) { offer(o[1], y, o[2], R + 1, { icon: 'mover', label: ['Pegar', 'Pick up'], pri: 2, h: 1.6, dy: 4, do: () => { const i = D().on.indexOf(o); D().on.splice(i, 1); unwire(o); build(o[0]); pega(o[0], o); } }); continue; }
    if (d.som) offer(o[1], y, o[2], R, { icon: 'nota', label: d.b, pri: .1, h: k0(o[0]), dy: 3, do: () => toca(o, d) }); else if (d.s && !d.agua) { const s = w.sp[0] && !w.sp[0].busy ? w.sp[0] : w.sp.find(s => !s.busy); if (s) offer(s.x, y, s.z, R, { icon: 'sentar', label: s.pose === 'sleep' ? ['Deitar', 'Lie down'] : ['Sentar', 'Sit'], pri: -.4, h: 1.7, dy: 3, do: () => emit('acomoda', { x: s.x, z: s.z, y: s.y, yaw: s.yaw, pose: s.pose, d: 7, out: [s.ex, s.ez] }) }); } }
});
const k0 = k => k === 'fusca' ? 2.1 : k === 'orelhao' ? 3 : k === 'gramofone' ? 2.3 : 1.7; let gm = 0;
const ORE = [['Alô? Aqui é da central de abraços. O seu pedido saiu pra entrega.', 'Hello? This is the hug depot. Your order is out for delivery.'], ['Alô? Foi engano. Mas já que atendeu: tudo bem?', 'Hello? Wrong number. But since you picked up: how are you?'], ['Tu, tu, tu… ah, é você! A gente tava imitando o telefone.', 'Beep, beep, beep… oh, it’s you! We were pretending to be the phone.'], ['Aqui é o seu futuro. Tá tudo bem por aqui. Tem mais filhote.', 'This is your future speaking. All good over here. More babies.'], ['Alô, mãe? É o Pipoca. Eu tô aqui atrás de você.', 'Hello, Mum? It’s Pipoca. I’m right behind you.'], ['Previsão do tempo: tem bastante. Pode usar à vontade.', 'Today’s forecast on time: plenty of it. Use as much as you like.'], ['Você ganhou um prêmio! É água. Já está no lago.', 'You’ve won a prize! It’s water. It’s already in the lake.'], ['Oi, é o mar. Só liguei pra fazer barulho. Shhhhh.', 'Hi, it’s the sea. I just called to make the noise. Shhhhh.'], ['Alô? Fala mais alto, que eu sou uma concha.', 'Hello? Speak up, I’m a seashell.'], ['Aqui é o Síndico. Este telefone é proibido. Tchau. Beijo.', 'This is the Warden. This phone is forbidden. Bye. Love you.']];
function toca(o, d) {
  const p = { x: o[1], y: baseY(o[0], o[1], o[2]) + 1.2, z: o[2] }, t = now(), h = harmony; const anima = (r, f) => { for (const m of res) if (dist2(m.x, m.z, p.x, p.z) < r && !m.spot && m.st !== 'dorme') f(m); }; pl.yaw = Math.atan2(p.x - pl.pos.x, p.z - pl.pos.z); S.stat.sons = (S.stat.sons || 0) + 1; emit('som', o);
  if (d.som === 'tambor') { o.n = (o.n || 0) + 1; const v = [['surdo', 41], ['conga', 60], ['conga', 64], ['caixa', 60]][o.n % 4 === 1 ? 0 : (Math.random() * 3 | 0) + 1]; note(v[0], v[1], t, .8, .5); pl.capy.bump(1.12); fx.puff('nota', p.x, p.y, p.z, { vy: 1.1, sway: .8, s: .34, d: 1.2, col: pick([0xffd24a, 0x7fd0e8, 0xff9db8]) }); if (o.n % 4 === 0) anima(10, m => { hop(m, 4.5); m.capy.play('spin'); }); }
  else if (d.som === 'sinos') { o.toca = 1.4; for (let i = 0; i < 6; i++) note('marimba', h.pick(i % 5) + 12, t + i * .11 + rand(0, .03), .4, 1); fx.puff('nota', p.x, p.y + .8, p.z, { vy: .8, s: .32, d: 1.4, col: 0xfff0a0 }); }
  else if (d.som === 'fonfon') { [0, .22].forEach((q, i) => { note('sanfona', 65, t + q, .5, i ? .34 : .12); note('sanfona', 69, t + q, .45, i ? .34 : .12); }); anima(16, m => { hop(m, 5); m.capy.feel('susto', .8); after(.8, () => { m.capy.feel('feliz', 3); sfx('filhote', { b: m.b, at: m, k: 'ri', v: .6 }); }); }); }
  else if (d.som === 'orelhao') { [0, .5].forEach(q => [0, 1, 2, 3, 4, 5].forEach(i => note('sino', 84 + i % 2 * 3, t + q + i * .05, .16, .2))); after(.8, () => ui.say(L(['Orelhão', 'Phone']), pick(ORE), { f: 300 })); }
  else if (d.som === 'gramofone') baile(p);
}
export function baile(p, v = 1) { const t = now(), h = harmony; { if (gm > 0) return; gm = 17 / v; const mel = [0, 2, 4, 5, 4, 2, 4, 0, 1, 3, 5, 6, 5, 3, 1, 0]; for (let r = 0; r < 4; r++) mel.forEach((n, i) => { const q = t + (r * 16 + i) * .25 / v; note('sanfona', h.scale(52)(n + 7), q, .3, .24); if (i % 2 === 0) note('tri', 80, q, .12, .1); if (i % 4 === 0) note('baixo', h.scale(28)(mel[i] % 5 + 7), q, .5, .4); }); if (!party.v && !busy()) { party.x = p.x; party.z = p.z; party.v = 1; party.g = 1; } }
}
let ft = 0; export function update(dt) { cam.mao = damp(cam.mao || 0, mao.k ? 1 : arr.v ? .5 : 0, 3, dt);   // com enfeite na mão a câmera olha mais de cima: dá para ver o que vai ao chão
  if (gm > 0 && (gm -= dt) <= 0 && party.g) { party.v = 0; party.g = 0; for (const m of res) if (m.st === 'festa') m.at = -1; } lumMat.color.setRGB(1, .8, .5).multiplyScalar(.7 + U.uNight.value * 1.7); const t = G.t; for (const k in inst) { const it = inst[k]; if (it.d.mv || it.d.agua) mats(it, t); }
  if ((ft -= dt) < 0) { ft = .12; for (const w of own) { const d = DEC[w.o[0]]; if (dist2(w.o[1], w.o[2], pl.pos.x, pl.pos.z) > 30) continue; if (d.agu) for (let i = 0; i < 3; i++) { const a = rand(0, 6.28); fx.puff('gota', w.o[1], height(w.o[1], w.o[2]) + 1.55, w.o[2], { vx: Math.cos(a) * .8, vz: Math.sin(a) * .8, vy: 2, g: 7, s: .14, d: .75, col: 0xcff4fa }); } } }
  if (mao.k) { const d = DEC[mao.k], q = 2.3 + (d.r || .5); mao.x = pl.pos.x + Math.sin(pl.yaw) * q; mao.z = pl.pos.z + Math.cos(pl.yaw) * q; const w = water(mao.x, mao.z), y = Math.max(height(mao.x, mao.z), w); mao.ok = livre(mao.k, mao.x, mao.z); ghost.position.set(mao.x, y + .1 + Math.sin(t * 4) * .05, mao.z); ghost.rotation.y = pl.yaw + mao.r; ring.position.set(mao.x, y + .08, mao.z); ring.scale.setScalar(Math.max(.7, (d.r || .5) + .35)); ring.material.color.setHex(mao.ok ? 0x9ff07a : 0xff6a5a); }
}
export const signs = f => { for (const o of D().on) if (o[4] && dist2(o[1], o[2], pl.pos.x, pl.pos.z) < 6) f(o[1], height(o[1], o[2]) + 1.55, o[2], o[4], 1); };
