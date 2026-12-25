// Céu, sol, lua, relógio do mundo e tempo (chuva, neblina, arco-íris).
import * as T from '../../vendor/three.js';
import { U, Q, G, NOISE_GLSL } from '../env.js';
import { clamp, lerp, damp, smooth, rand, emit } from '../util.js';
import { biome } from './terrain.js';

const C = h => new T.Color(h);
// hora, alto do céu, horizonte, sol, força do sol, ambiente, chão, força amb.
const KEYS = [
  [0, 0x0b1636, 0x2a4070, 0x9db8ff, 1.3, 0x7c92ea, 0x5866a0, 1.6], [4.6, 0x13224a, 0x3d4f80, 0x9db8ff, 1.15, 0x7e94e8, 0x5a68a0, 1.6],
  [5.7, 0x3a5a9a, 0xf0a58c, 0xffb27a, 1.2, 0x9aa0c8, 0x6a5a58, 1.1], [6.8, 0x5a9ad8, 0xffd9b0, 0xffd09a, 2.4, 0xb4c8e4, 0x8a7a5c, 1.25],
  [9.5, 0x3d8fe0, 0xcdeaf6, 0xfff0d2, 3.1, 0xbcd8f0, 0xa39a74, 1.3], [15, 0x3a8ade, 0xd4ecf2, 0xffeccb, 3.1, 0xbcd6ee, 0xa89a74, 1.3],
  [17, 0x4c8fd4, 0xffe3b4, 0xffd296, 3, 0xbfc4e4, 0xa09480, 1.45], [18.1, 0x5a6cb8, 0xffae7c, 0xffb27a, 2.35, 0xaeb0e0, 0x948ea0, 1.7],
  [18.9, 0x35418a, 0xd97a88, 0xff9880, 1.2, 0xa89cd0, 0x8a7894, 1.6], [19.8, 0x141f4c, 0x3d4a80, 0x9db8ff, 1.15, 0x7e94e8, 0x5a68a0, 1.6], [24, 0x0b1636, 0x2a4070, 0x9db8ff, 1.3, 0x7c92ea, 0x5866a0, 1.6],
].map(k => [k[0], C(k[1]), C(k[2]), C(k[3]), k[4], C(k[5]), C(k[6]), k[7]]);

export const clock = { h: 7.2, day: 1, run: true, speed: 1, night: 0 };
export const weather = { kind: 'sol', rain: 0, mist: 0, cloud: .45, wind: .5, t: 150, rainbow: 0, target: 'sol', lock: null };
export let sun, hemi, sky, moonGlow;
const cur = { top: C(0), hor: C(0), sun: C(0), si: 1, amb: C(0), gnd: C(0), ai: 1 };
const tint = { fog: 1, col: C(0xffffff), k: 0 };
const SU = { uClouds: { value: .45 }, uRainbow: { value: 0 }, uMoonDir: { value: new T.Vector3(0, 1, 0) }, uShoot: { value: new T.Vector4(0, 1, 0, -1) }, uGrey: { value: 0 }, uStars: { value: 0 } };

