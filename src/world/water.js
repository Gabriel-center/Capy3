// Água: uma malha por corpo d'água, tirada da grade. O shader lê a profundidade do terreno,
// então a margem some em transparência e nunca pisca contra a areia.
import * as T from '../../vendor/three.js';
import { NX, NZ, X0, Z0, CELL, H, WL, WID, FX, FZ, GRID_GLSL, waterOff, LAKE, RIVERS, SPRINGS, PANT, LENC, SEA, height } from './terrain.js';
import { addCollider } from './flora.js';
import { U, Q, NOISE_GLSL } from '../env.js';
import { join, blob, box, quad } from '../geo.js';
import { rng, clamp } from '../util.js';

const mats = {}, meshes = {};
export const refl = { tex: { value: null }, on: { value: 0 }, mat: { value: new T.Matrix4() } };
const vs = `
attribute vec2 flow; varying vec3 vW; varying vec2 vFlow; uniform float uOff,uBoca,uLago; uniform float uTime; uniform float uSea; uniform mat4 uReflM; varying vec4 vR;
void main(){ vec3 p=position; p.y+=uOff;
 if(uBoca>.5&&uOff<-.001) p.y=max(p.y,uLago-.02-12.*smoothstep(40.,56.,length(p.xz)));
 if(uSea>.5) p.y+=(sin(p.x*.06+uTime*.7)+sin(p.z*.09+p.x*.03+uTime*.9))*.13;
 vW=p; vFlow=flow; vR=uReflM*vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const fs = `
