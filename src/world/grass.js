// Capim e flores: um tapete de instâncias que anda com a câmera. Altura, cor e viço vêm das texturas da grade,
// tudo na placa de vídeo: uma chamada de desenho para o campo inteiro.
import * as T from '../../vendor/three.js';
import { U, Q, NOISE_GLSL, CLOUD_GLSL, PALCO_GLSL } from '../env.js';
import { GRID_GLSL } from './terrain.js';
import { rng } from '../util.js';
import { join, ball, cyl, cone, xf, paint } from '../geo.js';
let grass, flowers;
// flores de cada região: três cores, altura do cabo e tamanho da flor
const C3 = (a, b, c, h, k) => ({ c: [a, b, c].map(x => new T.Color(x)), h, k });
const FLOR = [C3(0xffd23a, 0xfff6ea, 0xf7709a, 1, .85), C3(0xff6a3d, 0xf4e9ff, 0xb77bf0, .62, .62), C3(0xffe9b0, 0xe58bd8, 0xffb52e, 1.3, .55), C3(0xa88cf5, 0xfff6ea, 0xffd84a, .95, .75), C3(0x6f9dff, 0xffffff, 0x9a6cf0, .7, .55), C3(0xff8fc0, 0xffd0e4, 0xfff0a8, .34, .7)];
const FU = { uF1: { value: FLOR[0].c[0].clone() }, uF2: { value: FLOR[0].c[1].clone() }, uF3: { value: FLOR[0].c[2].clone() }, uFh: { value: new T.Vector2(1, .85) } }; let reg = -1;
export function regiao(r, dt) { const f = FLOR[Math.min(r, 5)] || FLOR[0], k = reg < 0 ? 1 : 1 - Math.exp(-dt * .9); reg = r; FU.uF1.value.lerp(f.c[0], k); FU.uF2.value.lerp(f.c[1], k); FU.uF3.value.lerp(f.c[2], k); FU.uFh.value.x += (f.h - FU.uFh.value.x) * k; FU.uFh.value.y += (f.k - FU.uFh.value.y) * k; }
const HEAD = `attribute vec3 aOff; uniform vec3 uCam,uPlayer; uniform vec2 uFrente; uniform vec3 uLimpo; uniform float uTime,uWind,uSize; varying vec3 vCol; varying float vT; varying vec3 vW;`;
const PLACE = `
 vec2 mei=uCam.xz+uFrente*uSize*.27; vec2 wp=mod(aOff.xy-mei+uSize*.5,uSize)-uSize*.5+mei; // o tapete mora na frente da câmera, não em volta dela
 vec2 hu=gridUv(wp); vec4 gc=texture2D(uColTex,hu); float lu=texture2D(uLushTex,lushUv(wp)).r;
 float gy=texture2D(uHTex,hu).r; float r=aOff.z; float lc=length(wp-uCam.xz), ed=(1.-smoothstep(uSize*.37,uSize*.49,length(wp-mei)))*(uCam.y-gy<3.2?smoothstep(1.2,5.5,lc)*.75+.25:1.)*(1.-.74*palco(wp,uCam.xz,1.5,-1.3,1.4))*smoothstep(uLimpo.z*.72,uLimpo.z+.01,length(wp-uLimpo.xy));`;
const WINDG = `
 float ph=wp.x*.13+wp.y*.09-uTime*1.7; float gust=vnoise(wp*.045-uTime*vec2(.42,.22)); float w=(sin(ph+r*3.)*.35+gust*1.5)*uWind;
 vec2 dp=wp-uPlayer.xz; float pd=length(dp); float push=smoothstep(1.5,.25,pd)*step(abs(uPlayer.y-gy),1.6);`;
