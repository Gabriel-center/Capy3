// Uma só linguagem para toque, teclado, mouse e controle: mover, pular, ação, câmera e menus.
import { clamp, emit } from './util.js';
import { G } from './env.js';
export const I = { x: 0, y: 0, m: 0, jump: false, jumpHeld: false, act: false, lookX: 0, lookY: 0, device: 'kb', walk: false };
export const opt = { sens: 1, inv: false, vib: true };
const key = {}, hit = {}; let stickId = null, sx = 0, sy = 0, vx = 0, vy = 0, camId = null, cx = 0, cy = 0, el, knob, base, canvas; const padPrev = {};
const setDev = d => { if (I.device !== d) { I.device = d; document.body.dataset.dev = d; emit('dispositivo', d); } };
export const press = n => { hit[n] = true; };
export const took = n => { const v = hit[n]; hit[n] = false; return !!v; };
export const clearHits = () => { for (const k in hit) hit[k] = false; };
export function buzz(ms = 20, a = .3) { if (!opt.vib) return; if (I.device === 'touch') navigator.vibrate?.(ms); else if (I.device === 'pad') for (const p of navigator.getGamepads?.() || []) p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms * 4, strongMagnitude: a, weakMagnitude: a }).catch(() => {}); }
export let menu = null; export const setMenu = f => { menu = f; };        // quando há menu aberto, as teclas vão para ele
const NAV = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'ok', Space: 'ok', KeyE: 'ok', Escape: 'back', Backspace: 'back', KeyQ: 'prev', Tab: 'next', KeyR: 'next' };
export function init(c) {
  canvas = c; el = document.getElementById('stick'); base = el.querySelector('.base'); knob = el.querySelector('.knob'); document.body.dataset.dev = I.device; if (matchMedia('(pointer:coarse)').matches) setDev('touch');
  addEventListener('keydown', e => {
    const inText = e.target.matches?.('input,textarea'); if (inText) { if (e.code === 'Escape') { e.target.blur(); menu?.('back'); } else if (e.code === 'Enter') menu?.('okText'); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return; setDev('kb'); if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (menu) { const n = NAV[e.code]; if (n && !(e.repeat && (n === 'ok' || n === 'back'))) { e.preventDefault(); menu(n); } return; }
    if (e.repeat) return; key[e.code] = true;
    if (e.code === 'Space') hit.jump = true; if (e.code === 'KeyE' || e.code === 'Enter') hit.act = true; if (e.code === 'KeyF') hit.sing = true; if (e.code === 'Escape' || e.code === 'KeyP') hit.pause = true; if (e.code === 'KeyM') hit.map = true; if (e.code === 'KeyC' || e.code === 'Tab') hit.album = true; if (e.code === 'KeyV') hit.photo = true; if (e.code === 'KeyR') hit.recenter = true; emit('tecla');
  });
  addEventListener('keyup', e => { key[e.code] = false; });
  const off = () => { for (const k in key) key[k] = false; endStick(); camId = null; }; addEventListener('blur', off); document.addEventListener('visibilitychange', off);
  c.addEventListener('pointerdown', e => {
    e.preventDefault(); emit('toque'); c.setPointerCapture?.(e.pointerId);
    if (e.pointerType === 'mouse') { setDev('kb'); camId = e.pointerId; cx = e.clientX; cy = e.clientY; if (e.button === 0) { I.mdown = performance.now(); I.mx = e.clientX; I.my = e.clientY; } return; }
    setDev('touch'); if (stickId === null && e.clientX < innerWidth * .62) { stickId = e.pointerId; sx = e.clientX; sy = e.clientY; vx = vy = 0; el.classList.add('on'); base.style.transform = `translate(${sx}px,${sy}px)`; knob.style.transform = `translate(${sx}px,${sy}px)`; }
    else if (camId === null) { camId = e.pointerId; cx = e.clientX; cy = e.clientY; }
  });
  addEventListener('pointermove', e => {
    if (e.pointerId === stickId) { const R = 56; let dx = e.clientX - sx, dy = e.clientY - sy, d = Math.hypot(dx, dy); if (d > R * 1.5) { sx += dx * (1 - R * 1.5 / d); sy += dy * (1 - R * 1.5 / d); base.style.transform = `translate(${sx}px,${sy}px)`; dx = e.clientX - sx; dy = e.clientY - sy; d = Math.hypot(dx, dy); } const q = Math.min(1, d / R); vx = d ? dx / d * q : 0; vy = d ? dy / d * q : 0; knob.style.transform = `translate(${sx + vx * R}px,${sy + vy * R}px)`; }
    else if (e.pointerId === camId) { const k = e.pointerType === 'mouse' ? .0052 : .0078; I.lookX += (e.clientX - cx) * k * opt.sens; I.lookY += (e.clientY - cy) * k * .8 * opt.sens * (opt.inv ? -1 : 1); cx = e.clientX; cy = e.clientY; }
  });
  const up = e => { if (e.pointerId === stickId) endStick(); if (e.pointerId === camId) { camId = null; if (e.pointerType === 'mouse' && e.button === 0 && performance.now() - I.mdown < 260 && Math.hypot(e.clientX - I.mx, e.clientY - I.my) < 6 && !menu) hit.act = true; } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up); c.addEventListener('lostpointercapture', up);
  c.addEventListener('wheel', e => { I.zoom = clamp((I.zoom || 1) + e.deltaY * .0008, .65, 1.6); }, { passive: true }); c.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('gamepadconnected', () => setDev('pad'));
}
function endStick() { stickId = null; vx = vy = 0; el.classList.remove('on'); }
export function bindBtn(b, name) { b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); setDev(e.pointerType === 'mouse' ? 'kb' : 'touch'); hit[name] = true; if (name === 'jump') I.btnJump = true; b.classList.add('down'); emit('toque'); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { if (name === 'jump') I.btnJump = false; b.classList.remove('down'); }); }
let rep = 0;
export function poll(dt) {
  let x = 0, y = 0; if (key.KeyA || key.ArrowLeft) x--; if (key.KeyD || key.ArrowRight) x++; if (key.KeyW || key.ArrowUp) y--; if (key.KeyS || key.ArrowDown) y++; const kl = Math.hypot(x, y); if (kl) { x /= kl; y /= kl; if (key.ShiftLeft || key.ShiftRight) { x *= .42; y *= .42; } }
  if (stickId !== null) { x = vx; y = vy; /* polegar quase reto pra frente ou pra trás conta como reto */ const an = Math.atan2(x, Math.abs(y)), aa = Math.abs(an); if (aa < .5) { const k = aa < .14 ? 0 : (aa - .14) / .36 * .5 * Math.sign(an), l = Math.hypot(x, y); x = Math.sin(k) * l; y = Math.cos(k) * l * Math.sign(y); } } let jh = !!key.Space || !!I.btnJump;
  for (const p of navigator.getGamepads?.() || []) {
    if (!p || !p.connected) continue; const a = p.axes, b = p.buttons, dz = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, px = dz(a[0] || 0), py = dz(a[1] || 0), rx = dz(a[2] || 0), ry = dz(a[3] || 0), dn = i => !!b[i]?.pressed;
    if (px || py || rx || ry || b.some(q => q.pressed)) setDev('pad'); const ed = i => { const v = dn(i), w = padPrev[i]; padPrev[i] = v; return v && !w; };
    const E = Array.from({ length: 17 }, (_, i) => ed(i));
    if (menu) {
      const dir = dn(12) || py < -.5 ? 'up' : dn(13) || py > .5 ? 'down' : dn(14) || px < -.5 ? 'left' : dn(15) || px > .5 ? 'right' : null; rep -= dt; if (dir) { if (rep <= 0 || dir !== I.lastDir) { menu(dir); rep = dir !== I.lastDir ? .34 : .11; } } else rep = 0; I.lastDir = dir;
      if (Math.abs(ry) > .1) emit('rolar', ry * 900 * dt); if (rx || ry) emit('arrasta', rx * 620 * dt, ry * 620 * dt); if (E[2]) emit('botaoX'); const f = menu; if (E[0]) f('ok'); else if (E[1]) f('back'); else if (E[4]) f('prev'); else if (E[5]) f('next'); else if (E[9]) f('back'); continue;
    }
    if (px || py) { x = px; y = py; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } } I.lookX += rx * dt * 2.7 * opt.sens; I.lookY += ry * dt * 1.7 * opt.sens * (opt.inv ? -1 : 1);
    if (E[0]) hit.jump = true; if (dn(0)) jh = true; if (E[2]) hit.act = true; if (E[3] || E[1]) hit.sing = true; if (E[9]) hit.pause = true; if (E[8]) hit.map = true; if (E[12]) hit.album = true; if (E[13]) hit.photo = true; if (E[11]) hit.recenter = true; if (E.some(Boolean)) emit('tecla');
  }
  if (menu) { x = y = 0; jh = false; } I.x = x; I.y = y; I.m = Math.min(1, Math.hypot(x, y)); I.jumpHeld = jh; I.dragging = camId !== null || Math.abs(I.lookX) > .001;
}
// rótulos dos botões conforme o aparelho em uso
export const LABEL = { act: { kb: 'E', pad: 'X', touch: '' }, jump: { kb: 'Espaço', pad: 'A', touch: '' }, sing: { kb: 'F', pad: 'Y', touch: '' }, map: { kb: 'M', pad: '⧉', touch: '' }, album: { kb: 'C', pad: '↑', touch: '' }, pause: { kb: 'Esc', pad: '☰', touch: '' } };
