// Chuva de verdade: riscos finos numa caixa que anda com a câmera, tudo na placa de vídeo. Os respingos são partículas.
import * as T from '../../vendor/three.js';
import { G, U, Q } from '../env.js';
import { weather } from './sky.js';
import { height, water } from './terrain.js';
import * as fx from '../fx.js';
import { rand } from '../util.js';
let me, geo; const N = [900, 1700, 2800], B = 14;
export function build(scene) {
  geo = new T.InstancedBufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(N[2] * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); geo.setAttribute('s', new T.InstancedBufferAttribute(a, 4));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...U, uB: { value: B } }, vertexShader: `attribute vec4 s; uniform float uTime,uWet,uWind,uB; uniform vec3 uCam; varying float a; void main(){
    vec3 v=vec3(1.2+uWind*3.2,-(17.+s.w*6.),.6+uWind); vec3 p=s.xyz*uB*2.+v*uTime; vec3 c=uCam; p=mod(p-c+uB,uB*2.)-uB; float r=length(p.xz); a=smoothstep(1.2,3.5,r)*(1.-smoothstep(uB*.6,uB,r))*step(s.w*.98,uWet)*mix(.55,1.,s.y); vec3 d=normalize(v), side=normalize(cross(d,normalize(p+vec3(0.,.001,0.)))); vec3 w=c+p+side*position.x*(.012+r*.0016)-d*position.y*(.8+s.w*.8); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `uniform vec3 uAmb,uSunCol; uniform float uWet; varying float a; void main(){ gl_FragColor=vec4(uAmb*.75+uSunCol*.25+.2,a*.62*uWet);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  me = new T.Mesh(geo, m); me.frustumCulled = false; me.renderOrder = 19; me.matrixAutoUpdate = false; me.visible = false; scene.add(me);
}
let q = 0; export function update(dt, focus) {
  const r = weather.rain; me.visible = r > .04 && G.mode !== 'ded'; if (!me.visible) return; geo.instanceCount = N[Q.level]; q += dt * r * [22, 42, 70][Q.level];
  while (q > 1) { q--; const a = rand(0, 6.283), d = Math.sqrt(Math.random()) * 15, x = focus.x + Math.cos(a) * d, z = focus.z + Math.sin(a) * d, w = water(x, z), h = height(x, z); if (w > h) { if (Math.random() < .3) fx.puff('anel', x, w + .04, z, { flat: 1, s: .08, s1: .7, d: .7, a: .5 }); } else fx.puff('gota', x, h + .06, z, { vy: rand(1.2, 2.4), vx: rand(-.7, .7), vz: rand(-.7, .7), g: 11, s: .09, d: .32, a: .75, col: 0xdcefff }); }
}
