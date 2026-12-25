// Desenhista: qualidade, resolução automática e um pós leve (brilho, vinheta, cor).
import * as T from '../vendor/three.js';
import { G, Q, U } from './env.js';
import * as sky from './world/sky.js';
import * as grass from './world/grass.js';
import * as flora from './world/flora.js';
import * as water from './world/water.js';
import { damp, clamp } from './util.js';

let rt, half = [], quadS, quadC, tri, mBright, mBlur, mOut; export const post = { vig: 1, fade: 0, fadeCol: new T.Color(0x05070f), sepia: 0, blur: 0 };
export let mobile = false; let dpr = 1, dprMax = 1, slowT = 0, fastT = 0; export const perf = { ms: 16, dpr: 1, calls: 0, tris: 0 };
export function init(canvas) {
  mobile = matchMedia('(pointer:coarse)').matches;
  const r = G.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.info.autoReset = false;
  G.scene = new T.Scene(); G.camera = new T.PerspectiveCamera(50, 1, .12, 1200); G.scene.add(G.camera);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  quadS = new T.Scene(); quadC = new T.Camera(); tri = new T.Mesh(g); tri.frustumCulled = false; quadS.add(tri);
  const V = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }', M = (u, f) => new T.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 vU;\n' + f, uniforms: u, depthTest: false, depthWrite: false });
  mBright = M({ t: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); c+=min(texture2D(t,vU+o*px).rgb,vec3(9.)); } c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.92,1.7,l),1.); }');
  mBlur = M({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,vU).rgb*.227; c+=(texture2D(t,vU+d*1.38).rgb+texture2D(t,vU-d*1.38).rgb)*.316; c+=(texture2D(t,vU+d*3.23).rgb+texture2D(t,vU-d*3.23).rgb)*.07; gl_FragColor=vec4(c,1.); }');
  mOut = M({ t: { value: null }, b: { value: null }, b2: { value: null }, vig: { value: 1 }, fade: { value: 0 }, fc: { value: post.fadeCol } }, `uniform sampler2D t,b,b2; uniform float vig,fade; uniform vec3 fc; void main(){ vec3 c=texture2D(t,vU).rgb+texture2D(b,vU).rgb*.5+texture2D(b2,vU).rgb*.42; vec2 q=vU-.5; c*=1.-dot(q,q)*.62*vig; gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,fade); gl_FragColor.rgb=pow(gl_FragColor.rgb,vec3(1.02,1.,.985)); 
   #include <colorspace_fragment>
  }`); mOut.toneMapped = true;
  addEventListener('resize', resize); setQuality(2, false);
}
export function autoLevel() { const gl = G.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'), n = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; if (/swiftshader|llvmpipe|software/i.test(n)) return 0; if (mobile) return /Adreno.*(7[3-9]\d|8\d\d)|Apple/i.test(n) && Math.min(screen.width, screen.height) > 380 ? 1 : (navigator.deviceMemory || 4) >= 6 ? 1 : 0; return /Intel/i.test(n) && !/Iris|Arc/i.test(n) ? 1 : 2; }
export function setQuality(l, rebuild = true) {
  Q.level = l; Q.low = l === 0; Q.high = l === 2; dprMax = Math.min(devicePixelRatio || 1, [1.25, 1.5, 2][l]); dpr = dprMax; sky.sun && sky.shadowQuality();
  if (rebuild) { grass.build(G.scene); flora.refresh(U.uCam.value.x, U.uCam.value.z, G.camera, true); }
  resize();
}
export function resize() {
  const w = innerWidth, h = innerHeight, r = G.renderer; r.setPixelRatio(dpr); r.setSize(w, h, false); const c = G.camera; c.aspect = w / h; c.userData.base = c.aspect < 1 ? 62 : c.aspect < 1.4 ? 54 : 48; c.fov = c.userData.base; c.updateProjectionMatrix(); perf.dpr = dpr;
  rt?.dispose(); half.forEach(x => x.dispose()); half = []; rt = null; if (Q.level < 2) return;
  const W = Math.floor(w * dpr), H = Math.floor(h * dpr); rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: 4 });
  for (const k of [4, 4, 12, 12]) half.push(new T.WebGLRenderTarget(Math.max(2, W / k | 0), Math.max(2, H / k | 0), { type: T.HalfFloatType, depthBuffer: false }));
}
const pass = (m, to) => { tri.material = m; G.renderer.setRenderTarget(to); G.renderer.render(quadS, quadC); };
export function render() {
  if (globalThis.semdesenho) return;
  const r = G.renderer, t0 = performance.now(); r.info.reset();
  water.renderReflection(r, G.scene, G.camera, [...grass.meshes()].filter(Boolean));
  if (!rt) { r.setRenderTarget(null); r.render(G.scene, G.camera); }
  else {
    const tm = r.toneMapping; r.setRenderTarget(rt); r.render(G.scene, G.camera); r.shadowMap.autoUpdate = false;
    mBright.uniforms.t.value = rt.texture; mBright.uniforms.px.value.set(1.5 / rt.width, 1.5 / rt.height); pass(mBright, half[0]);
    const bl = (a, b, k) => { mBlur.uniforms.t.value = a.texture; mBlur.uniforms.d.value.set(k / a.width, 0); pass(mBlur, b); mBlur.uniforms.t.value = b.texture; mBlur.uniforms.d.value.set(0, k / a.height); pass(mBlur, a); };
    bl(half[0], half[1], 1); mBlur.uniforms.t.value = half[0].texture; mBlur.uniforms.d.value.set(1 / half[0].width, 0); pass(mBlur, half[2]); bl(half[2], half[3], 1); bl(half[2], half[3], 1.6);
    const u = mOut.uniforms; u.t.value = rt.texture; u.b.value = half[0].texture; u.b2.value = half[2].texture; u.vig.value = post.vig; u.fade.value = 0; pass(mOut, null); r.toneMapping = tm; r.shadowMap.autoUpdate = true;
  }
  perf.calls = r.info.render.calls; perf.tris = r.info.render.triangles; perf.cpu = performance.now() - t0;
}
// se o aparelho sofre, a resolução cede antes do jogo engasgar
export function adapt(dt) {
  perf.ms = damp(perf.ms, dt * 1000, 1.5, dt); const goal = mobile ? 30 : 20;
  if (perf.ms > goal + 4) { slowT += dt; fastT = 0; } else if (perf.ms < goal - 6) { fastT += dt; slowT = 0; } else slowT = fastT = 0;
  if (slowT > 2.5 && dpr > .7) { slowT = 0; dpr = Math.max(.7, dpr * .85); resize(); } else if (fastT > 14 && dpr < dprMax) { fastT = 0; dpr = Math.min(dprMax, dpr * 1.12); resize(); }
}
