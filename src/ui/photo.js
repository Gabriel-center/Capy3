// Retrato de família: câmera solta, molduras de cordel, poses e o arquivo na mão.
import { G, U, Q } from '../env.js';
import { S } from '../save.js';
import { L } from '../i18n.js';
import * as ui from './ui.js';
import { icon } from './icons.js';
import { sfx } from '../audio/sfx.js';
import { pl } from '../actors/player.js';
import * as parade from '../actors/parade.js';
import * as resid from '../actors/residents.js';
import { cam, shot, endShots, floorAt } from '../camera.js';
import { v3, busy, claro } from '../game/cutscene.js';
import { I } from '../input.js';
import { block } from '../game/interact.js';
import { clamp, emit, on, dist2, pick } from '../util.js';
import * as gfx from '../gfx.js';
import { clock } from '../world/sky.js';
import * as fx from '../fx.js';
let P = null; export const active = () => !!P;
const POSE = [['Natural', 'Natural', null], ['Sentados', 'Sitting', 'sit'], ['Dançando', 'Dancing', 'dance'], ['Soneca', 'Napping', 'sleep']];
// enquadra a turma toda: o meio do grupo e o tamanho dele
const T0 = { x: 0, z: 0, r: 1 }; function turma() { const l = [[pl.pos.x, pl.pos.z]]; for (const m of parade.line) if (Math.hypot(m.x - pl.pos.x, m.z - pl.pos.z) < 11) l.push([m.x, m.z]); const m = i => (Math.min(...l.map(p => p[i])) + Math.max(...l.map(p => p[i]))) / 2; T0.x = m(0); T0.z = m(1); T0.r = Math.max(...l.map(p => Math.hypot(p[0] - T0.x, p[1] - T0.z))) + .6; }
export function photo() {
  if (P || busy() || pl.ride) return; const c = G.camera.position; turma(); P = { yaw: Math.atan2(c.x - pl.pos.x, c.z - pl.pos.z), pitch: .22, d: clamp((T0.r * 1.15 + 1.6) / (Math.tan(.39) * Math.min(1, G.camera.aspect * .92)), 6, 22), pose: 0, frame: true, look: true }; block.v++; pl.lock = 1e9; pl.vx = pl.vz = 0; ui.show(false); clock.run = false; I.lookX = I.lookY = 0; if (Math.abs(((P.yaw - pl.yaw) % 6.283 + 9.42) % 6.283 - 3.14) > 1.5) P.yaw = pl.yaw + .5; P.yaw = claro({ x: T0.x, y: pl.pos.y, z: T0.z }, P.d, 2.4, P.yaw);
  shot({ from: () => { const a = P.yaw, q = Math.cos(P.pitch); const x = T0.x + Math.sin(a) * P.d * q, z = T0.z + Math.cos(a) * P.d * q; return v3(x, Math.max(pl.pos.y + 1 + Math.sin(P.pitch) * P.d, floorAt(x, z) + .35), z); }, look: () => v3(T0.x, pl.pos.y + .9 - (G.camera.aspect < 1 ? P.d * .05 : 0), T0.z), t: 1e6, fov: 45, blend: .6, hold: true, free: true });
  const s = ui.open({ bare: 1, body(p, s) { const q = ui.$(`<div id="quadro" class="${P.frame ? '' : 'sem'}"><div class="bar"></div></div>`, p), b = q.querySelector('.bar'); if (!P.frame) q.style.setProperty('--m', 'none'); ui.op(b, 'volta', L(['Sair', 'Exit']), () => s.close(), ''); ui.op(b, 'foto', L(['Clique', 'Snap']), snap, 'rosa', 'data-first data-k="clic"'); ui.op(b, 'capi', L(POSE[P.pose]), () => { P.pose = (P.pose + 1) % 4; pose(); s.redraw(); }, 'sol', 'data-k="pose"'); ui.op(b, 'moldura', L(P.frame ? ['Com moldura', 'Framed'] : ['Sem moldura', 'No frame']), () => { P.frame = !P.frame; s.redraw(); }, 'ceu', 'data-k="mold"'); }, onClose: end, nav(n) { if (n === 'up') { P.d = clamp(P.d - .5, 2.4, 26); return true; } if (n === 'down') { P.d = clamp(P.d + .5, 2.4, 26); return true; } if (n === 'prev') { P.yaw -= .22; return true; } if (n === 'next') { P.yaw += .22; return true; } } }); s.el.style.pointerEvents = 'none';
  const cv = document.getElementById('c'); let id = null, x = 0, y = 0, z0 = I.zoom || 1; P.dn = e => { id = e.pointerId; x = e.clientX; y = e.clientY; }; P.mv = e => { if (e.pointerId !== id) return; P.yaw -= (e.clientX - x) * .006; P.pitch = clamp(P.pitch + (e.clientY - y) * .005, -.18, 1.3); x = e.clientX; y = e.clientY; }; P.up = () => id = null; P.wh = e => { P.d = clamp(P.d * Math.exp(e.deltaY * .001), 2.4, 26); }; cv.addEventListener('pointerdown', P.dn); addEventListener('pointermove', P.mv); addEventListener('pointerup', P.up); cv.addEventListener('wheel', P.wh, { passive: true }); P.cv = cv; pose(); pl.capy.lookY = 0;
}
function pose() { const k = POSE[P.pose][2]; pl.pose = k; for (const m of parade.line) m.pose = k; for (const m of [...parade.line, pl]) m.capy.feel('feliz', 60); }
export function tick(dt) { if (!P) return; if (P.pose === 0) pl.idle = 1; const a = P.yaw; for (const m of parade.line) { m.yaw = m.yaw; } pl.yaw += 0; }
function end() { const q = P; P = null; block.v = Math.max(0, block.v - 1); pl.lock = .2; pl.pose = null; for (const m of parade.line) { m.pose = null; m.capy.feel('ok', .1); } pl.capy.feel('ok', .1); endShots(pl); cam.yaw = q.yaw; cam.pitch = clamp(q.pitch, .1, .8); clock.run = true; ui.show(true); q.cv.removeEventListener('pointerdown', q.dn); removeEventListener('pointermove', q.mv); removeEventListener('pointerup', q.up); q.cv.removeEventListener('wheel', q.wh); }
function snap() {
  ui.flash(); sfx('foto'); gfx.render(); const src = G.renderer.domElement, w = src.width, h = src.height, c = document.createElement('canvas'), m = P.frame ? Math.round(Math.min(w, h) * .035) : 0, b = P.frame ? Math.round(Math.min(w, h) * .13) : 0; c.width = w + m * 2; c.height = h + m + b; const x = c.getContext('2d'); if (m) { x.fillStyle = '#fdf0d2'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(src, m, m); if (m) { x.strokeStyle = '#24160f'; x.lineWidth = m * .16; x.strokeRect(m, m, w, h); x.fillStyle = '#24160f'; x.textBaseline = 'middle'; x.font = `900 ${b * .42}px "Londrina Solid"`; x.textAlign = 'left'; x.fillText(S.names[1] || 'Santuário das Capivaras', m * 1.3, h + m + b * .5, w * .62); x.font = `400 ${b * .3}px "Londrina Solid"`; x.textAlign = 'right'; x.fillText(`${L(['dia', 'day'])} ${clock.day} · ${new Date().toLocaleDateString(L(['pt-BR', 'en-GB']))}`, c.width - m * 1.3, h + m + b * .52, w * .36); }
  // a foto sai da máquina: aparece revelada no meio da tela e desce para o bolso
  const mini = document.createElement('canvas'), mk = Math.min(1, 520 / Math.max(c.width, c.height)); mini.width = c.width * mk; mini.height = c.height * mk; mini.getContext('2d').drawImage(c, 0, 0, mini.width, mini.height); document.querySelector('.polar')?.remove(); const po = ui.$(`<div class="polar" role="status"><span>${L(['Retrato guardado', 'Photo saved'])}</span></div>`, document.body); po.prepend(mini); setTimeout(() => po.remove(), 2600);
  c.toBlob(async bl => { const f = new File([bl], 'capivaras.png', { type: 'image/png' }); if (I.device === 'touch' && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } } const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'capivaras.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); }); S.stat.fotos = (S.stat.fotos || 0) + 1; emit('clique');
}
