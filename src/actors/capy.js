// A capivara: modelo original esculpido por seções, com rosto que pisca, sorri, chora e canta.
import * as T from '../../vendor/three.js';
import { loft, cone, ball, tor, box, xf, cyl, paint, sph } from '../geo.js';
import { Kit, instance, furMat, VM } from './rig.js';
import { clamp, damp, dampA, lerp, rand, TAU, rng, smooth } from '../util.js';

export const FURS = { mel: [0xb98a52, 0x6e4a2c], castanha: [0x9a6b42, 0x553521], chocolate: [0x6f4a30, 0x3a251a], caramelo: [0xd09a55, 0x7d4f28], canela: [0xb0683c, 0x5e321f], areia: [0xcdb083, 0x86663f], cinza: [0x8f8478, 0x4c443e], coco: [0xe9dcc2, 0xa38a68], jabuticaba: [0x4a3b40, 0x211a20], ruiva: [0xc4622f, 0x6c2e18], ferrugem: [0xa5532f, 0x4a2414], nuvem: [0xc3bcb2, 0x77706a], dourada: [0xe6b84a, 0x9a6a1c] };
// herdadas de Capy2, na mesma ordem da paleta antiga
export const OLD_FURS = [[0x967146, 0x4a3625], [0x8a6a43, 0x4a3625], [0x7a5c3d, 0x4a3625], [0xa08252, 0x4a3625], [0x6f5236, 0x33251a], [0x8f7a5c, 0x4a3625], [0xa06a3f, 0x4a3625], [0x5d4426, 0x2b1f14]];
export const MK = { barriga: 1, listra: 2, malhada: 4, pintas: 8, tigrada: 16, coracao: 32, lua: 64, focinho: 128, mascara: 256, estrela: 512, meias: 1024, orelhas: 2048 };
export const MK2 = { cinta: 1, bumbum: 2, sardas: 4, risca: 8, boina: 16 };

const ADULT = { bw: 1, bh: 1, bl: 1, leg: 1, hs: 1, eye: 1, hy: 1.14, hz: .8, by: .84 };
const BABY = { bw: .6, bh: .58, bl: .5, leg: .5, hs: .74, eye: 1.5, hy: .68, hz: .36, by: .46 };
const BODY = [[-.98, -.04, .2, .24, 2.2], [-.88, -.04, .36, .38, 2.4], [-.62, -.02, .48, .47, 2.6], [-.2, -.02, .53, .5, 2.6], [.2, 0, .51, .48, 2.6], [.5, .06, .44, .43, 2.5], [.75, .16, .36, .36, 2.4], [.92, .24, .29, .3, 2.4]];
export const bodySec = (P, z0 = -9, z1 = 9) => BODY.filter(s => s[0] >= z0 && s[0] <= z1).map(s => [s[0] * P.bl, P.by + s[1] * P.bh, s[2] * P.bw, s[3] * P.bh, s[4]]);
export const bodyW = P => (x, y, z) => { const q = z / P.bl; return q > .62 ? ['head', smooth(.62, .95, q) * .75] : q > -.25 ? ['chest', smooth(-.25, .4, q)] : null; };

