// Retratos: os próprios modelos do jogo viram figurinhas (nada de imagem pronta).
import * as T from '../../vendor/three.js';
import { G, U } from '../env.js';
import { Capy } from '../actors/capy.js';
import { VM } from '../actors/rig.js';
import { wear, OUTFITS } from '../data/outfits.js';
import { lookOf, baby } from '../actors/babies.js';
import { join } from '../geo.js';
const N = 200, cache = new Map(), queue = []; let sc, cam, rt, sun, hem, busy = false;
function setup() { sc = new T.Scene(); cam = new T.PerspectiveCamera(26, 1, .1, 60); sun = new T.DirectionalLight(0xfff0d8, 3); sun.position.set(2, 4, 3.5); hem = new T.HemisphereLight(0xe4eefc, 0xb09878, 2.3); sc.add(sun, hem); rt = new T.WebGLRenderTarget(N, N, { samples: 4, colorSpace: T.SRGBColorSpace }); }
const box = new T.Box3(), ce = new T.Vector3(), sz = new T.Vector3();
function snap(obj, o = {}) {
  if (!sc) setup(); sc.add(obj); obj.updateMatrixWorld(true); if (o.c) ce.set(...o.c); else { box.setFromObject(obj); box.getCenter(ce); } if (o.size) sz.setScalar(o.size); else { box.getSize(sz); } const R = Math.max(sz.x, sz.y, sz.z) * (o.pad || .62), d = R / Math.tan(13 * Math.PI / 180) * 1.05, a = o.yaw ?? .55, e = o.pitch ?? .2; cam.position.set(ce.x + Math.sin(a) * Math.cos(e) * d, ce.y + Math.sin(e) * d, ce.z + Math.cos(a) * Math.cos(e) * d); cam.lookAt(ce); cam.near = .05; cam.far = d + 40; cam.updateProjectionMatrix();
  const r = G.renderer, keep = [U.uCam.value.clone(), U.uNight.value, U.uCloud.value, U.uSkyHor.value.clone()], cc = r.getClearColor(new T.Color()), ca = r.getClearAlpha(), sh = r.shadowMap.enabled, tm = r.toneMapping; U.uNight.value = 0; U.uCloud.value = 0; U.uSkyHor.value.setRGB(.8, .9, 1); r.shadowMap.enabled = false; r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(sc, cam); const px = new Uint8Array(N * N * 4), lido = r.readRenderTargetPixelsAsync(rt, 0, 0, N, N, px); r.setRenderTarget(null); r.setClearColor(cc, ca); r.shadowMap.enabled = sh; U.uCam.value.copy(keep[0]); U.uNight.value = keep[1]; U.uCloud.value = keep[2]; U.uSkyHor.value.copy(keep[3]); sc.remove(obj);
  return lido.then(() => {
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), lin = o.lin; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = ((N - 1 - j) * N + i) * 4, b = (j * N + i) * 4; for (let k = 0; k < 4; k++) im.data[b + k] = px[a + k]; } x.putImageData(im, 0, 0);
  if (o.sil) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#24160f'; x.fillRect(0, 0, N, N); }
  else { const e2 = document.createElement('canvas'); e2.width = e2.height = N; const y = e2.getContext('2d'); y.filter = 'drop-shadow(1.500px 0 0 #24160f) drop-shadow(-1.500px 0 0 #24160f) drop-shadow(0 1.500px 0 #24160f) drop-shadow(0 -1.500px 0 #24160f)'; y.drawImage(c, 0, 0); return url(e2); } return url(c);
  });
}
const url = c => new Promise(f => c.toBlob(b => f(b ? URL.createObjectURL(b) : c.toDataURL())));
const MAKE = {
  bebe(id, sil) { const b = baby(id); if (!b) return ''; const c = new Capy({ look: lookOf(b), baby: true }); c.pose = 'sit'; c.blink = 9; c.lookY = .25; for (let i = 0; i < 40; i++) c.update(.05); c.feel('feliz', 9); for (let i = 0; i < 10; i++) c.update(.05); const u = snap(c.root, { sil, c: [0, .52, .12], size: 1.25, yaw: .5, pitch: .12, pad: .56 }); c.dispose(); return u; },
  capi(o, sil) { const c = new Capy({ look: o.look, baby: !!o.baby }); if (o.wear) wear(c, o.wear); c.pose = o.pose || 'idle'; c.blink = 9; for (let i = 0; i < 30; i++) c.update(.05); const u = snap(c.root, { sil, c: [0, o.baby ? .5 : .85, .1], size: o.baby ? 1.3 : 2.5, yaw: o.yaw ?? .7, pitch: .1, pad: .56 }); c.dispose(); return u; },
  roupa(id, sil) { const o = OUTFITS[id], c = new Capy({ look: { fur: 0xb98a52, fur2: 0x6e4a2c, cream: 0xf0dcb8, mk: 0, mk2: 0, seed: 1, size: 1 } }); wear(c, o.slot === 'head' ? { head: id } : { body: id }); c.blink = 9; for (let i = 0; i < 20; i++) c.update(.05); const h = o.slot === 'head', w = o.slot === 'wrap'; const u = snap(c.root, { sil, c: h ? [0, 1.55, .72] : w ? [0, .85, 0] : [0, 1.3, -.05], size: h ? 1.25 : w ? 2.3 : 1.35, yaw: h ? .55 : .9, pitch: h ? .16 : .3, pad: .56 }); c.dispose(); return u; },
  enfeite(id, sil) { const g = new T.Group(); g.add(new T.Mesh(DECGEO.g(id), VM)); if (DECGEO.mv(id)) { const m = new T.Mesh(DECGEO.g(id, 'mv'), VM); m.position.set(...DECGEO.mv(id)); g.add(m); } return snap(g, { sil, yaw: .55, pitch: .28, pad: id === 'pipa' ? .42 : .56, ...(id === 'pipa' ? { c: [1.6, 6.3, -2.2], size: 3 } : {}) }); },
  bicho(f, sil) { const a = f(); a.tick?.(1); a.g.position.set(0, 0, 0); return snap(a.g, { sil, yaw: .7, pitch: .16, pad: .56 }); },
};
export const DECGEO = { g: null, mv: null }; export const F = { bicho: {} };                          // fábricas de bichos registradas por critters/npcs
const nome = (k, id, sil) => k + ':' + (typeof id === 'string' ? id : JSON.stringify(id)) + (sil ? '~' : '');
// o retrato é lido da placa sem parar o jogo: a figurinha aparece um instante depois
async function run(k, id, sil) { const key = nome(k, id, sil); if (cache.has(key)) return cache.get(key); let u = ''; try { u = await (k === 'bicho' ? MAKE.bicho(F.bicho[id], sil) : MAKE[k](id, sil)); } catch (e) { console.warn('fig', key, e); } if (cache.size > 260) { const v = cache.keys().next().value; larga(v); } cache.set(key, u); return u; }
const larga = k => { const u = cache.get(k); if (u?.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(u), 3e4); cache.delete(k); };
export function fig(k, id, sil) { const im = new Image(); im.className = 'fig'; im.alt = ''; const key = nome(k, id, sil); if (cache.has(key)) im.src = cache.get(key); else { im.src = VAZIO; im.classList.add('vem'); queue.push([im, k, id, sil]); } return im; }
const VAZIO = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';   // até a foto ficar pronta, uma sombrinha redonda no lugar
let andando = 0; export function pump() { while (queue.length && andando < 2) { const [im, k, id, sil] = queue.shift(); if (!im.isConnected) continue; andando++; run(k, id, sil).then(u => { if (u) im.src = u; im.classList.remove('vem'); }).finally(() => { andando--; }); break; } }
// primeira foto tirada atrás da tela de carregar, para a câmera já estar pronta
export const aquece = () => Promise.all([run('roupa', 'margarida'), run('bebe', 'pipoca')]);
export const dropFig = p => { for (const k of cache.keys()) if (k.startsWith(p)) larga(k); };
