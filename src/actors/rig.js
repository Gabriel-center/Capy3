// Boneco: ossos + partes modeladas viram UMA malha com esqueleto (uma chamada de desenho por bicho).
import * as T from '../../vendor/three.js';
import { U, NOISE_GLSL, CLOUD_GLSL } from '../env.js';
import { join } from '../geo.js';

export class Kit {
  constructor() { this.b = []; this.idx = {}; this.g = []; }
  bone(name, parent, x = 0, y = 0, z = 0) { this.idx[name] = this.b.length; this.b.push({ name, parent: parent ? this.idx[parent] : -1, x, y, z }); const p = parent ? this.b[this.idx[parent]] : null; const n = this.b[this.b.length - 1]; n.wx = x + (p ? p.wx : 0); n.wy = y + (p ? p.wy : 0); n.wz = z + (p ? p.wz : 0); return this; }
  // geo em coordenadas do osso; w(x,y,z) devolve [osso2, peso2] para dobrar macio
  add(bone, geo, { zone = 0, w = null, world = false } = {}) {
    const i = this.idx[bone], B = this.b[i]; if (!world) geo.translate(B.wx, B.wy, B.wz);
    const p = geo.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), zn = new Float32Array(n).fill(zone);
    for (let k = 0; k < n; k++) { si[k * 4] = i; sw[k * 4] = 1; if (w) { const r = w(p.getX(k), p.getY(k), p.getZ(k)); if (r) { si[k * 4 + 1] = this.idx[r[0]]; sw[k * 4 + 1] = r[1]; sw[k * 4] = 1 - r[1]; } } }
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4)); geo.setAttribute('aZone', new T.Float32BufferAttribute(zn, 1)); this.g.push(geo); return this;
  }
  geometry() { const g = join(this.g); g.setAttribute('bindP', g.attributes.position); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.7; return g; }
  skeleton() {
    const bones = this.b.map(d => { const b = new T.Bone(); b.position.set(d.x, d.y, d.z); b.name = d.name; return b; }); this.b.forEach((d, i) => { if (d.parent >= 0) bones[d.parent].add(bones[i]); });
    const inv = this.b.map(d => new T.Matrix4().makeTranslation(-d.wx, -d.wy, -d.wz)); return { bones, inv, root: bones[0] };
  }
}
export function instance(kit, geo, mat) {
  const s = kit.skeleton(), sk = new T.Skeleton(s.bones, s.inv), m = new T.SkinnedMesh(geo, mat); m.add(s.root); m.bind(sk, new T.Matrix4()); m.castShadow = true; m.receiveShadow = false; m.boundingSphere = geo.boundingSphere;
  const J = {}; s.bones.forEach(b => J[b.name] = b); return { mesh: m, J, sk };
}
const RIM = `outgoingLight*=vCl; { float rf=1.-max(dot(normal,normalize(vViewPosition)),0.); outgoingLight+=uSkyHor*rf*rf*rf*.32*diffuseColor.rgb*(1.6-uNight); outgoingLight+=uNight*(vec3(.34,.46,.86)*rf*rf*.3+diffuseColor.rgb*vec3(.12,.12,.16)); /* contorno de luar */ }
#include <opaque_fragment>`;
// material simples com cor por vértice (vizinhos, roupas)
export function vertMat() {
  const m = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vW; uniform float uTime;\n' + NOISE_GLSL + CLOUD_GLSL + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vW=(modelMatrix*vec4(transformed,1.)).xyz; vCl=nuvem(vW.xz)*folha(vW.xz);'); s.fragmentShader = 'varying vec3 vW; varying float vCl; uniform vec3 uSkyHor; uniform float uNight;\n' + s.fragmentShader.replace('#include <opaque_fragment>', RIM); };
  m.customProgramCacheKey = () => 'rigv'; return m;
}
export const VM = vertMat();
// pelo: zonas pintadas no fragmento a partir da posição de repouso
export function furMat(look) {
  const m = new T.MeshLambertMaterial({ flatShading: true }); const u = m.userData.u = { uFur: { value: new T.Color(look.fur) }, uFur2: { value: new T.Color(look.fur2) }, uCream: { value: new T.Color(look.cream) }, uMk: { value: look.mk | 0 }, uMk2: { value: look.mk2 | 0 }, uSeed: { value: look.seed || 0 }, uWetF: { value: 0 }, uGold: { value: look.gold ? 1 : 0 }, uBlush: { value: look.baby ? 1 : .45 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, u);
    s.vertexShader = 'attribute vec3 bindP; attribute float aZone; varying vec3 vB; varying float vZ; varying vec3 vW; uniform float uTime;\n' + NOISE_GLSL + CLOUD_GLSL + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vW=(modelMatrix*vec4(transformed,1.)).xyz; vB=bindP; vZ=aZone; vCl=nuvem(vW.xz)*folha(vW.xz);');
    s.fragmentShader = 'varying vec3 vB; varying float vZ; varying vec3 vW; uniform vec3 uFur,uFur2,uCream,uSkyHor; uniform int uMk,uMk2; uniform float uSeed,uWetF,uGold,uBlush;\n#define MK(b) ((uMk&(b))!=0)\n#define MK2(b) ((uMk2&(b))!=0)\n' + 'varying float vCl; uniform float uNight,uTime;\n' + NOISE_GLSL + s.fragmentShader.replace('#include <color_fragment>', `
     vec3 c=uFur; int z=int(vZ+.5); bool head=z==1||z==9; vec3 q=vB; float ax=abs(q.x);
     if(z==0||z==1||z==2||z==9){ // corpo, cabeça, patas, orelhas
      c*=mix(.86,1.1,smoothstep(.25,1.25,q.y)); float gr=vnoise(q.xy*vec2(9.,26.)+q.z*17.)*.5+vnoise(q.zy*vec2(8.,30.))*.5; c*=.93+gr*.15;
      if(z==0){ 
       if(MK(1)) c=mix(c,uCream,smoothstep(.62,.5,q.y+ax*.1));
       if(MK(2)) c=mix(c,uFur2,smoothstep(.17,.12,ax)*smoothstep(.9,1.,q.y));
       if(MK(4)){ float n=vnoise(q.zy*3.1+uSeed+ax*1.5); c=mix(c,uFur2,smoothstep(.58,.62,n)); }
       if(MK(8)){ vec2 g=q.zy*4.6+uSeed; vec2 f=fract(g)-.5; float h=h21(floor(g)); c=mix(c,uCream,smoothstep(.27,.21,length(f+(h-.5)*.3))*step(.42,h)*smoothstep(.55,.7,q.y)); }
       if(MK(16)){ float st=sin(q.z*17.+sin(q.y*5.)*1.2); c=mix(c,uFur2,smoothstep(.45,.62,st)*smoothstep(.55,.85,q.y)); }
       if(MK(32)&&q.x>0.){ vec2 h=(vec2(q.z+.25,q.y-.86))*3.6; h.y-=abs(h.x)*.62-.12; c=mix(c,uCream,smoothstep(.62,.56,length(h))); }
       if(MK(64)&&q.x>0.){ vec2 h=(vec2(q.z+.2,q.y-.88))*3.4; c=mix(c,uCream,smoothstep(.62,.56,length(h))*smoothstep(.5,.56,length(h-vec2(.3,.12)))); }
       if(MK2(1)) c=mix(c,uCream,smoothstep(.1,.2,q.z+.12)*smoothstep(.55,.42,q.z)*step(ax,9.));
       if(MK2(2)) c=mix(c,uFur2,smoothstep(-.35,-.42,q.z));
      }
      if(z==1){ 
       if(MK(128)) c=mix(c,uCream,smoothstep(1.42,1.52,q.z)); 
       if(MK(256)) c=mix(c,uFur2,smoothstep(.17,.12,length(vec2(q.z-1.18,q.y-1.36))*step(.12,ax)+step(ax,.12)));
       if(MK(512)) c=mix(c,uCream,smoothstep(.1,.07,ax+abs(q.z-1.12)*.35)*smoothstep(1.3,1.42,q.y));
       if(MK2(4)){ vec2 g=vec2(q.z,q.y)*17.; float h=h21(floor(g)); c=mix(c,uFur2,smoothstep(.3,.2,length(fract(g)-.5))*step(.5,h)*smoothstep(1.3,1.36,q.z)*step(q.y,1.32)); }
       if(MK2(8)) c=mix(c,uCream,smoothstep(.055,.035,ax)*step(1.05,q.y));
       if(MK2(16)) c=mix(c,uFur2,smoothstep(1.4,1.46,q.y));
       c=mix(c,uFur2,smoothstep(1.62,1.72,q.z)*.42*smoothstep(1.,1.3,q.y));
       float bl=smoothstep(.13,.04,length(vec2((q.z-1.36)*.9,q.y-1.08)))*step(.2,ax); c=mix(c,vec3(.95,.42,.36),bl*.55*uBlush);
      }
      if(z==2) c=mix(c,MK(1024)?uCream:uFur2,smoothstep(.34,.22,q.y)*(MK(1024)?1.:.55));
      if(z==9) c=MK(2048)?uFur2:c*.86;
      if(uGold>.5) c+=vec3(.35,.25,.05)*pow(vnoise(q.xy*22.+uTime*.7+q.z*9.),6.)*2.;
      c*=1.-uWetF*.32;
     } 
     else if(z==3) c=uFur2*.42; else if(z==4) c=vec3(.018,.012,.012); else if(z==5) c=vec3(1.7); else if(z==6) c=vec3(.75,.28,.3); else if(z==7) c=vec3(.93,.74,.42); else if(z==8) c=uFur*.8;
     diffuseColor.rgb=c;`).replace('#include <opaque_fragment>', RIM + '').replace('uniform vec3 diffuse;', 'uniform vec3 diffuse;');
  };
  m.customProgramCacheKey = () => 'pelo'; return m;
}