precision highp float; varying vec3 vW; varying vec2 vFlow; varying vec4 vR;
uniform vec4 uNado; uniform vec3 uPlayer; uniform float uTime,uNight,uWet,uSunVis,uSea,uLife,uReflOn,uFar,uBoca,uLL; uniform vec3 uLD,uLS; uniform vec3 uCam,uSunDir,uSunCol,uSkyTop,uSkyHor,uDeep,uShal,uAmb; uniform sampler2D uRefl;
${NOISE_GLSL}${GRID_GLSL}
void main(){
 float gd=texture2D(uHTex,gridUv(vW.xz)).r; float dep=vW.y-gd;
 float bo=uBoca>.5?1.-smoothstep(33.,54.,length(vW.xz)):0.; // na foz o rio já é lago: mesma cor, mesmo reflexo, sem costura
 vec3 cD=mix(uDeep,uLD,bo), cS=mix(uShal,uLS,bo); float vd=mix(uLife,uLL,bo);
 float sp=length(vFlow)*(1.-bo); vec2 f=vFlow*(sp>.1?1.7:0.);
 float t=uTime; vec2 p=vW.xz;
 vec2 a=p*.55-f*t*.55, b=p*1.25-f*t*1.1;
 float e=.12;
#ifdef LEVE
 #define WN(q) (vnoise((q)+vec2(t*.23,t*.17))*1.35)
#else
 #define WN(q) (vnoise((q)+vec2(t*.23,t*.17))+vnoise((q)*1.9-vec2(t*.31,-t*.12))*.5)
#endif
 float n0=WN(a), nx=WN(a+vec2(e,0.)), nz=WN(a+vec2(0.,e));
 float dcam=length(uCam-vW); float amp=mix(.16,.04,clamp(dcam/90.,0.,1.));
 vec3 N=normalize(vec3((n0-nx)/e*amp,1.,(n0-nz)/e*amp));
 vec3 V=normalize(uCam-vW);
 float fr=pow(1.-max(dot(N,V),0.),4.); fr=.06+.94*fr;
 vec3 R=reflect(-V,N); R.y=abs(R.y);
 vec3 sky=mix(uSkyHor,uSkyTop,pow(clamp(R.y,0.,1.),.55));
 if(uReflOn>.5){ vec2 uv=vR.xy/vR.w*.5+.5; uv+=N.xz*.09; vec4 rc=texture2D(uRefl,clamp(uv,.002,.998)); sky=mix(sky,rc.rgb,.86*(uBoca>.5?bo:1.)); }
 float d=clamp(dep/2.6,0.,1.);
 vec3 deep=mix(cD*vec3(.75,.7,.6),cD,vd), shal=mix(cS*vec3(.95,.86,.66),cS,vd);
 float light=mix(.16,1.,uSunVis);
 vec3 col=mix(shal,deep,pow(d,.6))*(uAmb*.75+uSunCol*light*.55);
 // luz do fundo dançando no raso
 float ca=pow(1.-abs(vnoise(p*1.6+N.xz*3.+t*.25)*2.-1.),6.)*(1.-d); col+=ca*.16*uSunCol*uSunVis;
 col=mix(col,sky,fr*(.55+.35*d));
 vec3 Hf=normalize(V+uSunDir); float s=pow(max(dot(N,Hf),0.),220.)*2.6+pow(max(dot(N,Hf),0.),40.)*.12; if(s>.04) s=min(s,1.)*(.1+smoothstep(.68,.8,vnoise(p*5.+vec2(t*.9,-t*.7))*.6+vnoise(p*13.-t)*.4)*.9); /* o brilho vira faísca, nunca mancha */ col+=s*uSunCol*uSunVis;
 // espuma: faixa que respira na margem, riscos na correnteza
 float fn=vnoise(p*1.7+t*.2)*.6+vnoise(p*4.1-t*.3)*.4;
 float band=smoothstep(.30,.02,dep-.05*sin(t*1.1+fn*6.)); float ring=smoothstep(.05,.0,abs(dep-.42-.13*sin(t*.8+p.x*.2+p.y*.15))-.03);
 float inc=smoothstep(.12,.62,abs(texture2D(uHTex,gridUv(vW.xz+vec2(2.2,.0))).r-texture2D(uHTex,gridUv(vW.xz-vec2(2.2,.0))).r)+abs(texture2D(uHTex,gridUv(vW.xz+vec2(.0,2.2))).r-texture2D(uHTex,gridUv(vW.xz-vec2(.0,2.2))).r)+fn*.12-.06); ring*=inc; band*=mix(.0,1.,inc); float foam=max(band*step(.42,fn),ring*step(.56,fn)*.6);
 if(sp>.1){ vec2 dir=vFlow/sp; vec2 q=vec2(dot(p,dir)-t*2.6,dot(p,vec2(-dir.y,dir.x))); float st=vnoise(vec2(q.x*.5,q.y*3.1))*.55+vnoise(vec2(q.x*1.3+7.,q.y*5.3))*.45; foam=max(foam,smoothstep(.62,.84,st)*.3*smoothstep(.1,.45,sp)); }
 if(uSea>.5){ float wv=fract(dep*.42+t*.11+vnoise(p*.05)*1.2); foam=max(foam,smoothstep(.9,.97,wv)*smoothstep(2.6,.3,dep)*step(.35,fn)); }
 // quem nada: espuma colada no corpo e um V que se abre atrás
 if(uNado.z>.02){ vec2 r=p-uPlayer.xz; if(dot(r,r)<60.){ float al=dot(r,uNado.xy), la=dot(r,vec2(-uNado.y,uNado.x)); float el=length(vec2((al-.12)/1.12,la/.56));
  foam=max(foam,smoothstep(.2,.02,abs(el-1.04-.06*sin(t*4.+al*5.)))*uNado.z*(.45+.4*uNado.w)*step(.3,fn+uNado.w*.3));
  float bk=.3-al; if(bk>0.){ float w=abs(abs(la)-.5-bk*.34); foam=max(foam,smoothstep(.13+bk*.035,.02,w)*smoothstep(5.5,.4,bk)*(.55+.45*sin(bk*5.-t*7.))*smoothstep(0.,.5,bk)*uNado.w*smoothstep(.3,.6,fn)*.9); } } }
 // pingos de chuva
 if(uWet>.05){ vec2 c=floor(p*1.4); vec2 g=fract(p*1.4)-.5; float h=h21(c); float r=fract(t*1.1+h*7.); float w=abs(length(g+(.5-h)*.4)-r*.42); foam=max(foam,smoothstep(.05,.0,w)*(1.-r)*uWet*.8); }
 col=mix(col,(uAmb*.6+uSunCol*light*.75),foam*.85);
 float al=smoothstep(.0,.16,dep)*mix(.72,.95,d); al=max(al,foam*smoothstep(0.,.06,dep));
 float fog=smoothstep(uFar*.38,uFar,dcam); col=mix(col,uSkyHor,fog*.96);
 al*=1.-smoothstep(.75,1.,fog)*(1.-uSea); if(al<.01) discard; gl_FragColor=vec4(col,al);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const NAMES = { [PANT]: 'pant', [LENC]: 'lenc', [SEA]: 'sea' };
const TINT = { 1: [0x1f7f86, 0x8fd6b8], 3: [0x1c6b57, 0x7fc79a], [PANT]: [0x3f7a5c, 0xa9c98a], [LENC]: [0x1590b8, 0x9feee0], 7: [0x1590b8, 0x9feee0], [SEA]: [0x1477a5, 0x8fe6d6], 6: [0x2a6fa0, 0x9ad8dc] };
const uLago = { value: LAKE.level }; const tiles = []; export function longe(x, z) { const f = U.uFar.value; for (const t of tiles) { const s = t.geometry.boundingSphere; t.visible = Math.hypot(s.center.x - x, s.center.z - z) - s.radius < (t.mar ? Math.max(f * 1.6, 230) : f); } }
export function build(scene) {
  const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, PANT, LENC, SEA];
  // uma passada só pela grade separa os quadrados de cada água
  const qd = {}; for (const id of ids) qd[id] = [];
  for (let j = 1; j < NZ - 2; j++) for (let i = 1; i < NX - 2; i++) { const k = j * NX + i, a = WID[k], b = WID[k + 1], c = WID[k + NX], d = WID[k + NX + 1]; if (!(a | b | c | d)) continue; qd[a]?.push(k); if (b !== a) qd[b]?.push(k); if (c !== a && c !== b) qd[c]?.push(k); if (d !== a && d !== b && d !== c) qd[d]?.push(k); }
  for (const id of ids) {
    const pos = [], fl = [], idx = [], map = new Map();
    const V = (i, j) => { const k = j * NX + i; let v = map.get(k); if (v === undefined) { v = pos.length / 3; map.set(k, v); const same = WID[k] === id; let l = same ? WL[k] : -99; if (!same) { for (const o of [-1, 1, -NX, NX, -NX - 1, -NX + 1, NX - 1, NX + 1]) if (WID[k + o] === id && WL[k + o] > l) l = WL[k + o]; } let y = l + (id >= 12 && id < 16 ? -.02 : 0); for (const o of [0, -1, 1, -NX, NX, -NX - 1, -NX + 1, NX - 1, NX + 1]) if (id < 16 && WID[k + o] && WID[k + o] < 12 && Math.abs(WL[k + o] - l) < .6) { y = WL[k + o]; break; } /* na divisa as duas malhas usam a mesma altura: sem fresta */ pos.push(X0 + i * CELL, y, Z0 + j * CELL); fl.push(FX[k], FZ[k]); } return v; };
    for (const k of qd[id]) {
      const i = k % NX, j = (k - i) / NX, q = [k, k + 1, k + NX, k + NX + 1]; let any = false, wet = false;
      for (const o of q) if (WID[o] === id) { any = true; if (H[o] < WL[o] + .7) wet = true; }
      if (id >= 12 && id < 16 && q.some(o => WID[o] && WID[o] < 12 && H[o] < WL[o] + .7)) continue;   // cada quadrado tem um dono só: o lago fica com a foz
      if (!any || !wet) continue; if (id === SEA && j * CELL + Z0 > 498) continue;
      const a = V(i, j), b = V(i + 1, j), c = V(i, j + 1), d = V(i + 1, j + 1); idx.push(a, c, b, b, c, d);
    }
    if (id === SEA) { // mar aberto até o horizonte
      // encosta por baixo do mar de perto, nos três lados, para nunca abrir uma fresta
      for (const [x0, z0, x1, z1] of [[-900, 497, 900, 1100], [-900, 400, -393, 497], [900, 400, 393, 497]]) { const s = pos.length / 3; for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { pos.push(x, -.32, z); fl.push(0, 0); } if (x0 < x1) idx.push(s, s + 2, s + 1, s + 2, s + 3, s + 1); else idx.push(s, s + 1, s + 2, s + 2, s + 1, s + 3); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('flow', new T.Float32BufferAttribute(fl, 2)); g.setIndex(idx); g.computeBoundingSphere();
    const tint = TINT[id] || [0x1f7580, 0x8fd0b8];
    const m = new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, uniforms: { ...U, uOff: { value: 0 }, uBoca: { value: id >= 12 && id < 15 ? 1 : 0 }, uLago, uSea: { value: id === SEA ? 1 : 0 }, uLife: { value: id >= 20 || id >= 8 && id < 12 ? .8 : 0 }, uDeep: { value: new T.Color(tint[0]) }, uShal: { value: new T.Color(tint[1]) }, uRefl: refl.tex, uReflOn: { value: 0 }, uReflM: refl.mat, uLD: { value: new T.Color() }, uLS: { value: new T.Color() }, uLL: { value: 0 } } });
    if (id >= 12 && id < 15) { const l = mats[1].uniforms, u = m.uniforms; u.uLD = l.uDeep; u.uLS = l.uShal; u.uLL = l.uLife; u.uReflOn = l.uReflOn; }
    const ordem = id === SEA ? 1 : id >= 20 ? 2 : id >= 12 ? 3 : 4; let me;
    if (id < 20) { me = new T.Mesh(g, m); me.renderOrder = ordem; }
    else { // águas grandes em ladrilhos: só vai para a tela o pedaço que aparece
      me = new T.Group(); const L = new Map(); for (let q = 0; q < idx.length; q += 3) { const v = idx[q] * 3, k = Math.abs(pos[v]) > 800 ? 'fim' : (pos[v] / 130 | 0) + ',' + (pos[v + 2] / 130 | 0) + (pos[v] < 0 ? '-' : '+'); let l = L.get(k); if (!l) L.set(k, l = []); l.push(idx[q], idx[q + 1], idx[q + 2]); }
      for (const [k, l] of L) { const mp = new Map(), P = [], F = [], I = l.map(v => { let n = mp.get(v); if (n === undefined) { mp.set(v, n = P.length / 3); P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); F.push(fl[v * 2], fl[v * 2 + 1]); } return n; }); const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(P, 3)); h.setAttribute('flow', new T.Float32BufferAttribute(F, 2)); h.setIndex(I); h.computeBoundingSphere(); h.boundingSphere.radius += 2; const x = new T.Mesh(h, m); x.renderOrder = ordem; x.frustumCulled = k !== 'fim'; x.matrixAutoUpdate = false; x.name = 'agua' + id; me.add(x); x.mar = id === SEA; if (k !== 'fim') tiles.push(x); }
    }
    me.matrixAutoUpdate = false; me.name = 'agua' + id; scene.add(me); mats[id] = m; meshes[id] = me;
  }
  buildFalls(scene);
}
export function setLevel(id, off, life) { waterOff[id] = off; if (id === 1) uLago.value = LAKE.level + off; if (mats[id]) { mats[id].uniforms.uOff.value = off; if (life != null) mats[id].uniforms.uLife.value = life; meshes[id].visible = off > -8 || id >= 12 && id < 15; } }
export function leve(on) { for (const k in mats) { const d = mats[k].defines ||= {}; if (!!d.LEVE === on) continue; if (on) d.LEVE = 1; else delete d.LEVE; mats[k].needsUpdate = true; } }
export const getLevel = id => waterOff[id];