export function build(scene) {
  sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.normalBias = .05; sun.shadow.bias = -.0006; scene.add(sun, sun.target);
  hemi = new T.HemisphereLight(0xffffff, 0x888866, 1.2); scene.add(hemi);
  scene.fog = new T.Fog(0xffffff, 40, 200);
  sky = new T.Mesh(new T.SphereGeometry(10, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { ...U, ...SU },
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: `precision highp float; varying vec3 vD; uniform float uTime,uNight,uClouds,uRainbow,uGrey,uStars,uSunVis; uniform vec3 uSkyTop,uSkyHor,uSunDir,uSunCol,uMoonDir; uniform vec4 uShoot;
    ${NOISE_GLSL}
    float fb(vec2 p){ return vnoise(p)*.5+vnoise(p*2.1+3.)*.28+vnoise(p*4.3-1.)*.15+vnoise(p*8.7)*.07; }
    float fl(vec2 p){ return vnoise(p)*.62+vnoise(p*2.1+3.)*.38; }
    void main(){ vec3 d=normalize(vD); float y=max(d.y,0.);
      vec3 c=mix(uSkyHor,uSkyTop,pow(y,.5)); c=mix(uSkyHor*1.04,c,smoothstep(-.02,.09,d.y));
      float sd=max(dot(d,uSunDir),0.);
      c+=uSunCol*(pow(sd,900.)*6.+pow(sd,60.)*.28+pow(sd,7.)*.16)*uSunVis*(1.-uGrey);
      if(uStars>.01){ vec3 q=d*vec3(1.,1.,1.); vec2 g=vec2(atan(q.z,q.x)*38.,asin(q.y)*46.); vec2 id=floor(g); float h=h21(id); vec2 o=vec2(h21(id+7.),h21(id+13.))*.6+.2; float r=length((fract(g)-o)*vec2(cos(asin(q.y)),1.));
        float tw=.65+.35*sin(uTime*(1.+h*3.)+h*60.); float s=step(.55,h)*smoothstep(.10*h,.0,r)*tw*(h>.93?2.4:1.);
        float band=smoothstep(.34,.0,abs(dot(d,normalize(vec3(.6,.35,-.7)))))*fb(d.xz*6.+d.y*4.); 
        c+=(s*vec3(.95,.96,1.)+band*vec3(.16,.17,.3)*.9)*uStars*smoothstep(.02,.3,d.y);
        float md=dot(d,uMoonDir); float disc=smoothstep(.9982,.9986,md); float cr=vnoise(d.xy*60.)*.5+vnoise(d.yz*130.)*.2; c=mix(c,vec3(1.,.97,.86)*(1.25-cr*.45),disc*uStars); c+=vec3(.5,.6,.9)*(pow(max(md,0.),300.)*.5+pow(max(md,0.),24.)*.18)*uStars;
        if(uShoot.w>0.){ vec3 a=normalize(uShoot.xyz); vec3 v=normalize(vec3(.7,-.35,.25)); vec3 hd=normalize(a+v*uShoot.w*.55); vec3 tl=normalize(a+v*max(uShoot.w-.28,0.)*.55); vec3 e=hd-tl; float tt=clamp(dot(d-tl,e)/max(dot(e,e),1e-5),0.,1.); float dd=length(d-(tl+e*tt)); c+=vec3(1.,.97,.85)*smoothstep(.0045*tt+.0004,0.,dd)*tt*2.2*(1.-smoothstep(.75,1.,uShoot.w)); } }
      if(d.y>.015){ vec2 p=d.xz/(d.y+.16)*1.25+uTime*vec2(.006,.0025); float n=fb(p*1.1); float k=smoothstep(.66-uClouds*.34,.86-uClouds*.26,n); float lit=smoothstep(-.1,.22,n-fl(p*1.1+uSunDir.xz*.16));
        vec3 cc=mix(mix(uSkyTop,uSkyHor,.65)*.92,uSkyHor*.55+uSunCol*.62*mix(.22,1.,uSunVis),lit); cc=mix(cc,vec3(dot(cc,vec3(.33)))*.8,uGrey*.7); c=mix(c,cc,k*smoothstep(.015,.2,d.y)*.92); }
      if(uRainbow>.01){ float a=acos(clamp(dot(d,-normalize(uSunDir*vec3(1.,-.05,1.))),-1.,1.)); float b=(a-.68)/.075; if(b>0.&&b<1.){ vec3 r=clamp(abs(fract((.0-b*.78)+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); c+=r*sin(b*3.14)*uRainbow*.3*smoothstep(0.,.1,d.y); } }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  sky.renderOrder = 90; /* por último entre os opacos: só pinta o pedaço de céu que aparece */ sky.frustumCulled = false; scene.add(sky);
  evalKeys(clock.h, cur); update(0, new T.Vector3(), true);
}
function evalKeys(h, o) {
  let i = 1; while (KEYS[i][0] < h) i++; const a = KEYS[i - 1], b = KEYS[i], t = (h - a[0]) / (b[0] - a[0]);
  o.top.copy(a[1]).lerp(b[1], t); o.hor.copy(a[2]).lerp(b[2], t); o.sun.copy(a[3]).lerp(b[3], t); o.si = lerp(a[4], b[4], t); o.amb.copy(a[5]).lerp(b[5], t); o.gnd.copy(a[6]).lerp(b[6], t); o.ai = lerp(a[7], b[7], t);
}
export const isNight = () => clock.h > 18.9 || clock.h < 5.4;
export const mood = { fog: 1, col: C(0xffffff), k: 0 };
const MOODS = [[1, 0xffffff, 0], [.66, 0x9fd0a8, .28], [1.1, 0xffe0a8, .22], [.85, 0xd8ecc8, .2], [.78, 0xdfe6f4, .3], [1.12, 0xfff2d8, .16], [1.15, 0xffffff, 0]];
const _t = new T.Vector3(), white = C(0xffffff), grey = C(0x9aa6b0), tmpc = C(0);
let shootT = 40;
export function shootingStar() { SU.uShoot.value.set(rand(-.9, .3), rand(.45, .8), rand(-1, 1), .001); }
export function setWeather(k, dur) { weather.target = k; weather.t = dur ?? rand(110, 200); emit('tempo', k); }

export function update(dt, focus, snap = false) {
  if (clock.run) {
    const n = clock.h > 19.5 || clock.h < 5 ? 1.75 : 1;             // a noite é mais curta que o dia
    clock.h += dt * 24 / (18 * 60) * n * clock.speed; if (clock.h >= 24) { clock.h -= 24; clock.day++; emit('dia', clock.day); }
  }
  // tempo
  if (dt && !weather.lock) { weather.t -= dt; if (weather.t < 0) { const r = Math.random(), was = weather.target; setWeather(was === 'chuva' ? 'sol' : r < .2 ? 'chuva' : r < .32 ? 'neblina' : r < .55 ? 'nublado' : 'sol'); } }
  const k = weather.lock || weather.target, s = snap ? 99 : .22, wasRain = weather.rain;
  weather.rain = damp(weather.rain, k === 'chuva' ? 1 : 0, s, dt || 1); weather.mist = damp(weather.mist, k === 'neblina' ? 1 : k === 'chuva' ? .4 : 0, s, dt || 1);
  weather.cloud = damp(weather.cloud, k === 'sol' ? .38 : k === 'nublado' ? .82 : k === 'chuva' ? 1 : .7, s, dt || 1); weather.wind = damp(weather.wind, k === 'chuva' ? 1 : k === 'nublado' ? .7 : .45, s, dt || 1);
  if (wasRain > .35 && weather.rain <= .35 && !isNight()) weather.rainbow = 1.6;
  weather.rainbow = Math.max(0, weather.rainbow - dt / 55);
  const h = clock.h; evalKeys(h, cur);
  const m = MOODS[biome(focus.x, focus.z)], ms = snap ? 1 : 1 - Math.exp(-.7 * dt);
  mood.fog = lerp(mood.fog, m[0], ms); mood.col.lerp(tmpc.set(m[1]), ms); mood.k = lerp(mood.k, m[2], ms);
  // direção: o sol vai de leste a oeste; à noite a luz é a lua
  const day = h > 5.4 && h < 18.9; const a = day ? (h - 5.4) / 13.5 * Math.PI : ((h < 12 ? h + 24 : h) - 18.9) / 10.5 * Math.PI;
  const el = Math.max(.2, Math.sin(a)); _t.set(Math.cos(a) * .95, el * .95, .42 + .12 * Math.cos(a)).normalize();
  if (snap) U.uSunDir.value.copy(_t); else U.uSunDir.value.lerp(_t, 1 - Math.exp(-(day === (U.uSunVis.value > .5) ? 6 : .8) * dt)).normalize();
  SU.uMoonDir.value.set(Math.cos(a) * .8, day ? -.5 : Math.sin(a) * .62 + .12, -.55).normalize();
  U.uSunVis.value = damp(U.uSunVis.value, day ? 1 : 0, snap ? 99 : .8, dt || 1);
  clock.night = smooth(18.3, 19.7, h) + smooth(5.9, 4.9, h); U.uNight.value = clock.night; SU.uStars.value = clock.night * (1 - weather.cloud * .5);
  const g = clamp(weather.rain * .7 + (weather.cloud - .4) * .5 + weather.mist * .3), dim = 1 - g * .42;
  U.uSkyTop.value.copy(cur.top).lerp(tmpc.copy(grey).multiplyScalar(lerp(.75, .12, clock.night)), g * .72);
  U.uSkyHor.value.copy(cur.hor).lerp(tmpc.copy(grey).multiplyScalar(lerp(.95, .2, clock.night)), g * .72).lerp(tmpc.copy(mood.col).multiply(cur.hor), mood.k);
  U.uSunCol.value.copy(cur.sun).multiplyScalar(cur.si / 3 * dim); U.uAmb.value.copy(cur.amb).multiplyScalar(cur.ai * .8 * (1 - g * .15));
  sun.color.copy(cur.sun); sun.intensity = cur.si * dim * (1 - weather.rain * .62); hemi.color.copy(cur.amb).lerp(U.uSkyHor.value, .25); hemi.groundColor.copy(cur.gnd); hemi.intensity = cur.ai * 2.05 * (1 - g * .1) * (1 - weather.rain * .22) * (1 + U.uFolha.value * .25);
  SU.uClouds.value = weather.cloud; SU.uGrey.value = g; SU.uRainbow.value = clamp(weather.rainbow) * (1 - clock.night);
  U.uCloud.value = weather.cloud * (1 - weather.rain); U.uWet.value = weather.rain; U.uWind.value = weather.wind;
  const far = [140, 190, 250][Q.level] * mood.fog * (1 - weather.mist * .45) * (1 - weather.rain * .18) * viewBoost.k; U.uFar.value = snap ? far : damp(U.uFar.value, far, 1.2, dt);
  U.uFolha.value = damp(U.uFolha.value, biome(focus.x, focus.z) === 1 ? U.uSunVis.value * dim : 0, snap ? 99 : .8, dt || 1);
  const f = G.scene.fog; f.color.copy(U.uSkyHor.value); f.far = U.uFar.value; f.near = U.uFar.value * .3;
  if (SU.uShoot.value.w > 0) { SU.uShoot.value.w += dt * .9; if (SU.uShoot.value.w > 1) SU.uShoot.value.w = -1; }
  else if (clock.night > .8 && (shootT -= dt) < 0) { shootT = rand(25, 70); shootingStar(); emit('cadente'); }
  // sombra acompanha o foco, travada na grade de texels
  const R = sun.shadow.camera.right || 40, tx = 2 * R / sun.shadow.mapSize.x; _t.copy(U.uSunDir.value); if (_t.y < .32) { _t.y = .32; _t.normalize(); }
  sun.target.position.set(Math.round(focus.x / tx) * tx, Math.round(focus.y), Math.round(focus.z / tx) * tx); sun.position.copy(sun.target.position).addScaledVector(_t, 90);
}
export const viewBoost = { k: 1 };
export function shadowQuality() {
  const r = [26, 36, 48][Q.level], s = [1024, 1024, 2048][Q.level], c = sun.shadow.camera; c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 190; c.updateProjectionMatrix();
  sun.shadow.mapSize.set(s, s); sun.shadow.map?.dispose(); sun.shadow.map = null; sun.shadow.radius = 2.2;
}
