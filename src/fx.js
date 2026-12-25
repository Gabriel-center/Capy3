// Partículas com desenho próprio (coração, gota, folha, nota...), um só lote.
import * as T from '../vendor/three.js';
import { U, Q } from './env.js';
import { rand, clamp } from './util.js';
const S = 64, NAMES = ['coracao', 'gota', 'folha', 'nota', 'brilho', 'poeira', 'zzz', 'petala', 'bolha', 'estrela', 'exclama', 'nevoa', 'confete', 'vaga', 'anel', 'duvida'];
function atlas() {
  const c = document.createElement('canvas'); c.width = S * 8; c.height = S * 2; const x = c.getContext('2d'); x.lineJoin = x.lineCap = 'round';
  const at = (n, f) => { const i = NAMES.indexOf(n); x.save(); x.translate((i % 8) * S + S / 2, (i / 8 | 0) * S + S / 2); f(); x.restore(); }, ink = '#2a1b1b', stroke = (w = 4) => { x.strokeStyle = ink; x.lineWidth = w; x.stroke(); };
  at('coracao', () => { x.beginPath(); x.moveTo(0, 22); x.bezierCurveTo(-34, -2, -20, -28, 0, -10); x.bezierCurveTo(20, -28, 34, -2, 0, 22); x.fillStyle = '#fff'; x.fill(); stroke(); });
  at('gota', () => { x.beginPath(); x.moveTo(0, -24); x.bezierCurveTo(10, -6, 17, 2, 15, 11); x.arc(0, 9, 15, .1, Math.PI - .1); x.bezierCurveTo(-17, 2, -10, -6, 0, -24); x.fillStyle = '#fff'; x.fill(); });
  at('folha', () => { x.beginPath(); x.moveTo(-22, 10); x.quadraticCurveTo(-6, -24, 24, -12); x.quadraticCurveTo(12, 20, -22, 10); x.fillStyle = '#fff'; x.fill(); x.beginPath(); x.moveTo(-20, 9); x.lineTo(14, -7); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 3; x.stroke(); });
  at('nota', () => { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-7, 14, 11, 8, -.35, 0, 7); x.fill(); stroke(3); x.beginPath(); x.moveTo(3, 12); x.lineTo(3, -22); x.quadraticCurveTo(20, -16, 16, 0); x.lineWidth = 9; x.strokeStyle = ink; x.stroke(); x.lineWidth = 4.5; x.strokeStyle = '#fff'; x.stroke(); });
  at('brilho', () => { x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 5 : 27, a = i / 8 * 6.283; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); });
  at('poeira', () => { const g = x.createRadialGradient(0, 0, 2, 0, 0, 26); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(.6, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); });
  at('zzz', () => { x.beginPath(); x.moveTo(-13, -15); x.lineTo(13, -15); x.lineTo(-13, 15); x.lineTo(14, 15); x.lineWidth = 13; x.strokeStyle = ink; x.stroke(); x.lineWidth = 7; x.strokeStyle = '#fff'; x.stroke(); });
  at('petala', () => { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, 0, 20, 12, .5, 0, 7); x.fill(); });
  at('bolha', () => { x.beginPath(); x.arc(0, 0, 21, 0, 7); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 4; x.stroke(); x.beginPath(); x.arc(-7, -7, 5, 0, 7); x.fillStyle = '#fff'; x.fill(); });
  at('estrela', () => { x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 26, a = i / 10 * 6.283 - 1.57; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); stroke(); });
  const txt = (n, t) => at(n, () => { x.font = '900 54px "Londrina Solid",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 10; x.strokeStyle = ink; x.strokeText(t, 0, 3); x.fillStyle = '#fff'; x.fillText(t, 0, 3); }); txt('exclama', '!'); txt('duvida', '?');
  at('nevoa', () => { const g = x.createRadialGradient(0, 0, 0, 0, 0, 31); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); });
  at('confete', () => { x.fillStyle = '#fff'; x.fillRect(-12, -8, 24, 16); });
  at('vaga', () => { const g = x.createRadialGradient(0, 0, 1, 0, 0, 30); g.addColorStop(0, '#fff'); g.addColorStop(.18, 'rgba(255,255,255,.95)'); g.addColorStop(.3, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); });
  at('anel', () => { x.beginPath(); x.arc(0, 0, 26, 0, 7); x.strokeStyle = '#fff'; x.lineWidth = 6; x.stroke(); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
const MAX = 700, P = []; let geo, aP, aC, aM, n = 0;
export function build(scene) {
  geo = new T.InstancedBufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  aP = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); aC = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); aM = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); geo.setAttribute('aP', aP); geo.setAttribute('aC', aC); geo.setAttribute('aM', aM); geo.instanceCount = 0;
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, map: { value: atlas() } }, vertexShader: 'attribute vec4 aP,aC; attribute vec3 aM; varying vec2 vU; varying vec4 vC; varying float vF; void main(){ float c=cos(aM.y),s=sin(aM.y); vec2 q=mat2(c,s,-s,c)*position.xy*aP.w; vec4 mv; if(aM.z>.5) mv=viewMatrix*vec4(aP.xyz+vec3(q.x,0.,q.y),1.); else { mv=viewMatrix*vec4(aP.xyz,1.); mv.xy+=q; } vF=-mv.z; gl_Position=projectionMatrix*mv; vC=aC; vC.a*=smoothstep(.8,3.,vF); float i=aM.x; vU=(vec2(mod(i,8.),1.-floor(i/8.))+position.xy+.5)/vec2(8.,2.); }',
    fragmentShader: 'uniform sampler2D map; varying vec2 vU; varying vec4 vC; varying float vF; uniform float uFar; void main(){ vec4 t=texture2D(map,vU); gl_FragColor=vec4(t.rgb*vC.rgb,t.a*vC.a*(1.-smoothstep(uFar*.5,uFar*.9,vF))); if(gl_FragColor.a<.01) discard;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const me = new T.Mesh(geo, m); me.frustumCulled = false; me.renderOrder = 20; scene.add(me);
}
const col = new T.Color();
export function puff(kind, x, y, z, o = {}) {
  if (P.length >= MAX) return; const c = o.col ?? 0xffffff; col.set(Array.isArray(c) ? c[(Math.random() * c.length) | 0] : c);
  P.push({ i: NAMES.indexOf(kind), x, y, z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, g: o.g || 0, s: o.s || .4, s1: o.s1 ?? (o.s || .4), t: 0, d: o.d || 1, r: o.r ?? 0, vr: o.vr || 0, cr: col.r * (o.glow || 1), cg: col.g * (o.glow || 1), cb: col.b * (o.glow || 1), a: o.a ?? 1, drag: o.drag || 0, sway: o.sway || 0, flat: o.flat ? 1 : 0, inn: o.inn ?? .1, ph: rand(0, 6) });
}
export function burst(kind, p, count, o = {}) { const k = Q.level ? 1 : .6; for (let i = 0; i < count * k; i++) { const a = rand(0, 6.283), v = rand(.3, 1) * (o.v || 1.6), R = o.R || .2; puff(kind, p.x + Math.cos(a) * R * Math.random(), p.y + (o.up || .5) + rand(-.1, .1), p.z + Math.sin(a) * R * Math.random(), { d: rand(.7, 1.3), ...o, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (o.vy ?? 1.6) * rand(.6, 1.2), s: (o.s || .35) * rand(.7, 1.2), r: o.spin ? rand(0, 6) : rand(-.25, .25), vr: o.spin ? rand(-4, 4) : 0 }); } }
export const hearts = (p, n = 6, o) => burst('coracao', p, n, { col: [0xff5a78, 0xff8aa0, 0xffb84a], g: -.4, drag: 1.2, s: .34, d: 1.3, ...o });
export const splash = (p, n = 14, v = 2.4) => { burst('gota', p, n, { col: [0xffffff, 0xc4f0f4, 0x9fe0ea], v, vy: v * 1.5, g: 9, s: .2, d: .8, up: .1 }); ring(p, v * .9); };
export const ring = (p, s = 1.4, o) => puff('anel', p.x, p.y + .05, p.z, { flat: 1, s: .3, s1: s * 1.8, d: 1.1, a: .7, ...o });
export const dust = (p, n = 3, c = 0xe8dcc0) => burst('poeira', p, n, { col: c, v: .8, vy: .7, s: .45, d: .7, a: .45, up: .1, g: .5 });
export const spark = (p, n = 8, c = [0xffe07a, 0xffffff, 0xffb84a], o) => burst('brilho', p, n, { col: c, v: 1.8, vy: 2, g: 1, s: .3, spin: 1, d: .9, glow: 1.4, ...o });
export function update(dt) {
  let k = 0; const A = aP.array, C = aC.array, M = aM.array;
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t >= p.d) { P[i] = P[P.length - 1]; P.pop(); } }
  for (const p of P) { const q = p.t / p.d; p.vy -= p.g * dt; const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; p.vz *= f; p.x += p.vx * dt + (p.sway ? Math.sin(p.t * 2.4 + p.ph) * p.sway * dt : 0); p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.vr * dt;
    A[k * 4] = p.x; A[k * 4 + 1] = p.y; A[k * 4 + 2] = p.z; A[k * 4 + 3] = (p.s + (p.s1 - p.s) * q) * Math.min(1, p.t / Math.max(.001, p.inn)); C[k * 4] = p.cr; C[k * 4 + 1] = p.cg; C[k * 4 + 2] = p.cb; C[k * 4 + 3] = p.a * Math.min(1, (1 - q) * 3); M[k * 3] = p.i; M[k * 3 + 1] = p.r; M[k * 3 + 2] = p.flat; k++; }
  geo.instanceCount = k; for (const a of [aP, aC, aM]) { a.clearUpdateRanges(); a.addUpdateRange(0, k * a.itemSize); a.needsUpdate = k > 0; }
}