function buildKit(P) {
  const k = new Kit(), h = P.hs, e = P.eye;
  k.bone('root').bone('body', 'root', 0, P.by, -.2 * P.bl).bone('chest', 'body', 0, .02 * P.bh, .55 * P.bl).bone('head', 'chest', 0, P.hy - P.by - .02 * P.bh, P.hz - .35 * P.bl);
  k.bone('jaw', 'head', 0, -.17 * h, .3 * h); for (const [s, x] of [['L', 1], ['R', -1]]) k.bone('ear' + s, 'head', x * .24 * h, .33 * h, -.03 * h).bone('eye' + s, 'head', x * .333 * h, .2 * h, .36 * h).bone('arc' + s, 'head', x * .37 * h, .19 * h, .36 * h).bone('brow' + s, 'head', x * (.325 - .09 * (e - 1)) * h, (.2 + .115 * e) * h, .37 * h);
  const ly = P.by - .3 * P.bh; for (const [n, x, z, p] of [['FL', .29, .46, 'chest'], ['FR', -.29, .46, 'chest'], ['BL', .31, -.56, 'body'], ['BR', -.31, -.56, 'body']]) { const b = k.b[k.idx[p]]; k.bone(n, p, x * P.bw, ly - b.wy, z * P.bl - b.wz).bone(n + 'f', n, 0, -(ly - .07 * P.leg), 0); }
  // corpo
  k.add('body', loft(bodySec(P), 0xffffff, { n: 14 }), { zone: 0, w: bodyW(P), world: true });
  k.add('body', ball(.1, 0xffffff, { d: 0 }).scale(P.bw, P.bh, P.bl).translate(0, .1 * P.bh, -.76 * P.bl), { zone: 0 });
  for (const s of [1, -1]) { k.add('chest', ball(.2, 0xffffff, { d: 1 }).scale(.55 * P.bw, .85 * P.bh, .95 * P.bl).translate(s * .37 * P.bw, 0, -.02 * P.bl), { zone: 0 }); k.add('body', ball(.24, 0xffffff, { d: 1 }).scale(.5 * P.bw, .95 * P.bh, 1.05 * P.bl).translate(s * .37 * P.bw, -.06 * P.bh, -.4 * P.bl), { zone: 0 }); }
  for (const [x, y, z, r, l] of [[0, .27, -.14, .9, .24], [.08, .25, -.1, .8, .18], [-.08, .25, -.1, .8, .18]]) k.add('head', cone(.055 * h, l * h, 0xffffff, 4).rotateX(-r).translate(x * h, y * h, z * h), { zone: 3 });
  // cabeça: focinho quadrado e pesado
  const H = [[-.24, 0, .22, .24, 2.4], [-.1, .03, .33, .33, 2.8], [.14, .05, .368, .35, 3], [.38, .045, .345, .325, 3.2], [.62, .045, .318, .275, 3.4], [.82, .04, .3, .262, 3.5], [.92, .035, .26, .225, 3.2], [.955, .03, .17, .15, 2.6]].map(s => [s[0] * h, s[1] * h, s[2] * h, s[3] * h, s[4]]);
  k.add('head', loft(H, 0xffffff, { n: 14 }), { zone: 1 });
  k.add('head', box(.4 * h, .03 * h, .5 * h, 0xffffff).translate(0, -.2 * h, .55 * h), { zone: 6 });
  k.add('jaw', loft([[-.12, -.02, .27, .11, 3], [.2, -.045, .27, .1, 3.2], [.45, -.04, .245, .085, 3.2], [.55, -.02, .17, .05, 2.6]].map(s => s.map((v, i) => i < 4 ? v * h : v)), 0xffffff, { n: 10 }), { zone: 1 });
  k.add('jaw', box(.34 * h, .02 * h, .42 * h, 0xffffff).translate(0, .052 * h, .24 * h), { zone: 6 });
  for (const s of [1, -1]) {
    k.add('head', box(.075 * h, .1 * h, .03 * h, 0xffffff).translate(s * .043 * h, -.225 * h, .87 * h), { zone: 7 });
    k.add('head', ball(.05 * h, 0xffffff, { d: 1 }).scale(1, .72, .6).translate(s * .105 * h, .15 * h, .925 * h), { zone: 4 });
  }
  k.add('head', ball(.1 * h, 0xffffff, { d: 1 }).scale(1.75, .85, .5).translate(0, .135 * h, .915 * h), { zone: 3 });
  for (const [n, x] of [['L', 1], ['R', -1]]) {
    k.add('ear' + n, ball(.12 * h, 0xffffff, { d: 1 }).scale(.5, 1, .8).rotateZ(-x * .35).translate(x * .03 * h, .07 * h, 0), { zone: 9 });
    k.add('ear' + n, ball(.07 * h, 0xffffff, { d: 0 }).scale(.4, 1, .7).rotateZ(-x * .35).translate(x * .055 * h, .075 * h, .03 * h), { zone: 3 });
    k.add('eye' + n, ball(.082 * h * e, 0xffffff, { d: 2 }).scale(.62, 1.08, .92), { zone: 4 });
    k.add('eye' + n, ball(.03 * h * e, 0xffffff, { d: 1 }).translate(x * .038 * h * e, .037 * h * e, .035 * h * e), { zone: 5 });
    k.add('eye' + n, ball(.014 * h * e, 0xffffff, { d: 0 }).translate(x * .046 * h * e, -.03 * h * e, -.02 * h * e), { zone: 5 });
    k.add('arc' + n, tor(.072 * h * e, .017 * h * Math.sqrt(e), 0xffffff, 5, 9, Math.PI).rotateY(Math.PI / 2).translate(0, -.03 * h * e, 0), { zone: 4 });
    k.add('brow' + n, ball(.05 * h * Math.sqrt(e), 0xffffff, { d: 0 }).scale(.5, .42, 1.25), { zone: 3 });
  }
  for (const n of ['FL', 'FR', 'BL', 'BR']) {
    const B = n[0] === 'B', L = ly - .05 * P.leg, w = P.bw;
    k.add(n, cyl((B ? .21 : .165) * w, .1 * w, L, 0xffffff, 8).translate(0, -L / 2 + .05 * P.leg, B ? .02 * P.bl : 0), { zone: 2 });
    k.add(n + 'f', sph(.13 * w, 0xffffff, 8, 5).scale(.95, .55, 1.3).translate(0, .01 * P.leg, .055 * P.bl), { zone: 2 });
    for (const t of [-1, 0, 1]) k.add(n + 'f', ball(.036 * w, 0xffffff, { d: 0 }).scale(1, .8, 1.5).translate(t * .07 * w, -.012, (.21 - Math.abs(t) * .025) * Math.max(P.bl, w)), { zone: 3 });
  }
  k.P = P; return k;
}
export const KA = buildKit(ADULT), KB = buildKit(BABY);
const GA = KA.geometry(), GB = KB.geometry(); GB.setAttribute('bindP', GA.attributes.position);

