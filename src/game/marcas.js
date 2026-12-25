// Marcas do mapa: a mãe finca uma bandeirinha onde quiser e uma luz no céu mostra o caminho até lá.
import * as T from '../../vendor/three.js';
import { G, U } from '../env.js';
import { S, save } from '../save.js';
import { L } from '../i18n.js';
import { cyl, sph, join, paint } from '../geo.js';
import { matSolid } from '../world/flora.js';
import { height, water } from '../world/terrain.js';
import { pl } from '../actors/player.js';
import * as cut from './cutscene.js';
import * as fx from '../fx.js';
import * as ui from '../ui/ui.js';
import { sfx } from '../audio/sfx.js';
import { dist2, damp } from '../util.js';
export const CORES = [['#e8503a', ['vermelha', 'red']], ['#2f8fd0', ['azul', 'blue']], ['#f2a51e', ['amarela', 'yellow']], ['#9a5fd0', ['roxa', 'purple']], ['#3fa552', ['verde', 'green']], ['#f0709c', ['rosa', 'pink']], ['#f4f0e4', ['branca', 'white']], ['#4a3428', ['marrom', 'brown']]];
export const lista = () => S.marcas ||= [];
export const corDe = m => CORES[m?.c ?? 2] || CORES[2]; export const nomeDe = m => m.n || L([`Marca ${corDe(m)[1][0]}`, `${corDe(m)[1][1][0].toUpperCase()}${corDe(m)[1][1].slice(1)} marker`]);
export const seguindo = m => !!S.segue && Math.abs(S.segue.x - m.x) < .5 && Math.abs(S.segue.z - m.z) < .5;
export function marcar(x, z) { const l = lista(); if (l.length >= CORES.length) return null; const m = { x: +x.toFixed(1), z: +z.toFixed(1), c: CORES.findIndex((_, i) => !l.some(q => q.c === i)) }; l.push(m); if (dist2(x, z, pl.pos.x, pl.pos.z) > 9) seguir(m); else save(true); monta(); return m; }
export function tirar(m) { const l = lista(), i = l.indexOf(m); if (i >= 0) l.splice(i, 1); if (seguindo(m)) S.segue = null; monta(); save(true); }
export function seguir(m) { S.segue = m ? { x: m.x, z: m.z, c: m.c, n: m.n } : null; save(true); }
const chao = (x, z) => Math.max(height(x, z), water(x, z)); const paus = []; let luz = null, op = 0, chave = '';
// uma bandeirinha fincada para cada marca
function monta() {
  chave = JSON.stringify(lista()); for (const p of paus.splice(0)) { G.scene.remove(p); p.geometry.dispose(); }
  for (const m of lista()) { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(.95, -.3); s.lineTo(0, -.62); const a = new T.ShapeGeometry(s), b = a.clone().rotateY(Math.PI).translate(0, 0, -.01); b.scale(-1, 1, 1); const ix = b.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } const c = +corDe(m)[0].replace('#', '0x'), g = join([cyl(.05, .07, 2.5, 0x6a4a34, 6).translate(0, 1.15, 0), sph(.1, 0xffd86a, 6, 5).translate(0, 2.45, 0), paint(a.translate(.04, 2.32, 0), c), paint(b.translate(.04, 2.32, 0), c)]); const o = new T.Mesh(g, matSolid); o.position.set(m.x, chao(m.x, m.z), m.z); o.rotation.y = .6 + m.c; o.castShadow = true; G.scene.add(o); paus.push(o); }
}
function facho() {
  const g = new T.CylinderGeometry(.55, .8, 70, 12, 1, true).translate(0, 35, 0); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { c: { value: new T.Color() }, o: { value: 0 }, t: U.uTime }, vertexShader: 'varying float y; varying vec3 n,v; uniform float t; void main(){ y=position.y/70.; vec4 p=modelMatrix*vec4(position,1.); float d=distance(p.xyz,cameraPosition); p.xz+=normal.xz*clamp(d*.006,0.,1.6); n=normalize(normal); v=normalize(cameraPosition-p.xyz); gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: 'varying float y; varying vec3 n,v; uniform vec3 c; uniform float o,t; void main(){ float e=abs(dot(normalize(n.xz),normalize(v.xz))); float a=e*e*(1.-y)*(.75+.25*sin(y*26.-t*2.2)); gl_FragColor=vec4(mix(c,vec3(1.),.35*e),a*o*.72); }' });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 95; G.scene.add(o); return o;
}
export function update(dt) {
  if (G.mode !== 'jogo') return; if (JSON.stringify(lista()) !== chave) monta();
  for (const p of paus) p.visible = dist2(p.position.x, p.position.z, pl.pos.x, pl.pos.z) < 130;
  const s = S.segue; if (s) { luz ||= facho(); luz.position.set(s.x, chao(s.x, s.z) - .3, s.z); luz.material.uniforms.c.value.set(corDe(s)[0]); const d = dist2(s.x, s.z, pl.pos.x, pl.pos.z);
    if (d < 4.5 && !cut.busy()) { S.segue = null; sfx('ok'); fx.burst('confete', { x: s.x, y: chao(s.x, s.z) + 1.6, z: s.z }, 16, { col: [0xffcf4a, 0xff9db8, 0x7fd0e8], v: 2.2, vy: 3, g: 4, s: .26, spin: 1 }); ui.toast({ t: L([`Chegou: ${nomeDe(s)}`, `You made it: ${nomeDe(s)}`]), i: 'marca', d: 2.6 }); save(true); } }
  if (luz) { const w = S.segue && !cut.busy() ? 1 : 0; op = damp(op, w, 3, dt); luz.material.uniforms.o.value = op; luz.visible = op > .01; }
}
