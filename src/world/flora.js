// Plantas, pedras e afins: espécies modeladas à mão e desenhadas em lote, com vento, viço e transparência perto da câmera.
import * as T from '../../vendor/three.js';
import { U, Q, G, NOISE_GLSL, CLOUD_GLSL, PALCO_GLSL } from '../env.js';
import { rng, hash, clamp, smooth, noise, dist2, TAU } from '../util.js';
import { join, rala, blob, limb, tube, leaf, box, cyl, cone, ball, sph, xf, quad, paint, tor } from '../geo.js';
import { height, weights, water, slope, isPath, GRID_GLSL, X0, X1, Z0, Z1, LAKE, SPRINGS, LIGHTHOUSE, ISLE, waterId, PANT, LENC, SEA } from './terrain.js';

const mk = lush => {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: lush === 'folha' ? T.DoubleSide : T.FrontSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute float sway; attribute float alt; attribute vec4 raiz; varying float vF; uniform vec3 uFocus; uniform float uTime,uWind,uFar,uCena; uniform vec3 uCam; varying vec3 vW; varying float vL,vP,vI;\n' + PALCO_GLSL + NOISE_GLSL + CLOUD_GLSL + GRID_GLSL + s.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed=position; vF=0.; vP=0.; vI=0.;
      #ifdef USE_INSTANCING
       vI=1.; vec3 io=instanceMatrix[3].xyz; float dd=length(io.xz-uCam.xz); transformed*=1.-smoothstep(uFar*.9,uFar*1.02,dd); vL=texture2D(uLushTex,lushUv(io.xz)).r;
       { vec3 q=uFocus-uCam; float qq=max(dot(q.xz,q.xz),.01), tt=clamp(dot(io.xz-uCam.xz,q.xz)/qq,0.,.9); float ld=length(io.xz-uCam.xz-q.xz*tt), ly=uCam.y+q.y*tt, sc=length(instanceMatrix[1].xyz); ld-=uCena*2.3; ly-=uCena*1.1; vF=(1.-smoothstep(alt*.2*sc+.5,alt*.32*sc+1.1,ld))*smoothstep(-.4,.5,io.y+alt*sc-ly)*step(length(io.xz-uCam.xz),sqrt(qq)-.4); }
       { float sc=length(instanceMatrix[1].xyz), hh=alt*sc, up=(uCam.y-io.y)/max(hh,.1), R=mix(min(.35,hh*.2),hh*.27,smoothstep(.3,.5,up)); vF=max(vF,(1.-smoothstep(R+1.1,R+2.,length(io.xz-uCam.xz)))*step(up,1.+1.2/max(hh,.1))); } // colada na lente: some a árvore inteira, nunca a metade
       if(uPalK.x>.01){ float sc=length(instanceMatrix[1].xyz); vP=palco(io.xz,uCam.xz,.5+min(alt*sc*.3,2.6),.3,.06); }
      #else
       vec3 io=modelMatrix[3].xyz; vL=1.;
       if(raiz.w>1.2){ vI=1.; vec3 ro=(modelMatrix*vec4(raiz.xyz,1.)).xyz; float hh=raiz.w; // poste, placa, raiz: peça alta e fina de uma malha grande também some inteira
        vec3 q=uFocus-uCam; float qq=max(dot(q.xz,q.xz),.01), tt=clamp(dot(ro.xz-uCam.xz,q.xz)/qq,0.,.9), ld=length(ro.xz-uCam.xz-q.xz*tt);
        float lg=uCena*2.+max(0.,hh-4.)*1.7; vF=(1.-smoothstep(.7+lg,1.35+lg,ld))*smoothstep(-.4,.5,ro.y+hh-(uCam.y+q.y*tt))*step(length(ro.xz-uCam.xz),sqrt(qq)-.4);
        vF=max(vF,(1.-smoothstep(1.3,2.2,length(ro.xz-uCam.xz)))*step(uCam.y-ro.y,hh+1.2)); if(uPalK.x>.01) vP=palco(ro.xz,uCam.xz,.8,.3,.06); }
      #endif
      float gu=vnoise(io.xz*.045-uTime*vec2(.42,.22)); float sw=sway*uWind*(.35+gu*1.3);
      transformed.x+=sw*(sin(uTime*1.6+io.x*.3+position.y*.4)*.5+gu*.7)*.3; transformed.z+=sw*cos(uTime*1.3+io.z*.3+position.x*.5)*.13; transformed.y+=sw*sin(uTime*2.3+position.x*1.3+position.z)*.05;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq;
      #endif
      vW=(modelMatrix*wq).xyz; vCl=nuvem(vW.xz)*folha(vW.xz+vW.y*.3);`);
    s.fragmentShader = 'varying vec3 vW; varying float vL,vF,vCl,vP,vI; uniform vec3 uCam,uFocus; uniform float uCena; uniform sampler2D uHTex;\n' + PALCO_GLSL + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 q=uFocus-uCam; float tt=clamp(dot(vW-uCam,q)/dot(q,q),0.,1.); float ld=length(vW-uCam-q*tt); float near=1.-smoothstep(.9,2.1,ld+tt*tt*1.4);
      // vI: planta plantada em lote (USE_INSTANCING não existe aqui no fragmento). Some inteira, nunca pela metade
      if(vI>.5){ near=max(vF,1.-smoothstep(.5,1.1,length(vW-uCam))); near=mix(near,smoothstep(.1,.35,near),uCena); if(uPalK.x>.01) near=max(mix(near,step(.3,near),uPalK.x),vP); }
      else { near=max(smoothstep(.12,.55,near),1.-smoothstep(1.2,3.2,length(vW-uCam))); near=mix(near,smoothstep(.1,.35,near),uCena); near*=step(tt,mix(.93,.68,uCena));
       if(uPalK.x>.01&&vW.y>uPalK.y+.12) near=max(near,palco(vW.xz,uCam.xz,vW.y<uPalK.y+1.6?2.:.6,.45,.5)); }
      if(near>.02){ vec2 bp=mod(gl_FragCoord.xy,4.); float bay=fract(dot(floor(bp),vec2(.5,.25))+floor(bp.y*.5)*.125+floor(bp.x*.5)*.0625); if(bay<near*1.15) discard; }
      ${lush ? 'float gg=dot(diffuseColor.rgb,vec3(.3,.55,.15)); diffuseColor.rgb=mix(mix(vec3(gg)*vec3(1.04,.98,.86),diffuseColor.rgb,.5),diffuseColor.rgb*1.05,vL);' : ''}`)
      .replace('#include <opaque_fragment>', 'outgoingLight*=vCl;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'flora' + lush; return m;
};
export const matLush = mk('folha'), matSolid = mk('');          // matSolid serve também para construções