// cachoeiras: cortina curva + espuma
const falls = []; export const FALLS = [];
const fallMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...U, uOn: { value: 1 } },
  vertexShader: `varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `precision highp float; varying vec2 vU; varying vec3 vW; uniform float uTime,uOn,uSunVis,uFar; uniform vec3 uSunCol,uAmb,uCam,uSkyHor; ${NOISE_GLSL}
  void main(){ float y=vU.y*3.2; float n=vnoise(vec2(vU.x*13.,y+uTime*2.4))*.6+vnoise(vec2(vU.x*31.,y*1.7+uTime*3.6))*.4;
  vec3 c=mix(vec3(.36,.68,.74),vec3(1.),smoothstep(.38,.74,n+(1.-vU.y)*.28)); c*=uAmb*.7+uSunCol*mix(.12,.62,uSunVis);
  float ed=smoothstep(0.,.1,vU.x+n*.07)*smoothstep(1.,.9,vU.x-n*.07); float a=ed*mix(.95,.72,n)*smoothstep(1.-uOn*1.15,1.-uOn*1.15+.15,vU.y*.999+.0);
  float fog=smoothstep(uFar*.38,uFar,length(uCam-vW)); c=mix(c,uSkyHor,fog*.95); a*=1.-smoothstep(.6,1.,fog); if(a<.02) discard; gl_FragColor=vec4(c,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` });
function buildFalls(scene) {
  const r = rng(5), pedras = [];
  for (const riv of RIVERS) for (let k = 1; k < riv.p.length; k++) {
    const a = riv.p[k - 1], b = riv.p[k], rock = [], pedra = (rr, c, o, x, y, z) => { rock.push(blob(rr, c, o).translate(x, y, z)); if (y + rr * .8 > height(x, z) + .5) addCollider({ x, z, r: rr * .86, y: y - rr, top: y + rr * .82 }); }; if (a[2] - b[2] < 8) continue;
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, w = a[3] + .9, top = a[2] + .12, bot = b[2] - .3, S = 14, pos = [], uv = [], idx = [];
    for (let i = 0; i <= S; i++) { const t = i / S, out = L * (.12 + .85 * Math.pow(t, .62)) + .5, y = top + (bot - top) * Math.pow(t, 1.25), ww = w * (1 + t * .22); for (const s of [-1, 1]) { pos.push(a[0] + ux * out - uz * s * ww, y, a[1] + uz * out + ux * s * ww); uv.push(s * .5 + .5, 1 - t); } if (i) { const q = i * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
    const m = fallMat.clone(); Object.assign(m.uniforms, U); m.uniforms.uOn = { value: 1 };
    const me = new T.Mesh(g, m); me.renderOrder = 6; scene.add(me); const f = { me, m, key: riv.key, x: b[0], y: b[2], z: b[1], top: a[2] }; falls.push(f); FALLS.push(f);
    for (let i = 0; i < 26; i++) { const s = i & 1 ? 1 : -1, t = r(), rr = 1.3 + r() * 2.1, off = w + 1 + r() * 2.6; pedra(rr, 0x857c74, { seed: i, rough: .26, col2: 0x6f8a4c }, a[0] + ux * L * (t * 1.2) - uz * s * off, bot + (top - bot) * (1 - t) - .5 + r(), a[1] + uz * L * (t * 1.2) + ux * s * off); }
    for (let i = 0; i < 7; i++) pedra(.7 + r() * .7, 0x7d7670, { seed: 40 + i, rough: .25 }, b[0] + ux * r() * 3 + (r() - .5) * w * 2.4, b[2] - .35, b[1] + uz * r() * 3 + (r() - .5) * w);
    if (Math.hypot(b[0] + 28, b[1] + 210) < 30) pedra(3.3, 0x857c74, { seed: 61, rough: .24, col2: 0x6f8a4c }, -27.4, 30.4, -211);   // tapa a fresta do barranco: ali a mãe ficava entalada na vista
    pedras.push(join(rock));   // cada queda some junto com o morro em que está, senão as pedras boiam no céu
  }
  scene.userData.fallRocks = pedras;
}
export function setFall(key, v) { for (const f of falls) if (f.key === key) { f.m.uniforms.uOn.value = v; f.me.visible = v > .01; f.on = v; } }

// reflexo de verdade, só na qualidade alta e só quando o lago está à vista
let rt, rcam; const plane = new T.Plane(), cp = new T.Vector4(), qv = new T.Vector4(), fr = new T.Frustum(), pm = new T.Matrix4();
export const reflSet = { y: null };
export function renderReflection(renderer, scene, cam, hide, force = false) {
  const lk = mats[1], me = meshes[1]; const y = LAKE.level + waterOff[1];
  fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const near = Math.hypot(cam.position.x - LAKE.x, cam.position.z - LAKE.z) < 95;
  if (!(Q.level === 2 || force) || !near || cam.position.y < y + .3 || !fr.intersectsObject(me)) { lk.uniforms.uReflOn.value = 0; return; }
  if (!rt) { rt = new T.WebGLRenderTarget(512, 320, { type: T.HalfFloatType }); rcam = new T.PerspectiveCamera(); refl.tex.value = rt.texture; }
  rcam.copy(cam, false); rcam.position.set(cam.position.x, 2 * y - cam.position.y, cam.position.z);
  const e = cam.matrixWorld.elements, look = new T.Vector3(-e[8], e[9], -e[10]); rcam.up.set(-e[4] * 0, 1, 0); rcam.lookAt(rcam.position.clone().add(look)); rcam.updateMatrixWorld();
  rcam.projectionMatrix.copy(cam.projectionMatrix);
  plane.setFromNormalAndCoplanarPoint(new T.Vector3(0, 1, 0), new T.Vector3(0, y - .05, 0)).applyMatrix4(rcam.matrixWorldInverse);
  cp.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const pr = rcam.projectionMatrix;
  qv.x = (Math.sign(cp.x) + pr.elements[8]) / pr.elements[0]; qv.y = (Math.sign(cp.y) + pr.elements[9]) / pr.elements[5]; qv.z = -1; qv.w = (1 + pr.elements[10]) / pr.elements[14];
  cp.multiplyScalar(2 / cp.dot(qv)); pr.elements[2] = cp.x; pr.elements[6] = cp.y; pr.elements[10] = cp.z + 1; pr.elements[14] = cp.w;
  refl.mat.value.multiplyMatrices(cam.projectionMatrix, rcam.matrixWorldInverse);
  const vis = hide.map(o => o.visible); hide.forEach(o => o.visible = false); for (const k in meshes) { meshes[k].userData.v = meshes[k].visible; meshes[k].visible = false; }
  const tm = renderer.toneMapping, sh = renderer.shadowMap.autoUpdate; renderer.toneMapping = T.NoToneMapping; renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, rcam); renderer.setRenderTarget(null);
  renderer.toneMapping = tm; renderer.shadowMap.autoUpdate = sh; hide.forEach((o, i) => o.visible = vis[i]); for (const k in meshes) meshes[k].visible = meshes[k].userData.v;
  lk.uniforms.uReflOn.value = 1;
}
export const hideWaterFor = v => { for (const k in meshes) meshes[k].visible = v; };