function mat(kind) {
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: kind === 'flor' });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, FU); s.uniforms.uSize = m.userData.size;
    s.vertexShader = HEAD + (kind === 'flor' ? 'uniform vec3 uF1,uF2,uF3; uniform vec2 uFh;' : '') + PALCO_GLSL + NOISE_GLSL + CLOUD_GLSL + GRID_GLSL + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>', PLACE + WINDG + (kind === 'capim' ? `
      float den=gc.a*1.3; float cl=vnoise(wp*.21); float hh=step(r*.9,den+cl*.25-.12)*ed*(.36+cl*.6+r*.22)*mix(.72,1.12,lu)*clamp(den,.0,1.25);
      vec3 tp=position; float a=r*43.; tp.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*tp.xz; float T=position.y; tp.y*=hh; tp.xz*=(.5+hh*.75);
      tp.xz+=(vec2(.55,.32)*w*T*T*hh*.62)+normalize(dp+.001)*push*T*.75; tp.y*=1.-push*.55; tp.y-=step(hh,.03)*4.;
      vec3 transformed=tp+vec3(wp.x,gy-.03,wp.y); vT=T; vW=transformed; vCl=nuvem(wp)*folha(wp);
      vec3 c=lushMix(gc.rgb,lu); vCol=c*mix(.86,1.26,T)*(.93+r*.14)+vec3(.05,.045,.0)*T*gust;` : `
      float den=gc.a*1.3; float pt=vnoise(wp*.085+31.); float ok=step(.18,den)*smoothstep(.42,.6,pt+r*.12)*smoothstep(.22,.62,lu+r*.2-.1)*ed*smoothstep(2.6,7.,distance(uCam,vec3(wp.x,gy,wp.y))); float hh=ok*(.55+r*.42);
      vec3 tp=position; float cab=step(.495,position.y); tp=mix(tp*vec3(1.,uFh.x,1.),(tp-vec3(0.,.5,0.))*uFh.y*vec3(1.,1.,1.)+vec3(0.,.5*uFh.x,0.),cab)*hh; float a=r*57.; tp.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*tp.xz; tp.xz+=(vec2(.55,.32)*w*position.y*.3)+normalize(dp+.001)*push*position.y*.7; tp.y-=step(hh,.03)*4.;
      vec3 transformed=tp+vec3(wp.x,gy-.03,wp.y); vT=1.; vW=transformed; vCl=nuvem(wp)*folha(wp);
      float kd=fract(pt*7.+r*.35); vec3 pc=kd<.4?uF1:kd<.75?uF2:uF3; vCol=color.r>.9&&color.b>.9?pc:color;`));
    if (kind === 'flor') s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb=vec3(1.);');
    s.fragmentShader = 'varying vec3 vCol; varying float vT,vCl; varying vec3 vW;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb=vCol;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;')
      .replace('#include <opaque_fragment>', 'outgoingLight*=vCl;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'g' + kind; return m;
}
function carpet(base, count, size, m, seed) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', base.attributes.position); if (base.attributes.color) g.setAttribute('color', base.attributes.color); g.setAttribute('normal', base.attributes.normal); if (base.index) g.setIndex(base.index);
  const r = rng(seed), o = new Float32Array(count * 3), n = Math.ceil(Math.sqrt(count)), s = size / n; for (let i = 0; i < count; i++) { o[i * 3] = ((i % n) + r()) * s; o[i * 3 + 1] = (((i / n) | 0) + r()) * s; o[i * 3 + 2] = r(); }
  g.setAttribute('aOff', new T.InstancedBufferAttribute(o, 3)); g.instanceCount = count; m.userData.size = { value: size };
  const me = new T.Mesh(g, m); me.frustumCulled = false; me.receiveShadow = true; return me;
}
function blades(n, seg) {
  const r = rng(3), v = [], push = (...p) => v.push(...p);
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.28 + r(), d = r() * .26, bx = Math.cos(a) * d, bz = Math.sin(a) * d, w = .062 + r() * .03, h = .6 + r() * .4, lx = Math.cos(a) * .3 * h, lz = Math.sin(a) * .3 * h, tx = -Math.sin(a + r()) * w, tz = Math.cos(a) * w;
    if (seg === 1) push(bx - tx, 0, bz - tz, bx + tx, 0, bz + tz, bx + lx, h, bz + lz);
    else { const mx = bx + lx * .35, mz = bz + lz * .35, my = h * .58, k = .72; push(bx - tx, 0, bz - tz, bx + tx, 0, bz + tz, mx - tx * k, my, mz - tz * k, mx - tx * k, my, mz - tz * k, bx + tx, 0, bz + tz, mx + tx * k, my, mz + tz * k, mx - tx * k, my, mz - tz * k, mx + tx * k, my, mz + tz * k, bx + lx, h, bz + lz); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
function flower() {
  const pet = []; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; const p = new T.BufferGeometry(); p.setAttribute('position', new T.Float32BufferAttribute([0, -.006, 0, .085, .1, 0, 0, .206, 0, 0, -.006, 0, 0, .206, 0, -.085, .1, 0], 3)); p.setAttribute('normal', new T.Float32BufferAttribute(new Array(18).fill(0), 3)); p.setAttribute('uv', new T.Float32BufferAttribute(new Array(12).fill(0), 2)); p.rotateX(-1.15); p.rotateY(a); pet.push(paint(p, 0xffffff)); }
  const top = join([...pet, paint(new T.ConeGeometry(.055, .05, 5, 1, true), 0xd98a1c).translate(0, .03, 0)]); top.translate(0, .5, 0);
  return join([paint(new T.ConeGeometry(.019, .52, 3, 1, true), 0x4c8a3a).translate(0, .25, 0), top]);
}
export function build(scene) {
  dispose(scene); const L = Q.level;
  grass = carpet(blades(L ? 5 : 4, L === 2 ? 2 : 1), [4300, 6600, 21000][L], [40, 57, 82][L], mat('capim'), 11);
  flowers = carpet(flower(), [470, 880, 2600][L], [40, 56, 80][L], mat('flor'), 12); grass.name = 'capim'; flowers.name = 'flores'; scene.add(grass, flowers);
}
function dispose(scene) { for (const m of [grass, flowers]) if (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } }
export const meshes = () => [grass, flowers];