// ---------- espécies ----------
const G1 = 0x5fa64a, G2 = 0x3f8a42, G3 = 0x79bb50, DK = 0x2f6e3c, BR = 0x7a5638, BR2 = 0x94704c, GY = 0xa79a86;
const sw = k => ({ sway: (x, y) => Math.max(0, y) * k });
const canopy = (list, col, o = {}) => list.map(([x, y, z, r], i) => blob(r, col[i % col.length], { seed: i * 3 + (o.seed || 1), flat: o.flat || .78, sway: o.sway ?? .5, col2: o.col2, rough: .2 }).translate(x, y, z));
const spin = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * TAU, i));
const palmLeaf = (len, wid, col, o) => leaf(len, wid, col, { droop: 1.25, fold: .35, n: 5, lift: .75, sway: 1.4, ...o });
// a mesma palmeira vista de longe: um quarto dos triângulos
const palmaLonge = (h, lean, n, len, col, trunk, r) => { const m = [Math.sin(.7) * lean, h * .5, 0], p = [Math.sin(1.4) * lean, h, 0]; return join([limb([0, 0, 0], m, r * 1.25, r, trunk, 4), limb(m, p, r, r * .75, trunk, 4), spin(n, (a, i) => palmLeaf(len * (.85 + (i % 3) * .1), 1, i & 1 ? col : G1, { lift: .5 + (i % 3) * .28, n: 3 }).rotateY(a + (i % 2) * .2).translate(...p))]); };
const palm = (h, lean, n, len, col, trunk, r = .2) => { const P = []; for (let i = 0; i <= 6; i++) { const t = i / 6; P.push([Math.sin(t * 1.4) * lean, h * t, 0]); } const top = P[6]; return [tube(P, t => r * (1.25 - t * .5), trunk, 6), spin(n, (a, i) => palmLeaf(len * (.85 + (i % 3) * .1), .85, i & 1 ? col : G1, { lift: .5 + (i % 3) * .28 }).rotateY(a + (i % 2) * .2).translate(...top)), top]; };
const nut = (n, r, col, x, y, z, sp = .3) => spin(n, a => ball(r, col, { d: 0 }).translate(x + Math.cos(a) * sp, y, z + Math.sin(a) * sp));

