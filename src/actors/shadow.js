// Sombras macias de contato: um lote só para todo mundo.
import * as T from '../../vendor/three.js';
import { G } from '../env.js';
const MAX = 128, L = []; let me; const M = new T.Matrix4(), S = new T.Vector3();
class Sh { constructor(s) { this.position = new T.Vector3(); this.quaternion = new T.Quaternion(); this.scale = new T.Vector3(s, s, s); this.visible = true; this.dead = false; } }
export function blobShadow(s = 1) { const o = new Sh(s); L.push(o); return o; }
export const dropShadow = o => { const i = L.indexOf(o); if (i >= 0) L.splice(i, 1); };
export function build() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(20,24,40,.62)'); g.addColorStop(.6, 'rgba(20,24,40,.3)'); g.addColorStop(1, 'rgba(20,24,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const mat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, fog: false }), geo = new T.PlaneGeometry(1.7, 2.1); geo.rotateX(-Math.PI / 2);
  me = new T.InstancedMesh(geo, mat, MAX); me.frustumCulled = false; me.renderOrder = 5; me.count = 0; G.scene.add(me);
}
export function update() { let n = 0; const p = G.camera.position; for (const o of L) { if (!o.visible || n >= MAX) continue; const dx = o.position.x - p.x, dz = o.position.z - p.z; if (dx * dx + dz * dz > 3600) continue; M.compose(o.position, o.quaternion, o.scale).toArray(me.instanceMatrix.array, n++ * 16); } me.count = n; me.instanceMatrix.needsUpdate = true; }
