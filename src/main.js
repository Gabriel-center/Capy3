// Santuário das Capivaras 3. Começo de tudo e a ordem de cada quadro.
import * as T from '../vendor/three.js';
import { G, U, Q } from './env.js';
import * as gfx from './gfx.js';
import * as figs from './ui/figs.js';
import * as input from './input.js';
import { I, took } from './input.js';
import * as terrain from './world/terrain.js';
import * as rain from './world/rain.js';
import * as water from './world/water.js';
import * as sky from './world/sky.js';
import { clock, weather } from './world/sky.js';
import * as grass from './world/grass.js';
import * as flora from './world/flora.js';
import * as props from './world/props.js';
import * as fx from './fx.js';
import * as shadow from './actors/shadow.js';
import * as player from './actors/player.js';
import { pl } from './actors/player.js';
import * as parade from './actors/parade.js';
import * as bb from './actors/babies.js';
import * as resid from './actors/residents.js';
import * as npc from './actors/npcs.js';
import * as critters from './actors/critters.js';
import * as cam from './camera.js';
import * as ui from './ui/ui.js';
import * as cut from './game/cutscene.js';
import * as collect from './game/collect.js';
import * as projects from './game/projects.js';
import * as story from './game/story.js';
import * as wishes from './game/wishes.js';
import * as daily from './game/daily.js';
import * as marcas from './game/marcas.js';
import * as vida from './game/vida.js';
import * as enf from './game/enfeites.js';
import * as play from './game/play.js';
import { hint } from './game/hints.js';
import * as interact from './game/interact.js';
import { placeWhale } from './game/ending.js';
import * as ded from './game/dedication.js';
import * as menus from './ui/menus.js';
import { wardrobe } from './ui/dress.js';
import * as photo from './ui/photo.js';
import { title, titleCam, titleSpots } from './ui/title.js';
import { groundY } from './actors/player.js';
import { sfx, ambience, ambT } from './audio/sfx.js';
import { wake, ready, ctx, now } from './audio/synth.js';
import * as music from './audio/music.js';
import { wear } from './data/outfits.js';
import { S, opts, loadOpts, load, save, setS, fresh, beforeSave, oldFamily, has } from './save.js';
import { L, setLang } from './i18n.js';
import { clamp, damp, on, emit, tickJobs, after, dist2 } from './util.js';
const P = new URLSearchParams(location.search), DEV = P.has('dev'); const bar = document.getElementById('bootB'), txt = document.getElementById('bootT'); let step = 0; const NB = 15;
const paint = () => new Promise(r => { let d = 0; const f = () => { if (!d) { d = 1; r(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 60); }); const go = async (t) => { step++; bar.style.width = 8 + step / NB * 92 + '%'; if (t) txt.textContent = L(t); await paint(); };
let terrainTick, dedic = null, acum = 0, last = 0, saveT = 30, regT = 0; const F = new T.Vector3();
async function boot() {
  loadOpts(); if (P.has('lang')) opts.lang = P.get('lang'); setLang(opts.lang); await go(['Enchendo o lago…', 'Filling the lake…']);
  gfx.init(document.getElementById('c')); const lv = P.has('q') ? +P.get('q') : opts.q >= 0 ? opts.q : gfx.autoLevel(); gfx.setQuality(lv, false); input.init(document.getElementById('c')); sky.build(G.scene); sky.shadowQuality(); menus.applyOpts(); await go();
  await terrain.bake(); await go(['Plantando mangueira…', 'Planting mango trees…']); props.plan(); flora.populate(); await go(); projects.initGlow(); rain.build(G.scene); terrain.clearLush(.42); terrain.buildTextures(); terrainTick = terrain.buildMesh(G.scene); await go(['Penteando capivara…', 'Brushing capybaras…']); water.build(G.scene); flora.build(G.scene); await go(); props.build(); for (const g of G.scene.userData.fallRocks) { const m = new T.Mesh(g, flora.matSolid); (G.scene.userData.rochas ||= []).push(m); props.longe(m); }; props.buildMist(); await go(['Acordando os sapos…', 'Waking the toads…']); grass.build(G.scene); fx.build(G.scene); shadow.build(); player.build(); await go(); ui.init(); critters.build(); collect.placeClothes(); await go();
  if (P.has('seed')) { let s = +P.get('seed') || 1; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  await go(['Contando estrelas…', 'Counting stars…']); if (DEV) await import('./dev.js'); 
  // atrás do título mora a família salva
  const cont = load(); enter(cont); player.place(6, 48, Math.PI); pl.capy.root.visible = true; frame(1 / 60, true); await go(); if (!P.has('noded')) { dedic = await ded.run(); G.mode = 'ded'; pl.capy.root.visible = false; } await gfx.aquece(); await figs.aquece().catch(() => { }); await go(); if (!P.has('q')) { if (dedic) dedic.ensaio(true); { const l0 = Q.level; await gfx.mede(opts.q < 0); if (l0 > 1 && Q.level < 2) await gfx.aquece(); } dedic?.ensaio(false); } await go(); last = performance.now(); requestAnimationFrame(loop); const b = document.getElementById('boot'); b.style.opacity = 0; setTimeout(() => b.remove(), 600); if (!dedic) toTitle(); emit('pronto'); window.ready = 1;
  if (!DEV && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
}
const wk = () => { wake(); }; for (const e of ['pointerdown', 'keydown', 'pointerup', 'touchend']) addEventListener(e, wk, { capture: true }); on('tecla', wk);
let entered = false; function enter(cont) { // põe o mundo de pé a partir do que está salvo
  clock.day = S.day || 1; clock.h = cont ? S.h : 6.6; if (cont) weather.lock = null; npc.build(); story.applyWorld(false); projects.restore(); vida.restore(); play.restoreWorld(); story.canteiros(); if (S.wearing) wear(pl.capy, S.wearing); if (S.pos) player.place(S.pos[0], S.pos[1], S.pos[2]); else player.place(9.2, 51.5, 2.64); play.restoreLine(); placeWhale(); daily.check(); entered = true;
}
function toTitle() { G.mode = 'titulo'; pl.capy.root.visible = true; clock.run = false; clock.h = clock.h > 5.5 && clock.h < 8.5 ? clock.h : 6.7; weather.lock = 'sol'; music.setTrack('titulo'); if (P.has('play')) return start(P.get('play') !== 'new'); titleSet(); title(start); }
function titleSet() { // a família de verdade na margem: quem está no desfile, ou quem mora no lago
  const l = parade.line, sp = titleSpots(5); player.place(sp[0].x, sp[0].z, sp[0].yaw); pl.pose = 'sit'; const put = (m, q) => { m.x = q.x; m.z = q.z; m.yaw = q.yaw; m.y = groundY(m.x, m.z, 1e3); };
  if (l.length) { parade.stand.v = l.map((m, i) => sp[i + 1] || { x: sp[0].x + 40, z: sp[0].z + i, yaw: 0 }); l.forEach((m, i) => put(m, parade.stand.v[i])); }
  else { resid.update(1, 0); resid.update(1, 0); resid.res.slice(0, 4).forEach((m, i) => { put(m, sp[i + 1]); m.st = 'senta'; m.tgt = null; m.at = 1e9; }); }
}
async function start(cont) {
  if (!cont && (has() || Object.keys(S.fam).length || S.stat.tempo)) { const o = P; setS(fresh()); sessionStorage.setItem('capy3.novo', '1'); location.href = location.pathname + '?noded&play=new' + (DEV ? '&dev' : '') + (P.has('q') ? '&q=' + P.get('q') : ''); return; }
  music.setTrack(null); await ui.fade(true, 700); G.mode = 'jogo'; weather.lock = null; clock.run = true; clock.h = cont ? S.h : 6.6; if (S.pos) player.place(S.pos[0], S.pos[1], S.pos[2]); else player.place(9.2, 51.5, 2.64); parade.stand.v = null; pl.pose = null; play.gather(); cam.snap(pl.pos, pl.yaw + Math.PI + .25); resid.clear(); ui.fam(true); ui.show(true); ui.fruits({ t: 4 }); G.t = 0; pl.lock = 0; pl.idle = 0; pl.auto = null; if (P.has('play')) history.replaceState(null, '', location.pathname + (DEV ? '?dev' : '')); await new Promise(r => setTimeout(r, 200));
  if (!cont && !S.flags.oi) { pl.capy.pose = 'sleep'; ui.fade(false, 1600); const old = oldFamily(); if (old?.babies.length) await new Promise(r => ui.confirm(L(['A família de antes', 'Your old family']), L([`Encontramos ${old.babies.length} capivara${old.babies.length > 1 ? 's' : ''} do jogo anterior: ${old.babies.slice(0, 5).map(b => b.name).join(', ')}${old.babies.length > 5 ? '…' : ''}. Quer que voltem para casa quando o lago encher? O jogo antigo fica como está.`, `We found ${old.babies.length} capybara${old.babies.length > 1 ? 's' : ''} from the previous game: ${old.babies.slice(0, 5).map(b => b.name).join(', ')}${old.babies.length > 5 ? '…' : ''}. Should they come home when the lake fills? The old game stays untouched.`]), L(['Quero todos!', 'Bring them all!']), L(['Agora não', 'Not now']), y => { S.old = y ? 1 : 0; r(); }, 'sol')); intro(); } else { ui.fade(false, 900); story.showStep(true); if (daily.mail()) after(2, () => ui.toast({ t: L(['Chegou carta', 'You’ve got mail']), sub: L(['Na caixa vermelha, perto da vó', 'In the red box, near Gran']), i: 'carta', cls: 'rosa' })); }
}
function intro() { cut.scene(async () => { const y = pl.pos.y; pl.pose = 'sleep'; cam.cam.shot = null; const a = pl.yaw; const af = G.camera.aspect < 1 ? 2 : 1; cam.shot({ from: cut.v3(pl.pos.x + 4.2 * af, y + 1.1 * af, pl.pos.z + .6 * af), to: cut.v3(pl.pos.x + 5.8 * af, y + 2 * af, pl.pos.z + 1.6 * af), look: cut.v3(pl.pos.x + Math.sin(a) * .5, y + .6, pl.pos.z + Math.cos(a) * .5), t: 7, fov: 42, hold: true }); await cut.wait(2.6); pl.pose = 'sit'; pl.capy.play('yawn'); await cut.wait(1.8); pl.pose = null; pl.capy.play('shake'); sfx('sacode'); await cut.wait(1.2); // termina atrás dela, com a vó e o lago seco à frente
  const c = npc.npcs.capitu, w = Math.atan2(c.x - pl.pos.x, c.z - pl.pos.z), port = G.camera.aspect < 1, r = port ? 8.6 : 7.4, bk = w + Math.PI + .55; pl.yaw = w; cam.endShots(); cam.cam.tgt.set(pl.pos.x, y + .8, pl.pos.z); cam.shot({ from: cut.v3(pl.pos.x + Math.sin(bk) * r, y + 3.1, pl.pos.z + Math.cos(bk) * r), look: cut.v3((pl.pos.x * 1.1 + c.x * .9) / 2, y + 1.1, (pl.pos.z * 1.1 + c.z * .9) / 2), t: 3, blend: 1.8, hold: true }); c.capy.play('wave'); await cut.wait(2.3); }).then(() => { hint('mover', 1); story.showStep(true); }); }
beforeSave(s => { if (G.mode !== 'jogo') return; s.day = clock.day; s.h = clock.h; if (!cut.busy() && !pl.ride && pl.pos.z < 425) s.pos = [+pl.pos.x.toFixed(1), +pl.pos.z.toFixed(1), +pl.yaw.toFixed(2)]; });
const keep = () => { if (G.mode === 'jogo') save(true); }; addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) { keep(); } else { last = performance.now(); } }); on('semespaco', () => ui.toast({ t: L(['O navegador não deixou salvar. Baixe o arquivo em Salvamento.', 'The browser wouldn’t save. Download the file under Save data.']), i: 'x', cls: 'rosa', d: 7 }));
function buttons() {
  if (enf.keys()) { ui.action(null); return; }
  if (took('pause')) return menus.pause(); if (took('map')) { ui.objShow(); return menus.mapa(); } if (took('album')) return menus.album(); if (took('photo')) return photo.photo(); const free = !cut.busy() && pl.lock <= 0; const b = free ? interact.update() : null; interact.best !== b && 0; ui.action(b); if (took('sing') && free) { play.sing(); } if (took('act') && free) { if (b) b.do === 'cantar' ? play.sing() : b.do(); else if (pl.speed < .5) story.showStep(true); }
}
on('retrato', photo.photo); on('obras', () => menus.obras()); on('vestir', () => wardrobe());
let tagT = 0; const TAGS = []; function tags() { ui.tagBegin(); if (G.mode === 'jogo' && !photo.active() && !menusOpen()) { TAGS.length = 0; for (const m of resid.res) { if (m.lab > 0) m.lab -= G.dt; m.dT = m.lab > 0 ? -m.lab : dist2(m.x, m.z, pl.pos.x, pl.pos.z); if (m.dT < 11 && !cut.busy() || m.lab > 0) TAGS.push(m); } TAGS.sort((a, b) => a.dT - b.dT); for (const m of TAGS.slice(0, 7)) { const d = m.dT; ui.tag(m.x, m.y + (m.sw ? 1.05 : 1.35), m.z, bb.nameOf(m.id), m.lab > 0 ? 1 : clamp((11 - d) / 3), wishes.canGrant(m.id) ? ' <b>♥</b>' : ''); } enf.signs(ui.tag); if (!cut.busy()) for (const m of parade.line) if (m.t < 5) ui.tag(m.x, m.y + 1.35, m.z, bb.nameOf(m.b.id), clamp(5 - m.t)); for (const f of play.extraTags) f(); } ui.tagEnd(); { const m = G.mode === 'jogo' && !cut.busy() && !photo.active() && !menusOpen() && S.segue; ui.rumo(m || null, m ? Math.max(terrain.height(m.x, m.z), terrain.water(m.x, m.z)) + 3.4 : 0, m ? marcas.corDe(m)[0] : ''); } const at = G.mode === 'jogo' && !cut.busy() && !photo.active() && !menusOpen() && Object.keys(S.fam).length < 3 ? story.step()?.p : null; ui.alvo(at && dist2(at.x, at.z, pl.pos.x, pl.pos.z) > 3 ? at : null, at ? groundY(at.x, at.z, 1e3) + 2.3 : 0); }
const menusOpen = () => !!ui.top() && !ui.top().o.bare;
const RT = ['campina', 'mata', 'cerrado', 'pantanal', 'serra', 'lencois', 'farol'];
function sound(dt) {
  if ((regT -= dt) < 0) { regT = .5; const p = pl.pos, r = terrain.biome(p.x, p.z), dl = Math.hypot(p.x, p.z), fm = Object.keys(S.fam).length; const M = music.M; if (G.mode === 'jogo' && !cut.busy()) { const tr = dl < 62 && fm ? 'casa' : p.z > 425 || dist2(p.x, p.z, 96, 366) < 40 ? 'farol' : RT[r] || 'campina'; music.setTrack(S.springs.length === 0 && !fm && G.t < 30 ? 'campina' : tr); } M.parade = parade.line.length; M.fam = fm; M.night = U.uNight.value; M.tInt = G.mode !== 'jogo' ? 1 : clamp(.35 + pl.speed * .07 + parade.line.length * .1 + (dl < 60 ? fm * .04 : 0));
    let aq = 0; for (let a = 0; a < 6.2; a += .785) for (const q of [5, 14]) if (terrain.water(p.x + Math.cos(a) * q, p.z + Math.sin(a) * q) > terrain.height(p.x + Math.cos(a) * q, p.z + Math.sin(a) * q)) aq += q === 5 ? .1 : .05; for (const f of water.FALLS || []) if (dist2(f.x, f.z, p.x, p.z) < 40) aq += .8 * (1 - dist2(f.x, f.z, p.x, p.z) / 40); ambT.agua = clamp(aq); ambT.mar = clamp((p.z - 290) / 70); ambT.vento = clamp(.2 + p.y * .02 + weather.wind * .4 + (pl.glide ? .6 : 0)); ambT.chuva = weather.rain; ambT.noite = U.uNight.value; ambT.bio = r; }
  music.update(dt); ambience(dt);
}
let bod = []; const others = () => { bod.length = 0; for (const m of resid.res) if (!m.noP) bod.push(m); for (const w of bb.wild) if (!w.busy && !w.float && w.k !== 'moita' && w.k !== 'tronco') bod.push(w.m); for (const o of npc.list) if (!o.hide && !o.ride && !o.noP) bod.push(o); return bod; };
// cada sistema anda por si: se um tropeçar, o resto do jogo segue desenhando e tocando
const caiu = {}; function segura(n, f, a, b) { try { return f(a, b); } catch (e) { const k = n + e.message; if (!(caiu[k] = (caiu[k] || 0) + 1, caiu[k] > 1)) console.error(n, e); } }
const PARTES = [['agenda', tickJobs], ['cena', cut.tick], ['historia', story.update], ['mae', player.update], ['fila', parade.update], ['filhotes', bb.update], ['moradores', resid.update], ['vizinhos', npc.update], ['bichos', critters.update], ['coleta', collect.update], ['obras', projects.update], ['desejos', wishes.update], ['brincar', play.update], ['vida', vida.update], ['marcas', marcas.update]];
export function sim(dt) {
  G.dt = dt; G.t += dt; U.uTime.value += dt; S.stat.tempo += dt; const b = music.beat(); parade.roda.cena = cut.busy();
  for (const [n, f] of PARTES) segura(n, f, dt, b);
  parade.separate(others()); for (const m of parade.line) parade.sync(m, dt); if (!pl.ride) pl.capy.root.position.copy(pl.pos);
}
function fila() { const l = parade.line, c = cam.cam, n = Math.min(l.length, 8); c.fila = l.length; c.gente.length = 0; c.gente.push(...npc.list, ...bb.wild); let x = 0, z = 0, k = 0; for (let i = 0; i < n; i++) { const m = l[i]; if (Math.hypot(m.x - pl.pos.x, m.z - pl.pos.z) > 16) continue; x += m.x; z += m.z; k++; } if (k) { c.cx = x / k; c.cz = z / k; } else { c.cx = pl.pos.x; c.cz = pl.pos.z; } }
function frame(dt, first) {
  input.poll(dt); globalThis.__auto?.(); const paused = G.mode === 'jogo' && menusOpen(); G.paused = paused;
  if (G.mode === 'ded') { G.dt = dt; G.t += dt; U.uTime.value += dt; tickJobs(dt); if (dedic.tick(dt)) { dedic.end(); dedic = null; toTitle(); } F.copy(U.uFocus.value); }
  else if (G.mode === 'titulo' || first) { G.dt = dt; G.t += dt; U.uTime.value += dt; tickJobs(dt); const b = music.beat(); pl.lock = 9; pl.idle = 12; player.update(dt); parade.update(dt, b); resid.update(dt, b); npc.update(dt, b); critters.update(dt); projects.update(dt); enf.update(dt); parade.separate(others()); for (const m of parade.line) parade.sync(m, dt); if (G.mode === 'titulo') titleCam(dt); F.set(U.uFocus.value.x, 7, U.uFocus.value.z); }
  else if (!paused) { let left = dt; while (left > 1e-4) { const s = Math.min(left, 1 / 30); sim(s); left -= s; } segura('botoes', buttons); segura('foto', photo.tick, dt); fila(); cam.update(dt, pl); F.copy(cam.cam.shot ? cam.cam.shot.cur || pl.pos : pl.pos); if (story.mistAt.v) F.copy(story.mistAt.v); tags(); if ((saveT -= dt) < 0) { saveT = 30; if (!cut.busy()) save(true); } } else { ui.action(null); tags(); }
  if (!paused || first) { sky.update(dt, F, first); rain.update(dt, F); terrainTick(G.camera.position.x, G.camera.position.z); water.longe(G.camera.position.x, G.camera.position.z); grass.regiao(terrain.biome(pl.pos.x, pl.pos.z), G.dt); flora.refresh(U.uFocus.value.x, U.uFocus.value.z, G.camera); props.update(dt, S.springs); const k = pl.pos; if (story.mistAt.v) { const s = k.clone(); k.copy(story.mistAt.v); props.updateMist(dt); k.copy(s); } else props.updateMist(dt); fx.update(dt); shadow.update(); } segura('tela', ui.update, dt); segura('som', sound, dt); if (G.mode === 'jogo' && !paused) segura('mapa', menus.pintaMapa, 1.5);
  if (!paused || G.dirty) { G.dirty = false; const off = estorvo(); gfx.render(); for (const r of off) r.visible = true; off.length = 0; }
}
// cinema: ninguém passa na frente da lente. Some só na hora de desenhar.
const sumiu = []; function estorvo() { const s = cam.cam.shot; if (!s?.cur || G.mode !== 'jogo') return sumiu; const c = G.camera.position, t = s.cur, qx = t.x - c.x, qz = t.z - c.z, q = Math.hypot(qx, qz) || 1; const ver = (r, x, y, z, w) => { if (!r?.visible) return; const dx = x - c.x, dz = z - c.z, k = (dx * qx + dz * qz) / q, l = Math.abs(dx * qz - dz * qx) / q; if (Math.hypot(dx, dz) < 1.5 + w || k > 0 && k < q * .5 && l < .55 + w * .5 && Math.abs(c.y - y - 1) < 2.4) { r.visible = false; sumiu.push(r); } }; ver(pl.capy.root, pl.pos.x, pl.pos.y, pl.pos.z, .9); for (const m of parade.line) ver(m.capy.root, m.x, m.y, m.z, .5); for (const m of resid.res) ver(m.capy.root, m.x, m.y, m.z, .5); for (const o of npc.list) ver(o.capy ? o.capy.root : o.g, o.x, o.y, o.z, o.r); return sumiu; }
on('tela', () => { G.dirty = true; }); addEventListener('resize', () => { G.dirty = true; }); addEventListener('visibilitychange', () => { G.dirty = true; });
function loop(t) { requestAnimationFrame(loop); if (G.manual || gfx.cedo(t - last)) return; const dt = Math.min(.1, (t - last) / 1000 || .016); last = t; try { frame(dt); } catch (e) { console.error(e); if (++errs > 60) throw e; } gfx.adapt(dt, G.mode === 'ded'); } let errs = 0;
export const dev = { frame, start, toTitle, enter };
if (DEV) window.game = { saves: await import('./save.js'), G, U, Q, S: () => S, pl, clock, weather, setWeather: sky.setWeather, sim, frame, cam, parade, bb, resid, npc, story, projects, collect, play, wishes, daily, vida, enf, menus, ui, cut, critters, music, input, terrain, flora, props, gfx, emit, water, player, save, opts, wardrobe, photo, interact };
boot().catch(e => { console.error(e); txt.textContent = L(['Algo travou ao abrir. Recarregue a página.', 'Something went wrong. Please reload.']); });