export const SPECIES = {
  jatoba: { r: .75, g: () => join([limb([0, -.5, 0], [.1, 5.2, 0], .62, .4, BR, 7), spin(4, a => limb([Math.cos(a) * .8, -.4, Math.sin(a) * .8], [0, 1.3, 0], .16, .28, BR, 4)), limb([.1, 4.4, 0], [2.2, 7, .4], .26, .12, BR), limb([.1, 4.8, 0], [-1.9, 7.2, -.8], .25, .12, BR), limb([.1, 5, 0], [.1, 7.6, 1.6], .22, .1, BR), canopy([[0, 8.6, 0, 2.7], [2.4, 7.7, .5, 1.95], [-2.2, 7.8, -.8, 2.1], [.4, 7.6, 2.1, 1.8], [-.3, 7.9, -2.2, 1.7]], [G2, 0x4a9445, DK], { sway: .6, col2: 0x7cba55 })]) },
  mata: { r: .6, g: () => join([limb([0, -.5, 0], [-.2, 9, .2], .5, .3, 0x8b7a63, 7), spin(5, a => limb([Math.cos(a) * 1.1, -.5, Math.sin(a) * 1.1], [0, 2.2, 0], .1, .22, 0x8b7a63, 4)), limb([-.2, 8, .2], [1.6, 10.6, 0], .18, .08, 0x8b7a63), limb([-.2, 8, .2], [-1.7, 10.4, .9], .18, .08, 0x8b7a63), canopy([[0, 11.6, 0, 2.5], [1.9, 10.9, .2, 1.8], [-1.9, 10.8, 1, 1.9], [.2, 10.7, -1.9, 1.7]], [0x357a3d, DK, 0x468f45], { flat: .62, sway: .7, col2: 0x62a64c }), spin(3, a => tube([[Math.cos(a) * 1.6, 10.4, Math.sin(a) * 1.6], [Math.cos(a) * 1.9, 7.5, Math.sin(a) * 1.7], [Math.cos(a) * 1.7, 5.2, Math.sin(a) * 1.9]], .035, 0x5a7a3a, 3, { sway: .5 }))]) },
  embauba: { r: .3, g: () => join([limb([0, -.3, 0], [.2, 6.4, 0], .19, .11, 0xc9c0ae, 6), [[1.1, 7.2, .3], [-.9, 7, -.5], [.1, 7.9, .1]].map(p => [limb([.2, 6, 0], p, .08, .05, 0xc9c0ae, 4), spin(8, a => leaf(1.15, .5, 0x8bb870, { droop: .8, lift: .35, sway: .7, col2: 0xcfe0bc }).rotateY(a).translate(...p))])]) },
  jucara: { r: .22, f: () => palmaLonge(7.4, .5, 7, 2.4, G2, 0xa79c8a, .13), g: () => { const [t, l, p] = palm(7.4, .5, 9, 2.3, G2, 0xa79c8a, .13); return join([t, l, limb([p[0], p[1] - .8, 0], p, .14, .1, 0x7fae4e), nut(6, .09, 0x3a2348, p[0], p[1] - 1, 0, .34)]); } },
  buriti: { r: .34, f: () => { const [, , p] = palm(8, .15, 1, 1, G1, 0x9c8a72, .3); return join([limb([0, 0, 0], p, .37, .24, 0x9c8a72, 5), spin(9, (a, i) => { const L = 1.5, e = .15 + (i % 3) * .42; return spin(3, b => leaf(1.1, .5, i & 1 ? 0x7cab4c : 0x5f9a45, { droop: .8, sway: .8, n: 2 }).rotateX(-e * .7).rotateY((b / TAU - .33) * 2.4).translate(0, Math.sin(e) * L, Math.cos(e) * L).rotateY(a).translate(...p)); }), cone(.3, .5, 0xa8432c, 5).translate(p[0], p[1] - .5, 0)]); }, g: () => { const [t, , p] = palm(8, .15, 1, 1, G1, 0x9c8a72, .3); return join([t, spin(9, (a, i) => { const L = 1.5, e = .15 + (i % 3) * .42; return [limb([0, 0, 0], [0, Math.sin(e) * L, Math.cos(e) * L], .035, .025, 0x8aa34a, 3), spin(5, b => leaf(1.08, .3, i & 1 ? 0x7cab4c : 0x5f9a45, { droop: .8, sway: .8, n: 2 }).rotateX(-e * .7).rotateY((b / TAU - .5) * 2.7).translate(0, Math.sin(e) * L, Math.cos(e) * L))].flat().map(g => g.rotateY(a).translate(...p)); }), nut(8, .15, 0xa8432c, p[0], p[1] - .5, 0, .5)]); } },
  coqueiro: { r: .26, fruit: 'coco', f: () => palmaLonge(6.8, 1.9, 8, 2.8, 0x6fae48, 0xa8937a, .2), g: () => { const [t, l, p] = palm(6.8, 1.9, 11, 2.7, 0x6fae48, 0xa8937a, .2); return join([t, l, nut(5, .2, 0x8a9a3c, p[0], p[1] - .25, 0, .28)]); } },
  araucaria: { r: .42, fruit: 'pinhao', f: () => join([limb([0, -.5, 0], [0, 9.6, 0], .42, .2, 0x7d6250, 4), [[7.6, 2.5, 8], [8.7, 2.9, 9], [9.8, 2.2, 7]].map(([y, L, n], k) => spin(n, a => { const x = Math.cos(a + k), z = Math.sin(a + k); return cone(.8, .62, k & 1 ? 0x357050 : 0x427f64, 5).translate(x * L, y + 1, z * L); })), [8.1, 9.4, 10.2].map((y, k) => cone([2.3, 2.7, 2][k], .5, 0x4f5f48, 6).rotateX(Math.PI).translate(0, y + .1, 0))]), g: () => join([limb([0, -.5, 0], [0, 9.6, 0], .42, .2, 0x7d6250, 7), [[7.6, 2.5, 8], [8.7, 2.9, 9], [9.8, 2.2, 7]].map(([y, L, n], k) => spin(n, a => { const x = Math.cos(a + k), z = Math.sin(a + k); return [limb([0, y, 0], [x * L, y + .75, z * L], .09, .05, 0x7d6250, 4), blob(.58, k & 1 ? 0x2c6248 : 0x38725a, { flat: .55, seed: k + a, sway: .4, d: 0, rough: .1, col2: 0x5a9470 }).translate(x * L, y + .95, z * L), k === 1 && blob(.46, 0x2c6248, { flat: .5, seed: a, sway: .3, d: 0, rough: .1, col2: 0x4f8a66 }).translate(x * L * .62, y + .6, z * L * .62)]; })), nut(5, .16, 0x9a6a3c, 0, 9, 0, 1.3)]) },
  ipe: { r: .34, petal: 0xffcf3a, g: () => ipe([0xffc928, 0xf5b016, 0xffdc58]) }, iperoxo: { r: .34, petal: 0xe08ad8, g: () => ipe([0xd873c8, 0xc25fb8, 0xeba0dc]) },
  quaresmeira: { r: .3, petal: 0xa66ae0, g: () => join([limb([0, -.3, 0], [.2, 2.6, 0], .22, .13, BR, 6), limb([.2, 2.2, 0], [1, 3.7, .3], .1, .05, BR), limb([.2, 2.2, 0], [-.9, 3.6, -.3], .1, .05, BR), canopy([[0, 4.2, 0, 1.35], [1.1, 3.8, .3, 1], [-1.1, 3.8, -.3, 1.05], [.1, 3.7, 1, .9]], [0x9c5fd6, 0x4a8a45, 0xb67ae8], { sway: .5 })]) },
  torto: { r: .3, g: () => join([tube([[0, -.3, 0], [.35, .9, .1], [-.1, 1.8, .25], [.6, 2.8, 0], [.4, 3.4, -.3]], t => .24 - t * .12, 0x6b4c38, 6), tube([[-.1, 1.8, .25], [-1.1, 2.5, .3], [-1.3, 3.2, .6]], t => .13 - t * .06, 0x6b4c38, 5), canopy([[.6, 3.9, -.3, 1.05], [-1.35, 3.6, .7, .8], [1.4, 3.4, .1, .65]], [0x8aa24a, 0x9cae52], { sway: .4, flat: .62, col2: 0xb9c468 })]) },
  mangueira: { r: .5, fruit: 'manga', g: () => join([limb([0, -.4, 0], [0, 2.3, 0], .45, .34, BR, 7), limb([0, 2, 0], [1.4, 3.5, .3], .22, .12, BR), limb([0, 2, 0], [-1.3, 3.5, -.4], .22, .12, BR), canopy([[0, 4.7, 0, 2.2], [1.7, 4.1, .4, 1.6], [-1.6, 4.1, -.5, 1.65], [.1, 3.9, 1.6, 1.4], [0, 3.9, -1.7, 1.4]], [DK, G2, 0x3a7f3e], { sway: .4, col2: 0x5fa64a }), [[1.9, 2.9, 1.2], [-1.8, 2.8, .9], [.4, 2.6, 2.3], [-.7, 2.7, -2.3], [2.3, 3, -.8], [-2.5, 3, -1]].map(p => [ball(.2, 0xf08a2c, { col2: 0xd9483a }).scale(1, 1.25, 1).translate(...p)])]) },
  cajueiro: { r: .4, fruit: 'caju', g: () => join([tube([[0, -.3, 0], [.4, .8, .1], [1.3, 1.6, .2]], t => .3 - t * .12, BR2, 6), tube([[.4, .8, .1], [-.6, 1.8, -.3]], t => .2 - t * .08, BR2, 5), canopy([[1.2, 2.6, .2, 1.35], [-.7, 2.7, -.4, 1.25], [.3, 3, .5, 1.3]], [0x6cab4a, 0x5a9a44], { sway: .4, flat: .65, col2: 0x8cc25e }), [[1.8, 1.8, .9], [-.9, 1.8, .7], [.5, 1.9, 1.5], [.2, 1.9, -1.2], [2.2, 2, -.4]].map(p => [ball(.17, 0xf0563a, { col2: 0xffc040, d: 1 }).scale(1, 1.3, 1).translate(...p), ball(.07, 0x7a6a4a, { d: 0 }).translate(p[0], p[1] - .25, p[2])])]) },
  jabuticabeira: { r: .34, fruit: 'jabuticaba', g: () => { const r = rng(8); const tr = [[[0, -.3, 0], [.2, 1.3, 0], [.7, 2.5, .2]], [[0, -.2, 0], [-.4, 1.4, .2], [-.8, 2.5, -.2]], [[.05, 0, 0], [0, 1.4, -.4], [.1, 2.5, -.7]]]; return join([tr.map(t => tube(t, k => .17 - k * .07, 0xb59a7c, 6)), tr.map(t => Array.from({ length: 11 }, () => { const s = r() < .5 ? 0 : 1, k = r(), a = r() * 6.28; return ball(.085, 0x2e1b3c, { d: 0 }).translate(t[s][0] + (t[s + 1][0] - t[s][0]) * k + Math.cos(a) * .17, .35 + (t[s][1] + (t[s + 1][1] - t[s][1]) * k) * .85, t[s][2] + (t[s + 1][2] - t[s][2]) * k + Math.sin(a) * .17); })), canopy([[0, 3.2, 0, 1.25], [.8, 2.9, .3, .9], [-.8, 2.9, -.3, .95]], [0x4b9447, 0x3f8541], { sway: .4, col2: 0x78b858 })]); } },
  goiabeira: { r: .26, fruit: 'goiaba', g: () => join([tube([[0, -.3, 0], [.2, 1.1, 0], [-.1, 2.2, .2]], t => .15 - t * .05, 0xc09a78, 6), limb([.2, 1.1, 0], [1, 2.2, .1], .09, .05, 0xc09a78), canopy([[-.1, 2.8, .2, 1.15], [.9, 2.5, .1, .85], [-.8, 2.5, -.2, .8]], [0x7db55a, 0x6aa64e], { sway: .4, col2: 0xa3cf74 }), [[1.1, 1.75, .6], [-.6, 1.8, .8], [.3, 1.8, 1], [-.9, 1.8, -.6], [.5, 1.8, -.8]].map(p => ball(.14, 0xd8d860, { col2: 0x9cc24a }).translate(...p))]) },
  pitangueira: { r: .3, fruit: 'pitanga', g: () => join([limb([0, -.2, 0], [.1, .9, 0], .1, .07, BR2), canopy([[0, 1.35, 0, .85], [.5, 1.1, .3, .55], [-.5, 1.1, -.2, .6]], [0x5ea54a, 0x4c9444], { sway: .3, col2: 0xb05a3c }), [[.6, 1, .65], [-.3, 1.2, .8], [.85, 1.35, -.1], [-.85, 1.1, .3], [.1, 1.1, -.85], [0, 1.9, .5]].map(p => ball(.09, 0xe03a2c, { d: 0 }).translate(...p))]) },
  maracuja: { r: .3, fruit: 'maracuja', g: () => join([[[-1, 0], [1, 0]].map(([x]) => limb([x, -.3, 0], [x, 2, 0], .07, .06, BR)), box(2.3, .07, .07, BR).translate(0, 2, 0), box(2.3, .05, .05, BR).translate(0, 1.2, 0), canopy([[-.7, 1.9, 0, .5], [0, 2, .05, .55], [.7, 1.85, 0, .5], [-.35, 1.3, 0, .4], [.5, 1.25, 0, .38]], [0x62a64a, 0x4f9545], { flat: .7, sway: .2 }), [[-.6, 1.3, .35], [.1, 1.45, .45], [.6, 1.1, .35], [-.2, .95, .3]].map(p => ball(.13, 0xe8c040).translate(...p)), [[.35, 1.95, .5], [-.7, 1.75, .45]].map(p => [cone(.13, .1, 0x8a5fd0, 8).rotateX(-1.4).translate(...p), ball(.05, 0xf4f0ff, { d: 0 }).translate(p[0], p[1], p[2] + .08)])]) },
  cupuacu: { r: .3, fruit: 'cupuacu', g: () => join([limb([0, -.3, 0], [.1, 2.6, 0], .16, .09, BR, 6), [[1.2, 3.1, .3], [-1.1, 3.2, -.3], [.2, 3.7, .9], [0, 3.4, -1.1]].map(p => [limb([.1, 2.2, 0], p, .07, .03, BR, 4), spin(5, a => leaf(1, .36, 0x4a8a45, { droop: 1, lift: .1, sway: .5, n: 3 }).rotateY(a).translate(...p))]), [[.9, 2.4, .3], [-.8, 2.5, -.2], [.1, 2.7, .7]].map(p => [limb(p, [p[0], p[1] + .4, p[2]], .02, .02, BR, 3), ball(.2, 0x8f6440).scale(1, 1.5, 1).translate(p[0], p[1] - .2, p[2])])]) },
  bananeira: { r: .3, fruit: 'banana', g: () => join([limb([0, -.2, 0], [.05, 2.3, 0], .2, .13, 0x9ab060, 7), spin(7, (a, i) => palmLeaf(2.1, .85, i & 1 ? 0x78bc4c : 0x5fa844, { droop: .95, lift: 1 - (i % 3) * .25, fold: .12, sway: 1 }).rotateY(a).translate(.05, 2.25, 0)), limb([.05, 2.2, 0], [.8, 1.75, .1], .05, .04, 0x6a8a3a), spin(7, a => ball(.09, 0xf2ce3c, { d: 0 }).scale(1, 2, 1).translate(.8 + Math.cos(a) * .16, 1.6, .1 + Math.sin(a) * .16)), spin(6, a => ball(.08, 0xd8c040, { d: 0 }).scale(1, 2, 1).translate(.8 + Math.cos(a) * .14, 1.38, .1 + Math.sin(a) * .14)), ball(.12, 0x8a2f4c).scale(1, 1.5, 1).translate(.8, 1, .1)]) },
  laranjeira: { r: .34, fruit: 'laranja', g: () => join([limb([0, -.3, 0], [.05, 1.6, 0], .2, .14, BR, 6), canopy([[0, 2.7, 0, 1.3], [.8, 2.4, .3, .85], [-.8, 2.4, -.2, .9]], [0x3f8f42, 0x357f3c], { sway: .35, col2: 0x6cb552 }), [[1.05, 2, .8], [-.7, 1.9, .9], [.2, 2.1, 1.35], [-1.2, 2.2, -.3], [.6, 2, -1.1], [-.2, 3.1, 1.1], [1.3, 2.7, -.2]].map(p => ball(.17, 0xff9a2c).translate(...p))]) },
  pequizeiro: { r: .32, fruit: 'pequi', g: () => join([tube([[0, -.3, 0], [-.3, .9, .1], [.2, 1.9, -.1]], t => .26 - t * .1, 0x7a5a42, 6), limb([-.3, .9, .1], [-1.2, 2, .3], .13, .07, 0x7a5a42), canopy([[.3, 2.7, -.1, 1.2], [-1.2, 2.5, .3, .9], [1.2, 2.3, .2, .75]], [0x6e9a48, 0x5f8a40], { sway: .35, flat: .7, col2: 0xa0bc60 }), [[.9, 1.8, .8], [-1.1, 1.8, .8], [.1, 1.8, 1], [.6, 1.8, -.9], [-1.4, 1.8, -.2]].map(p => ball(.15, 0xd8c43a, { col2: 0x8aa040 }).translate(...p))]) },
  bambu: { r: .8, f: () => { const r = rng(4); return join(Array.from({ length: 8 }, () => { const x = (r() - .5) * 1.5, z = (r() - .5) * 1.5, h = 5 + r() * 3.5, lx = x * 1.6 + (r() - .5) * 1.4, lz = z * 1.6 + (r() - .5) * 1.4; return [limb([x, -.2, z], [lx, h, lz], .09, .05, r() < .5 ? 0x8fb14e : 0xa9b85a, 3, { sway: .25 }), Array.from({ length: 5 }, (_, i) => leaf(.8, .15, 0x86bd52, { sway: 1, n: 1, droop: 1 }).rotateY(r() * 6.28).translate(x + (lx - x) * (.4 + i * .14), h * (.5 + i * .12), z + (lz - z) * (.4 + i * .14)))]; })); }, g: () => { const r = rng(4); return join(Array.from({ length: 8 }, () => { const x = (r() - .5) * 1.5, z = (r() - .5) * 1.5, h = 5 + r() * 3.5, lx = x * 1.6 + (r() - .5) * 1.4, lz = z * 1.6 + (r() - .5) * 1.4; return [tube([[x, -.2, z], [x + (lx - x) * .25, h * .5, z + (lz - z) * .25], [lx, h, lz]], t => .085 - t * .045, r() < .5 ? 0x8fb14e : 0xa9b85a, 5, { sway: .25 }), Array.from({ length: 5 }, (_, i) => leaf(.8, .15, 0x86bd52, { sway: 1, n: 2, droop: 1 }).rotateY(r() * 6.28).translate(x + (lx - x) * (.4 + i * .14), h * (.5 + i * .12), z + (lz - z) * (.4 + i * .14)))]; })); } },
  samambaia: { r: 0, f: () => join(spin(6, (a, i) => leaf(1.05, .44, i & 1 ? 0x4e9a46 : 0x64b050, { droop: 1.3, lift: 1, sway: .6, n: 2 }).rotateY(a))), g: () => join(spin(8, (a, i) => leaf(1.05, .36, i & 1 ? 0x4e9a46 : 0x64b050, { droop: 1.3, lift: 1, sway: .6 }).rotateY(a))) },
  helico: { r: 0, f: () => join([spin(5, (a, i) => leaf(1.6, .5, i & 1 ? 0x3f8d45 : 0x57a54b, { droop: .5, lift: 1.25, sway: .6, n: 2 }).rotateY(a)), cone(.15, .7, 0xe0432c, 4).translate(0, 1.3, .1)]), g: () => join([spin(6, (a, i) => leaf(1.6, .42, i & 1 ? 0x3f8d45 : 0x57a54b, { droop: .5, lift: 1.25, sway: .6 }).rotateY(a)), [0, 1, 2, 3].map(i => cone(.09, .32, i & 1 ? 0xf0b030 : 0xe0432c, 4).rotateZ(i & 1 ? 1 : -1).translate(i & 1 ? -.12 : .12, 1.05 + i * .14, .1)), limb([0, 0, .1], [0, 1.6, .1], .03, .02, 0xc84030, 3)]) },
  bromelia: { r: 0, f: () => join([spin(6, (a, i) => leaf(.7, .22, i & 1 ? 0x6fb458 : 0x4f9a4a, { droop: 1.1, lift: 1.05, n: 2, col2: 0xc84a4a }).rotateY(a)), cone(.14, .4, 0xe8395a, 3).translate(0, .4, 0)]), g: () => join([spin(9, (a, i) => leaf(.7, .16, i & 1 ? 0x6fb458 : 0x4f9a4a, { droop: 1.1, lift: 1.05, n: 3, col2: 0xc84a4a }).rotateY(a)), cone(.12, .4, 0xe8395a, 5).translate(0, .4, 0)]) },
  arbusto: { r: 0, g: () => join(canopy([[0, .45, 0, .75], [.55, .35, .2, .5], [-.5, .35, -.2, .55]], [0x5fa54a, 0x4d9343], { sway: .25, col2: 0x86c25a })) },
  hortensia: { r: 0, f: () => join([blob(.72, 0x4d9343, { d: 0, flat: .8, sway: .2, rough: .1 }).translate(0, .4, 0), blob(.5, 0x4d9343, { d: 0, flat: .8, sway: .2, rough: .1 }).translate(.45, .3, .3), [[0, 1, .1], [.45, .75, .35], [-.42, .8, .2], [-.1, .8, -.5], [.55, .7, -.2]].map((p, i) => ball(.27, [0x7f9cf0, 0xa58af0, 0x8fb8f8][i % 3], { d: 0, jit: .2 }).translate(...p))]), g: () => join([canopy([[0, .4, 0, .7], [.45, .3, .3, .45]], [0x4d9343], { sway: .2 }), [[0, 1, .1], [.45, .75, .35], [-.42, .8, .2], [.1, .75, .65], [-.1, .8, -.5], [.55, .7, -.2]].map((p, i) => ball(.23, [0x7f9cf0, 0xa58af0, 0x8fb8f8][i % 3], { jit: .2 }).translate(...p))]) },
  mandacaru: { r: .3, g: () => join([cyl(.24, .26, 3, 0x4f8a55, 6, { jit: .1 }).translate(0, 1.3, 0), limb([0, 1.1, 0], [.8, 1.3, 0], .16, .16, 0x4f8a55, 6), limb([.8, 1.2, 0], [.85, 2.5, 0], .17, .15, 0x4f8a55, 6), limb([0, 1.5, 0], [-.7, 1.7, .1], .15, .15, 0x4f8a55, 6), limb([-.7, 1.6, .1], [-.72, 2.3, .1], .15, .13, 0x4f8a55, 6), ball(.13, 0xf06a8a, { d: 0 }).translate(0, 2.9, 0), ball(.1, 0xf06a8a, { d: 0 }).translate(.85, 2.6, 0)]) },
  cupim: { r: .7, top: 1.5, g: () => join([blob(.85, 0xb06a44, { flat: 1.5, seed: 3, rough: .16, col2: 0xcf8d5e }).translate(0, .55, 0), blob(.5, 0xb87048, { flat: 1.3, seed: 5, rough: .2 }).translate(.6, .2, .25)]) },
  capimdourado: { r: 0, f: () => join(spin(6, (a, i) => cone(.05, 1.25 + (i % 3) * .15, 0xf2cf66, 3, { sway: (x, y) => (y + .6) * .4 }).rotateX(Math.PI).translate(0, .62, 0).rotateZ(-.28).rotateY(a))), g: () => join(spin(9, (a, i) => [limb([0, 0, 0], [Math.cos(a) * .35, 1.05 + (i % 3) * .15, Math.sin(a) * .35], .014, .01, 0xe8bf4e, 3, { sway: .5 }), cone(.05, .16, 0xffe08a, 4, { sway: .5 }).translate(Math.cos(a) * .35, 1.12 + (i % 3) * .15, Math.sin(a) * .35)])) },
  semprviva: { r: 0, f: () => join(spin(8, (a, i) => cone(.075, .12, 0xfff6e4, 4).translate(Math.cos(a) * (.1 + (i % 3) * .1), .58 + (i % 2) * .12, Math.sin(a) * (.1 + (i % 3) * .1)))), g: () => join(spin(8, (a, i) => { const x = Math.cos(a) * (.1 + (i % 3) * .1), z = Math.sin(a) * (.1 + (i % 3) * .1); return [limb([x * .3, 0, z * .3], [x, .55 + (i % 2) * .12, z], .012, .01, 0x8aa35c, 3), ball(.055, 0xfff6e4, { d: 0 }).translate(x, .58 + (i % 2) * .12, z)]; })) },
  taboa: { r: 0, f: () => join(spin(5, (a, i) => { const x = Math.cos(a) * .22, z = Math.sin(a) * .22, h = 1.3 + (i % 3) * .3; return [cone(.045, h + .5, 0x7da650, 3, { sway: .3 }).translate(x, (h - .5) / 2, z), i % 2 ? cyl(.06, .06, .32, 0x7a4a2c, 3, { sway: .4 }).translate(x, h - .1, z) : leaf(1.5, .13, 0x86b856, { lift: 1.4, droop: .4, sway: .5, n: 2 }).rotateY(a)]; })), g: () => join(spin(7, (a, i) => { const x = Math.cos(a) * .22, z = Math.sin(a) * .22, h = 1.3 + (i % 3) * .3; return [limb([x * .6, -.5, z * .6], [x, h, z], .025, .015, 0x7da650, 3, { sway: .4 }), i % 2 ? cyl(.055, .055, .32, 0x7a4a2c, 5, { sway: .4 }).translate(x, h - .1, z) : leaf(1.5, .1, 0x86b856, { lift: 1.4, droop: .4, sway: .5, n: 3 }).rotateY(a)]; })) },
  vitoria: { r: 0, water: true, g: () => { const d = new T.CylinderGeometry(1.15, 1, .07, 14, 1); return join([paint(d, 0x5fae52, { jit: .1 }), tor(1.13, .07, 0x9ab84a, 4, 14).rotateX(Math.PI / 2).translate(0, .08, 0), spin(6, a => box(.03, .02, 1, 0x7cc264).translate(0, .045, .5).rotateY(a)), spin(7, a => cone(.1, .32, 0xffd6e6, 4).rotateX(.6).translate(0, .22, .1).rotateY(a).translate(1.35, .02, .4)), ball(.08, 0xffd24a, { d: 0 }).translate(1.35, .25, .4)]); } },
  mangue: { r: .4, g: () => join([limb([0, 1.1, 0], [.2, 3, 0], .16, .1, 0x8a6a4e, 5), spin(7, a => tube([[Math.cos(a) * 1.2, -.6, Math.sin(a) * 1.2], [Math.cos(a) * .7, .75, Math.sin(a) * .7], [0, 1.3, 0]], .06, 0x8a6a4e, 4)), canopy([[.2, 3.6, 0, 1.3], [1, 3.2, .4, .9], [-.8, 3.2, -.3, 1]], [0x4c9048, 0x5fa24f], { sway: .4, flat: .7 })]) },
  pedra: { r: .85, top: .95, solid: true, g: () => join([blob(1, 0x9d948a, { flat: .8, seed: 2, rough: .22, col2: 0xb6ada0 }).translate(0, .15, 0), blob(.5, 0x8d857c, { flat: .7, seed: 6 }).translate(.85, -.05, .4)]) },
  pedrona: { r: 1.9, top: 2.5, solid: true, g: () => join([blob(2.1, 0x948b81, { flat: 1, seed: 9, rough: .17, col2: 0xb8ae9f }).translate(0, .6, 0), blob(1.1, 0x877f76, { seed: 4, flat: .8 }).translate(1.8, .1, .7)]) },
  pedrave: { r: .85, top: .95, solid: true, g: () => join([blob(1, 0x7d8274, { flat: .8, seed: 2, rough: .22, col2: 0x6fa052 }).translate(0, .15, 0), blob(.55, 0x747a6a, { flat: .7, seed: 7, col2: 0x7cab58 }).translate(-.8, 0, .4)]) },
  tronco: { r: .5, top: .75, solid: true, g: () => join([cyl(.42, .46, 2.6, 0x7a5a3e, 8, { jit: .15 }).rotateZ(Math.PI / 2).translate(0, .3, 0), cyl(.34, .34, .04, 0xd8b484, 8).rotateZ(Math.PI / 2).translate(1.31, .3, 0), blob(.3, 0x6fa84c, { flat: .4 }).translate(-.4, .72, 0), [[.3, .75, .2], [.6, .72, -.1]].map(p => [cyl(.03, .04, .14, 0xfff0dc, 5).translate(...p), cone(.12, .1, 0xd9503c, 7).translate(p[0], p[1] + .1, p[2])])]) },
  cogumelo: { r: 0, solid: true, g: () => join([[0, 0, 0, 1], [.25, 0, .15, .7], [-.18, 0, .2, .55]].map(([x, , z, s]) => [cyl(.04 * s, .06 * s, .24 * s, 0xf5ead4, 5).translate(x, .12 * s, z), cone(.17 * s, .14 * s, 0xe0533c, 8).translate(x, .28 * s, z)])) },
  concha: { r: 0, solid: true, g: () => join([cone(.12, .2, 0xffd9c4, 7).rotateX(1.2).translate(0, .05, 0), ball(.08, 0xf5b8a8, { d: 0 }).translate(.35, .03, .2)]) },
  caraguata: { r: 0, f: () => join(spin(6, (a, i) => leaf(.9, .15, i & 1 ? 0x7fae62 : 0x9cc074, { droop: .5, lift: .95, n: 2, sway: .15 }).rotateY(a))), g: () => join(spin(9, (a, i) => leaf(.9, .1, i & 1 ? 0x7fae62 : 0x9cc074, { droop: .5, lift: .95, n: 3, sway: .15 }).rotateY(a))) },
};
function ipe(cols) { return join([tube([[0, -.3, 0], [.15, 1.6, .1], [-.05, 3, 0]], t => .28 - t * .1, 0x8a7058, 6), limb([0, 2.6, 0], [1.5, 4.5, .3], .13, .06, 0x8a7058), limb([0, 2.6, 0], [-1.4, 4.4, -.5], .13, .06, 0x8a7058), limb([0, 2.8, 0], [.2, 4.8, 1.3], .11, .05, 0x8a7058), canopy([[0, 5.6, 0, 1.6], [1.6, 5, .4, 1.25], [-1.5, 5, -.6, 1.3], [.2, 5.1, 1.5, 1.15], [0, 5, -1.5, 1.1]], cols, { flat: .74, sway: .5 }), spin(9, (a, i) => box(.16, .02, .16, cols[i % 3]).rotateY(a * 3).translate(Math.cos(a) * (1 + i % 3 * .6), .06, Math.sin(a) * (1 + i % 3 * .6)))]); }

