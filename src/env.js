// Uniformes e estado compartilhados por todo o mundo visual.
import * as T from '../vendor/three.js';
export const U = {
  uTime: { value: 0 }, uWind: { value: .5 }, uPlayer: { value: new T.Vector3() }, uCam: { value: new T.Vector3() },
  uFocus: { value: new T.Vector3() }, uCena: { value: 0 }, uHTex: { value: null }, uColTex: { value: null }, uLushTex: { value: null },
  uGrid: { value: new T.Vector4() }, uCloud: { value: .5 }, uWet: { value: 0 }, uFar: { value: 200 },
  uSunDir: { value: new T.Vector3(.4, .8, .3) }, uSunCol: { value: new T.Color(1, .95, .85) }, uSkyTop: { value: new T.Color(.25, .55, .9) },
  uSkyHor: { value: new T.Color(.8, .9, 1) }, uSunVis: { value: 1 }, uNight: { value: 0 }, uAmb: { value: new T.Color(.6, .7, .8) }, uFolha: { value: 0 }, uNado: { value: new T.Vector4() }, uPalco: { value: new T.Vector4() }, uLimpo: { value: new T.Vector3() }, uPalK: { value: new T.Vector2() }, uFrente: { value: new T.Vector2() },
};
export const Q = { level: 2, low: false, high: true, reduced: false };   // 0 baixa, 1 média, 2 alta
export const G = { t: 0, dt: 0, paused: false, mode: 'boot', scene: null, camera: null, renderer: null };

export const NOISE_GLSL = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
`;
// sombra das nuvens e sol coado da mata. A conta é feita nos vértices (varying vCl): mudança larga e mansa não precisa ser refeita em cada pixel
// palco de uma cena: a cunha entre a lente e quem conversa. 1 = na frente dos rostos, tem que sair
export const PALCO_GLSL = `
uniform vec4 uPalco; uniform vec2 uPalK;
float palco(vec2 p,vec2 c,float R,float perto,float mole){ if(uPalK.x<.01) return 0.; vec2 m=(uPalco.xy+uPalco.zw)*.5, f=c-m; float D=max(length(f),.1); f/=D; vec2 q=p-m; float al=dot(q,f), la=abs(q.x*f.y-q.y*f.x), w=(abs((uPalco.z-uPalco.x)*f.y-(uPalco.w-uPalco.y)*f.x)*.5+.7)*clamp(1.-al/D,0.,1.)+R; return smoothstep(w,w-mole,la)*smoothstep(perto-mole*.5,perto+mole*.5,al)*step(al,D+3.)*uPalK.x; }
`;
export const CLOUD_GLSL = `
uniform float uCloud,uNight,uFolha; varying float vCl;
float nuvem(vec2 p){ float n=vnoise(p*.011+uTime*vec2(.012,.007))*.65+vnoise(p*.027+uTime*vec2(.02,.004))*.35;
 return 1.-smoothstep(.62-uCloud*.25,.82-uCloud*.2,n)*.34*(1.-uNight); }
float folha(vec2 p){ if(uFolha<.01) return 1.; vec2 q=p+vec2(sin(uTime*.7+p.y*.3),cos(uTime*.6+p.x*.3))*.09; float l=vnoise(q*.62)*.6+vnoise(q*1.55+9.)*.4; return mix(1.,.84+smoothstep(.56,.7,l)*1.05,uFolha); }
`;