export function randomLook(r, common) {
  const f = Object.keys(FURS).filter(x => x !== 'dourada'); const fur = FURS[f[(r() * f.length) | 0]]; let mk = 0, mk2 = 0;
  for (const [k, p] of [['barriga', .45], ['focinho', .3], ['meias', .22], ['orelhas', .3], ['listra', .12], ['malhada', .1], ['pintas', .12], ['tigrada', .07], ['mascara', .1], ['estrela', .1], ['coracao', .05], ['lua', .04]]) if (r() < p) mk |= MK[k];
  for (const [k, p] of [['cinta', .07], ['bumbum', .08], ['sardas', .2], ['risca', .08], ['boina', .07]]) if (r() < p) mk2 |= MK2[k];
  return { fur: fur[0], fur2: fur[1], cream: 0xf0dcb8, mk, mk2, seed: r() * 40, size: .9 + r() * .22 };
}
export const makeLook = (fur, mk = '', o = {}) => { let a = 0, b = 0; for (const m of mk.split(' ')) { if (MK[m]) a |= MK[m]; if (MK2[m]) b |= MK2[m]; } return { fur: FURS[fur][0], fur2: FURS[fur][1], cream: 0xf0dcb8, mk: a, mk2: b, seed: 3, size: 1, gold: fur === 'dourada', ...o }; };