// ---------- plantio ----------
export const inst = {}, trees = [];                      // trees: pés de fruta com que dá para interagir
const sets = [], buckets = {}, BK = 40; export const colliders = new Map();
const ck = (x, z) => ((x / 8 + 200) | 0) * 1000 + ((z / 8 + 200) | 0);
export const muros = [];   // paredes para a câmera: { x, z, r, y0, y1 }
export function addCollider(c) { c.r = c.r || .5; const n = Math.ceil(c.r / 8); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const k = ck(c.x + a * 8, c.z + b * 8); let l = colliders.get(k); if (!l) colliders.set(k, l = []); l.push(c); } return c; }
export function removeCollider(c) { for (const l of colliders.values()) { const i = l.indexOf(c); if (i >= 0) l.splice(i, 1); } }
export const near = (x, z) => colliders.get(ck(x, z)) || [];
const keepouts = []; export const keepout = (x, z, r) => keepouts.push([x, z, r]);
export const blocked = (x, z, pad, orla) => { for (const k of keepouts) if (!(orla && k[2] === 58) && Math.abs(x - k[0]) < k[2] + pad && dist2(x, z, k[0], k[1]) < k[2] + pad) return true; return false; };
export function plant(sp, x, z, s = 1, ry = 0, y = null, tilt = 0) {
  const S = SPECIES[sp]; const w = { sp, x, z, y: y ?? height(x, z) - (S.water ? 0 : .08), s, ry, tilt }; (inst[sp] ||= []).push(w);
  if (S.r) w.col = addCollider({ x, z, r: S.r * s, y: w.y, copa: /mangueira|jatoba|ipe|mata$|cajueiro|araucaria|torto|quaresmeira|jabuticabeira/.test(sp), top: S.top ? w.y + S.top * s : 1e9 });
  if (S.fruit) { w.fruit = S.fruit; w.full = 1; trees.push(w); } if (sets.length) late(w); return w;
}
// [espécie, chance, declive máx., escala, agrupamento]
const TABLE = [
  [['mangueira', .012, .4, .9, .1], ['jatoba', .026, .5, .8, .2], ['ipe', .028, .5, .9, .2], ['iperoxo', .02, .5, .9, .2], ['goiabeira', .014, .4, 1, 0], ['pitangueira', .016, .5, 1, 0], ['laranjeira', .009, .4, 1, 0], ['bananeira', .006, .4, 1, .4], ['arbusto', .2, .6, 1, .4], ['bambu', .035, .4, .9, .55], ['pedra', .06, .8, .8, .1], ['hortensia', .05, .5, 1, .5], ['tronco', .03, .3, 1, 0]],
  [['mata', .26, .9, .95, .3], ['jatoba', .1, .8, 1, .2], ['jucara', .24, .8, 1, .2], ['embauba', .1, .8, 1, .1], ['quaresmeira', .07, .7, 1, .2], ['samambaia', .75, 1.1, 1.1, .1], ['helico', .4, .9, 1, .3], ['bromelia', .25, 1.1, 1, .2], ['bananeira', .05, .5, 1, .4], ['cupuacu', .05, .5, 1.1, 0], ['pedrave', .16, 1.2, 1, .1], ['cogumelo', .25, .7, 1.3, .4], ['tronco', .07, .4, 1.1, 0], ['bambu', .05, .5, 1, .6]],
  [['torto', .2, .6, 1, .05], ['ipe', .05, .5, .85, .1], ['cajueiro', .035, .4, 1, 0], ['pequizeiro', .03, .4, 1, 0], ['cupim', .09, .4, 1, .1], ['mandacaru', .07, .6, 1, .1], ['capimdourado', .5, .6, 1, .3], ['semprviva', .4, .6, 1.2, .3], ['pedra', .1, 1.2, .9, .1], ['caraguata', .22, .7, 1, .1], ['buriti', .02, .3, 1, .7], ['pedrona', .025, .7, .8, 0]],
  [['buriti', .13, .4, .95, .3], ['mangue', .06, .5, 1, .3], ['maracuja', .035, .3, 1, 0], ['taboa', .5, .6, 1.1, .3], ['iperoxo', .045, .4, .95, 0], ['arbusto', .16, .6, 1, .3], ['jatoba', .025, .4, .8, .2], ['caraguata', .12, .6, 1, .2]],
  [['araucaria', .2, .7, .95, .3], ['hortensia', .2, .8, 1.1, .4], ['pedra', .2, 1.4, 1.1, 0], ['pedrona', .05, 1.2, .9, 0], ['samambaia', .2, .9, .9, .4], ['quaresmeira', .06, .6, .9, .3], ['bromelia', .1, 1.2, .9, .2], ['arbusto', .16, .7, .9, .4], ['tronco', .035, .4, 1, 0]],
  [['coqueiro', .035, .45, 1, .4], ['mandacaru', .02, .5, .8, .2], ['caraguata', .1, .5, .9, .3], ['pedra', .015, .8, .8, 0], ['capimdourado', .06, .4, .8, .5], ['cajueiro', .008, .3, .9, 0]],
];
export function populate() {
  const w = [], st = 5.2; let s = {};
  for (let gz = Z0 + 6; gz < 396; gz += st) for (let gx = X0 + 6; gx < X1 - 6; gx += st) {
    const i = (gx / st) | 0, j = (gz / st) | 0; let r = rng(((i * 73856093) ^ (j * 19349663)) + 7);
    weights(gx, gz, w); let a = r(), b = 0; for (; b < 5; b++) { a -= w[b]; if (a < 0) break; }
    const edge = Math.abs(gx) > 352 || gz < -336;
    for (const [sp, ch, ms, sc, cl] of TABLE[b]) {
      const x = gx + r() * st, z = gz + r() * st, q = r(), v = r(), an = r() * TAU, S = SPECIES[sp];
      const grp = cl ? smooth(cl * .9 - .3, cl * .9 + .25, noise(x * .03, z * .03, sp.length * 7 + sp.charCodeAt(0)) * .5 + .5) * 1.7 : 1;
      if (q > ch * grp * (edge && S.r ? 1.25 : 1)) continue;
      if (blocked(x, z, S.r * sc + (S.r ? 1 : 0))) continue;
      const d = height(x, z) - water(x, z), wet = sp === 'taboa' || sp === 'mangue'; if (wet ? d > .5 || d < -.7 : d < .45) continue;
      slope(x, z, s); if (s.m > ms || isPath(x, z) > (S.r ? .02 : .4)) continue;
      const rr = S.r ? 2.2 + S.r : .8; let hit = false; if (S.r) for (const c of near(x, z)) if (dist2(x, z, c.x, c.z) < c.r + rr) { hit = true; break; } if (hit) continue;
      plant(sp, x, z, sc * (.8 + v * .45), an, null, S.solid ? s.m * .5 : 0);
    }
  }
  // praia: coqueiros e conchas
  const r = rng(77); for (let i = 0; i < 520; i++) { const x = X0 + 20 + r() * 760, z = 340 + r() * 46, h = height(x, z); if (h < .35 || blocked(x, z, 1)) continue; if (i % 3 === 0 && h > .8 && h < 5) { let ok = true; for (const c of near(x, z)) if (dist2(x, z, c.x, c.z) < 5) ok = false; if (ok) plant('coqueiro', x, z, .9 + r() * .3, r() * 6.28); } else plant('concha', x, z, .8 + r(), r() * 6.28); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 7 + (i % 3) * 5; const x = ISLE.x + Math.cos(a) * d, z = ISLE.z + Math.sin(a) * d; if (!blocked(x, z, 1.5) && height(x, z) > 1) plant(i % 3 ? 'coqueiro' : 'arbusto', x, z, 1, a); }
  // vitórias-régias e taboas nas águas paradas
  for (let i = 0; i < 1500; i++) { const x = -330 + r() * 260, z = 110 + r() * 240; if (waterId(x, z) !== PANT) continue; const d = water(x, z) - height(x, z); if (d > .35 && !blocked(x, z, 1) && noise(x * .06, z * .06, 3) > -.1) plant('vitoria', x, z, .6 + r() * .75, r() * 6.28, water(x, z) - .02); }
  for (const p of [[0, 0, 30], [-52, 128, 12], [214, 48, 11], [88, -62, 9], ...SPRINGS.map(s => [s.x, s.z, s.r])]) { const big = p[2] === 30, m = big ? 26 : 9; for (let i = 0; i < m; i++) { const a = r() * 6.28, d = p[2] * (.55 + r() * .3); if (p[0] === 232 && p[1] === 306) continue; const x = p[0] + Math.cos(a) * d, z = p[1] + Math.sin(a) * d; if (!big && !waterIsPond(x, z)) continue; const o = plant('vitoria', x, z, .45 + r() * .4, a, water(x, z) - .02); o.wid = waterId(x, z); } for (let i = 0; i < m * 2.2; i++) { const a = r() * 6.28, d = p[2] * (.9 + r() * .25), x = p[0] + Math.cos(a) * d, z = p[1] + Math.sin(a) * d, h = height(x, z) - water(x, z); if (h > -.6 && h < .55 && !blocked(x, z, .5) && isPath(x, z) < .1) plant('taboa', x, z, .7 + r() * .4, a); } }
}
const waterIsPond = (x, z) => { const i = waterId(x, z); return i > 0 && i < 12; };

