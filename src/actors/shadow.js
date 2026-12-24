import * as T from '../../vendor/three.js';
import { G } from '../env.js';
let mat, geo;
export function blobShadow(s = 1) {
  if (!mat) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(20,24,40,.62)'); g.addColorStop(.6, 'rgba(20,24,40,.3)'); g.addColorStop(1, 'rgba(20,24,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); mat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false }); geo = new T.PlaneGeometry(1.7, 2.1); geo.rotateX(-Math.PI / 2); }
  const m = new T.Mesh(geo, mat); m.scale.setScalar(s); m.renderOrder = 5; G.scene.add(m); return m;
}