const Z = () => ({ y: 0, px: 0, rz: 0, cx: 0, cy: 0, hx: 0, hy: 0, hz: 0, jaw: 0, fl: 0, fr: 0, bl: 0, br: 0, spl: 0, short: 0, ear: 0, eye: 1, happy: 0, shut: 0, brow: 0, sq: 1 });
export class Capy {
  constructor(o) {
    this.baby = !!o.baby; this.kit = this.baby ? KB : KA; this.P = this.kit.P; this.look = o.look; const mat = furMat({ ...o.look, baby: this.baby });
    const r = instance(this.kit, this.baby ? GB : GA, mat); this.mesh = r.mesh; this.J = r.J; this.sk = r.sk; this.u = mat.userData.u;
    this.root = new T.Group(); this.root.add(this.mesh); this.scale = (o.look.size || 1) * (o.scale || 1); this.root.scale.setScalar(this.scale);
    this.p = Z(); this.pose = 'idle'; this.speed = 0; this.phase = rand(0, 6); this.t = rand(0, 50); this.blink = rand(1, 4); this.emo = 'ok'; this.emoT = 0; this.lookY = 0; this.lookX = 0; this.sing = 0; this.squash = 1; this.sqV = 0; this.turn = 0; this.wet = 0; this.act = null; this.actT = 0; this.earV = 0; this.k = this.baby ? 1.5 : 1; this.outfit = null; this.drowsy = 0; this.air = 0; this.vy = 0; this.groundPitch = 0; this.beat = 0;
  }
  setLook(l) { this.look = l; this.u.uFur.value.set(l.fur); this.u.uFur2.value.set(l.fur2); this.u.uCream.value.set(l.cream); this.u.uMk.value = l.mk | 0; this.u.uMk2.value = l.mk2 | 0; this.u.uSeed.value = l.seed; }
  feel(e, t = 2) { this.emo = e; this.emoT = t; }
  play(a, t) { this.act = a; this.actT = 0; this.actD = t || { shake: 1, nuzzle: 1.4, hop: .5, yawn: 1.8, scratch: 1.6, spin: .8, nod: .8, eat: 2.4, sneeze: .7, wave: 1.2 }[a] || 1; }
  bump(v = .78) { this.squash = v; this.sqV = 0; }
  dispose() { this.mesh.material.dispose(); this.sk.dispose(); }
  update(dt) {
    const t = this.t += dt, p = this.p, g = Z(), J = this.J, k = this.k, P = this.P; let K = 12; const sp = this.speed;
    const s1 = Math.sin, c1 = Math.cos;
    switch (this.pose) {
      case 'walk': case 'idle': {
        const v = this.baby ? sp * 1.35 : sp, run = smooth(4.2, 6.6, v), wk = smooth(.1, 1.2, v); this.phase += dt * (3.2 + v * 1.55) * wk; const a = this.phase;
        if (wk > .01) {
          const A = lerp(.55, .95, run) * wk, w1 = s1(a), w2 = s1(a + Math.PI); // trote -> galope
          g.fl = lerp(w1, s1(a), run) * A; g.fr = lerp(w2, s1(a + .5), run) * A; g.bl = lerp(w2, s1(a + 2.7), run) * A; g.br = lerp(w1, s1(a + 3.1), run) * A;
          g.y = (Math.abs(s1(a)) * .045 * (1 - run) + Math.max(0, s1(a + 1.2)) * .16 * run) * wk; g.px = lerp(s1(a * 2) * .02, s1(a + .4) * .13, run) * wk; g.rz = s1(a) * .045 * (1 - run) * wk - this.turn * .16; g.cy = this.turn * .2; g.cx = -g.px * .7;
          g.hx = -g.px * .8 + s1(a * 2 + 1) * .05 * wk; g.hy = this.turn * .32; g.ear = -.35 * run + s1(a * 2) * .1; K = 22;
        } else { g.y = s1(t * 1.7) * .006; g.sq = 1 + s1(t * 1.7) * .012; g.hx = s1(t * .9) * .03; g.hz = s1(t * .43) * .04; }
        g.px += this.groundPitch; g.hx -= this.groundPitch * .6; break;
      }
      case 'sit': g.y = -.2; g.px = -.42; g.bl = g.br = 1.15; g.short = .3; g.fl = g.fr = .42; g.hx = .38 + s1(t * 1.1) * .03; g.hz = s1(t * .37) * .07; g.sq = 1 + s1(t * 1.6) * .014; break;
      case 'lie': g.y = -.44; g.spl = .5; g.short = .75; g.hx = .03 + s1(t * .8) * .03; g.sq = 1 + s1(t * 1.4) * .016; g.eye = .7; break;
      case 'sleep': g.y = -.46; g.spl = .5; g.short = .78; g.hx = .38; g.cx = .1; g.hz = .12; g.shut = 1; g.eye = 0; g.sq = 1 + s1(t * 1.05) * .035; g.ear = -.2; g.brow = 0; break;
      case 'swim': { const v = clamp(sp / 3); g.y = -.62 * (1 - 0) + s1(t * 2.1 + this.phase) * .035; g.px = -.07 + s1(t * 1.7) * .025; g.rz = s1(t * 1.3 + 1) * .035 - this.turn * .1; g.hx = -.12; g.fl = s1(t * (4 + v * 5)) * .7; g.fr = -g.fl; g.bl = -g.fl; g.br = g.fl; g.eye = .82; break; }
      case 'float': g.y = -.6 + s1(t * 1.6 + this.phase) * .03; g.rz = s1(t * .9) * .06; g.hx = -.2; g.hz = s1(t * .5) * .06; g.happy = 1; g.eye = 0; break;
      case 'slide': g.y = -.36; g.spl = 1.25; g.short = .3; g.fl = g.fr = -1.15; g.bl = g.br = 1.15; g.hx = -.28; g.px = this.groundPitch; g.rz = -this.turn * .3; g.jaw = .4; g.happy = 1; g.eye = 0; g.ear = -.7; g.y += s1(t * 31) * .012; K = 16; break;
      case 'air': g.fl = g.fr = -.9; g.bl = g.br = .9; g.px = clamp(-this.vy * .055, -.4, .5); g.hx = -g.px * .5; g.ear = clamp(this.vy * .09, -.8, .8); g.eye = 1.15; g.spl = .25; K = 18; break;
      case 'glide': g.fl = g.fr = -1.2; g.bl = g.br = 1.15; g.spl = .7; g.px = .12 + s1(t * 1.4) * .04; g.rz = -this.turn * .4 + s1(t * 1.1) * .05; g.hx = -.25; g.ear = -.55 + s1(t * 17) * .08; g.happy = 1; g.eye = 0; break;
      case 'dance': { const b = this.beat * Math.PI * 2, d = this.phase; g.y = Math.abs(s1(b * .5)) * .15; g.rz = s1(b * .5) * .16; g.px = -.1 + s1(b) * .05; g.hy = s1(b * .5 + d) * .32; g.hz = s1(b * .5) * .24; g.fl = Math.max(0, s1(b * .5)) * -.8; g.fr = Math.max(0, -s1(b * .5)) * -.8; g.bl = s1(b * .5) * .22; g.br = -g.bl; g.happy = 1; g.eye = 0; g.jaw = .12 + Math.max(0, s1(b)) * .18; g.cy = s1(b * .25 + d) * .2; K = 20; break; }
      case 'bath': g.y = -.38; g.px = -.34; g.fl = g.fr = .5; g.spl = .4; g.hx = .16; g.shut = 1; g.eye = 0; g.sq = 1 + s1(t) * .02; g.hz = s1(t * .5) * .06; break;
      case 'cry': g.y = -.2; g.px = -.36; g.bl = g.br = 1.15; g.short = .3; g.fl = g.fr = .36; g.hx = .52 + s1(t * 9) * .04; g.sq = 1 + s1(t * 9) * .02; g.brow = 1; g.eye = .72; g.ear = -.6; break;
      case 'hide': g.y = -.42; g.short = .7; g.spl = .4; g.hx = .3; g.eye = 1.25; g.brow = .8; g.ear = -.5; g.rz = s1(t * 34) * .012; break;
    }
    // humor
    if (this.emoT > 0) { this.emoT -= dt; if (this.emoT <= 0) this.emo = 'ok'; }
    if (this.emo === 'feliz') { g.happy = 1; g.eye = 0; g.jaw = Math.max(g.jaw, .1); g.ear += s1(t * 14) * .12; } else if (this.emo === 'triste') { g.brow = 1; g.eye = .7; g.ear -= .35; } else if (this.emo === 'susto') { g.eye = 1.35; g.brow = .5; g.jaw = Math.max(g.jaw, .22); g.ear += .4; } else if (this.emo === 'bravo') { g.brow = -1; g.eye = .72; } else if (this.emo === 'sono') { g.eye = .35; g.brow = .2; }
    if (g.eye > .3 && this.drowsy) g.eye = lerp(g.eye, .4, this.drowsy);
    g.hy += this.lookY * .68; g.cy += this.lookY * .4; g.hx += this.lookX;
    // gestos curtos
    if (this.act) {
      this.actT += dt; const q = clamp(this.actT / this.actD), e = s1(q * Math.PI);
      if (this.act === 'shake') { g.rz += s1(t * 46) * .2 * e; g.hz += s1(t * 46 + 1) * .34 * e; g.ear += s1(t * 40) * .9 * e; g.eye = 0; g.shut = 1; g.happy = 0; K = 40; }
      if (this.act === 'nuzzle') { g.hx += .28 * e; g.hy += s1(this.actT * 9) * .2 * e; g.hz += s1(this.actT * 9 + 1) * .18 * e; g.happy = 1; g.eye = 0; g.px += .06 * e; }
      if (this.act === 'hop') { g.y += e * .42; g.fl = g.fr = -.5 * e; g.bl = g.br = .5 * e; }
      if (this.act === 'spin') { this.mesh.rotation.y = q * TAU; g.y += e * .3; }
      if (this.act === 'yawn') { g.jaw = e * .85; g.hx -= .35 * e; g.eye = 1 - e; g.shut = e > .4 ? 1 : 0; }
      if (this.act === 'nod') g.hx += s1(q * 12) * .2;
      if (this.act === 'eat') { g.hx += .62 * e; g.jaw = Math.abs(s1(this.actT * 13)) * .25 * e; g.cx += .18 * e; }
      if (this.act === 'sneeze') { g.hx += q < .6 ? -.4 * q : .5 * (1 - q) * 2; g.shut = 1; g.eye = 0; g.jaw = q > .6 ? .4 : 0; K = 30; }
      if (this.act === 'scratch') { g.bl = -1.2 + s1(t * 34) * .3; g.rz += .16 * e; g.hz += .32 * e; g.eye = .4; g.happy = 1; }
      if (this.act === 'wave') { g.fl = -1.5 * e + s1(t * 14) * .25 * e; g.px -= .12 * e; g.happy = 1; g.eye = 0; }
      if (q >= 1) { this.act = null; this.mesh.rotation.y = 0; }
    }
    if (this.sing > 0) { g.jaw = Math.max(g.jaw, .22 + .28 * Math.abs(s1(t * 9 + this.phase))) * clamp(this.sing * 6); g.hx -= .3; g.happy = 1; g.eye = 0; this.sing -= dt; }
    this.blink -= dt; if (this.blink < 0) { if (this.blink < -.13) this.blink = Math.random() < .2 ? .12 : rand(1.6, 5.5); g.eye = Math.min(g.eye, .08); }
    for (const n in p) p[n] = damp(p[n], g[n], n === 'eye' || n === 'happy' || n === 'shut' ? 32 : K, dt);
    // mola de amassar e esticar
    this.sqV += ((1 - this.squash) * 210 - this.sqV * 15) * dt; this.squash = clamp(this.squash + this.sqV * dt, .55, 1.4); const sq = this.squash * p.sq, xz = 1 / Math.sqrt(sq);
    this.mesh.scale.set(xz, sq, xz);
    const Y = P.by; J.body.position.y = Y + p.y * (this.baby ? .56 : 1) * 1; J.body.rotation.set(p.px, 0, p.rz); J.chest.rotation.set(p.cx, p.cy, 0); J.head.rotation.set(p.hx, p.hy, p.hz, 'YXZ');
    J.jaw.rotation.x = p.jaw; J.earL.rotation.set(p.ear * .6, 0, -.0 + p.ear * .5); J.earR.rotation.set(p.ear * .6, 0, -p.ear * .5);
    if (this.earFl > 0) { this.earFl -= dt; J.earL.rotation.z += s1(t * 40) * .4; } else if (Math.random() < dt * .16) this.earFl = .22;
    const ls = 1 - p.short * .62; for (const [n, v, x] of [['FL', p.fl, 1], ['FR', p.fr, -1], ['BL', p.bl, 1], ['BR', p.br, -1]]) { const b = J[n]; b.rotation.set(v, 0, x * p.spl); b.scale.y = ls; J[n + 'f'].rotation.x = -v * .75; }
    const eo = p.eye * (1 - Math.min(1, p.happy + p.shut)), ar = Math.max(p.happy, p.shut); for (const n of ['L', 'R']) { J['eye' + n].scale.set(eo > .04 ? 1 : .001, Math.max(.001, eo), eo > .04 ? 1 : .001); const a = J['arc' + n]; a.scale.setScalar(ar > .5 ? 1 : .001); a.rotation.x = p.shut > p.happy ? Math.PI : 0; a.position.y = (p.shut > p.happy ? .185 : .2) * P.hs; const b = J['brow' + n]; b.rotation.x = p.brow * .55; b.position.y = (.2 + .13 * P.eye) * P.hs + Math.abs(p.brow) * .012; }
    if (this.wet > 0) { this.wet = Math.max(0, this.wet - dt * .06); this.u.uWetF.value = this.wet; }
  }
  headPos(out) { return this.J.head.getWorldPosition(out); }
}