// ---------- lotes de desenho ----------
const M4 = new T.Matrix4(), QT = new T.Quaternion(), EU = new T.Euler(), VP = new T.Vector3(), VS = new T.Vector3();
const cellOf = (s, o) => { const i = (o.x + 400) / BK | 0, j = (o.z + 400) / BK | 0, k = i * 100 + j; let l = s.map.get(k); if (!l) { s.map.set(k, l = { x: i * BK - 400 + BK / 2, z: j * BK - 400 + BK / 2, l: [] }); s.cells.push(l); } return l; };
const pose = o => { EU.set((o.tilt || 0) * Math.cos(o.ry), o.ry, (o.tilt || 0) * Math.sin(o.ry)); (o.m ||= new T.Matrix4()).compose(VP.set(o.x, o.y, o.z), QT.setFromEuler(EU), VS.setScalar(o.s)); };
let cena = null; const longeDe = (S, geo) => { const g = S.f ? S.f() : rala(geo); g.computeBoundingSphere(); if (!g.attributes.alt) g.setAttribute('alt', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(geo.boundingBox.max.y), 1)); return g; };
// plantado com o jogo já aberto (pomar, bosque, muda): entra no lote como qualquer outro
function late(o) { let s = sets.find(q => q.sp === o.sp); if (!s) s = lote(o.sp); else if (!o.m) { pose(o); cellOf(s, o).l.push(o); } lx = 1e9; }
export function build(scene) { cena = scene; for (const sp in inst) lote(sp); }
function lote(sp) {
    const S = SPECIES[sp], list = inst[sp], geo = S.g(); if (!geo.boundingSphere) geo.computeBoundingSphere(); geo.computeBoundingBox(); geo.setAttribute('alt', new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count).fill(geo.boundingBox.max.y), 1));
    const small = !S.r && !S.water, big = geo.boundingSphere.radius > 2.6;
    const cap = Math.min(list.length + 48, small ? 1400 : 1600);
    const me = new T.InstancedMesh(geo, S.solid ? matSolid : matLush, cap); me.frustumCulled = false; me.receiveShadow = !small; me.castShadow = !S.water; me.count = 0; me.name = sp; me.matrixAutoUpdate = false;
    const tri = geo.attributes.position.count / 3; let lo = null; if (S.r && big && tri > 330 || !S.r && S.f) { lo = new T.InstancedMesh(longeDe(S, geo), me.material, cap); lo.frustumCulled = false; lo.count = 0; lo.name = sp + '~'; lo.matrixAutoUpdate = false; cena.add(lo); }
    const set = { sp, me, lo, map: new Map(), cells: [], small, big, cap, shadowN: 0 };
    me.onBeforeShadow = () => { set.full = me.count; me.count = Math.min(set.shadowN, me.count); }; me.onAfterShadow = () => { me.count = set.full; };
    for (const o of list) { pose(o); cellOf(set, o).l.push(o); } cena.add(me); sets.push(set); return set;
}
let lx = 1e9, lz = 1e9, la = 9;
const cand = [];
export const dirty = () => { lx = 1e9; };
export function refresh(px, pz, cam, force) {
  const e = cam.matrixWorld.elements, fx = -e[8], fz = -e[10], L = Math.hypot(fx, fz) || 1, ax = fx / L, az = fz / L, a = Math.atan2(ax, az);
  if (!force && dist2(px, pz, lx, lz) < 5 && Math.abs(Math.atan2(Math.sin(a - la), Math.cos(a - la))) < .16) return;
  lx = px; lz = pz; la = a; const cosH = Math.cos(Math.min(1.45, Math.atan(Math.tan(cam.fov * .00873) * cam.aspect) + .42)), SR = [22, 27, 48][Q.level], far = U.uFar.value;
  for (const s of sets) {
    const R = s.small ? Math.min(far, [34, 58, 85][Q.level]) : s.big ? far : Math.min(far, [80, 105, 170][Q.level]); cand.length = 0;
    for (const c of s.cells) {
      if (dist2(c.x, c.z, px, pz) > R + BK * .8) continue;
      for (const o of c.l) { if (o.hide) continue; const dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz); if (d > R) continue; if (d > 16 && (dx * ax + dz * az) / d < cosH - (s.big ? 6 / d : 0) && d > SR) continue; o.d = d; cand.push(o); }
    }
    cand.sort((p, q) => p.d - q.d); let n = Math.min(cand.length, s.cap); if (s.lo) { const D = (s.small ? [13, 18, 46] : [34, 31, 84])[Q.level]; let k = n; while (k > 0 && cand[k - 1].d > D) k--; const A = s.lo.instanceMatrix.array, m = n - k; for (let i = 0; i < m; i++) cand[k + i].m.toArray(A, i * 16); s.lo.count = m; s.lo.visible = m > 0; if (m) { s.lo.instanceMatrix.clearUpdateRanges(); s.lo.instanceMatrix.addUpdateRange(0, m * 16); s.lo.instanceMatrix.needsUpdate = true; } n = k; }
    const arr = s.me.instanceMatrix.array; let sn = 0;
    for (let i = 0; i < n; i++) { cand[i].m.toArray(arr, i * 16); if (cand[i].d < SR) sn = i + 1; }
    s.me.count = n; s.shadowN = s.small ? Math.min(sn, Q.level ? 60 : 0) : sn; s.me.visible = n > 0; if (n) { s.me.instanceMatrix.clearUpdateRanges(); s.me.instanceMatrix.addUpdateRange(0, n * 16); s.me.instanceMatrix.needsUpdate = true; }
  }
}
export function touch(o) { pose(o); lx = 1e9; }
export function floatPads(id, off) { for (const o of inst.vitoria || []) if (o.wid === id) { o.y = water(o.x, o.z) - .02; o.hide = water(o.x, o.z) - height(o.x, o.z) < .25; touch(o); } }
