// O espelho da Zuzu: escolher, posicionar e ver na hora, na mãe ou em qualquer filhote.
import { claro } from '../game/cutscene.js';
import * as T from '../../vendor/three.js';
import { G } from '../env.js';
import { S, save } from '../save.js';
import { L } from '../i18n.js';
import * as ui from './ui.js';
import { fig, dropFig } from './figs.js';
import { icon } from './icons.js';
import { OUTFITS, wear } from '../data/outfits.js';
import { pl } from '../actors/player.js';
import * as parade from '../actors/parade.js';
import * as resid from '../actors/residents.js';
import * as bb from '../actors/babies.js';
import { shot, endShots, cam } from '../camera.js';
import { sfx } from '../audio/sfx.js';
import { emit, after } from '../util.js';
import { block } from '../game/interact.js';
import { I } from '../input.js';
const all = () => Object.keys(OUTFITS).filter(k => !OUTFITS[k].npc); export const owned = () => all().filter(k => S.outfits[k]); export const total = () => all().length;
export function wardrobe(id = 'mae') {
  const mae = id === 'mae', get = () => mae ? S.wearing : S.fam[id]?.wear, m = mae ? null : resid.byId(id) || parade.line.find(m => m.b.id === id); const capy = mae ? pl.capy : m?.capy; let tab = 0; if (!capy) return; const r = capy.root.position; block.v++; pl.lock = 1e9; ui.show(false); if (m && !m.hold && resid.res.includes(m)) { m.hold = (q, dt) => { m.capy.pose = m.sw ? 'float' : 'idle'; m.capy.speed = 0; }; }
  const yaw = () => capy.root.rotation.y, port = innerWidth < innerHeight, k = mae ? 1 : .62; let rot = claro(r, (port ? 8.6 : 5.6) * k, 1.9 * k, capy.root.rotation.y + .5, [0, -1, .6, -1.6, 1.2, 1.9, -2.3]) - capy.root.rotation.y; const from = () => { const a = yaw() + rot, d = (port ? 8.6 : 5.6) * k; return new T.Vector3(r.x + Math.sin(a) * d, r.y + 1.9 * k, r.z + Math.cos(a) * d); }, look = () => { const a = yaw() + rot, s = port ? 0 : 1.35 * k; return new T.Vector3(r.x - Math.cos(a) * -s, r.y + (port ? -.3 : .85) * k, r.z + Math.sin(a) * -s); }; shot({ from, look, t: 1e6, fov: 42, blend: .7, hold: true });
  const set = w => { if (w && !w.head && !w.body) w = null; if (mae) { S.wearing = w; S.flags.vestiu = 1; } else { S.fam[id].wear = w; dropFig('bebe:' + id); } wear(capy, w); capy.bump(1.16); capy.play('spin', .6); capy.feel('feliz', 2); sfx('abre'); };
  const s = ui.open({ bare: 1, body(p, s) {
    const cur = get() || {}, slot = tab ? 'body' : 'head'; const box = ui.$(`<div class="fol pap lil" style="pointer-events:auto;${port ? 'position:fixed;left:10px;right:10px;bottom:calc(10px + var(--sab));max-height:52vh;width:auto' : 'position:fixed;right:18px;top:18px;bottom:18px;width:min(430px,46vw);max-height:none'}"><header>${icon('roupa')}<h2>${mae ? L(['Guarda-roupa', 'Wardrobe']) : bb.nameOf(id)}</h2><button class="fechar pap" data-f>${icon('ok')}</button></header><div class="tabs"></div><div class="corpo"></div></div>`, p); box.querySelector('.fechar').onclick = () => s.close(); const t = box.querySelector('.tabs'), c = box.querySelector('.corpo');
    [['chapeu', ['Cabeça', 'Head']], ['roupa', ['Corpo', 'Body']]].forEach(([i, n], k) => { const b = ui.$(`<button class="${k === tab ? 'on' : ''}" data-f data-k="t${k}">${icon(i)}${L(n)}</button>`, t); b.onclick = () => { tab = k; sfx('pagina'); s.redraw(); }; }); const has = slot === 'head' ? cur.head : cur.body && OUTFITS[cur.body].slot === 'body' && cur.body; if (has) { const o = ui.$('<div class="ops" style="margin:0 0 10px"></div>', c), key = slot === 'head' ? 'hp' : 'bp'; (slot === 'head' ? [['esquerda', ['Esquerda', 'Left']], ['centro', ['Meio', 'Middle']], ['direita', ['Direita', 'Right']]] : [['frente', ['Na frente', 'Front']], ['meio', ['No meio', 'Middle']], ['tras', ['Atrás', 'Back']]]).forEach(([v, n]) => { const on = (cur[key] || (key === 'hp' ? 'centro' : 'meio')) === v; ui.op(o, '', L(n), () => { set({ ...cur, [key]: v }); s.redraw(); }, on ? 'sol' : '', `data-k="${v}"`); }); }
    const g = ui.$('<div class="gr"></div>', c); const cell = (oid, sel) => { const b = ui.$(`<button data-f data-k="${oid || '0'}" class="${sel ? 'sel' : ''}">${oid ? '' : icon('x', 'fig')}<span>${oid ? L(OUTFITS[oid].n) : L(['Nada', 'Nothing'])}</span></button>`, g); if (oid) b.prepend(fig('roupa', oid)); b.onclick = () => { const w = { ...(get() || {}) }; if (slot === 'head') w.head = oid; else w.body = oid; if (!oid) delete w[slot === 'head' ? 'head' : 'body']; set(w); s.redraw(); }; }; const list = owned().filter(k => (OUTFITS[k].slot === 'head') === (slot === 'head')); cell(null, !cur[slot]); for (const k of list) cell(k, cur[slot] === k); if (!list.length) ui.$(`<p class="dica" style="grid-column:1/-1;font-family:inherit">${L(['Ainda não achou nenhuma. O varal voou com a Chuvarada: procure brilhos pelo caminho.', 'Nothing here yet. The clothesline blew away in the storm: look for sparkles along the way.'])}</p>`, g);
  }, onClose() { ui.show(true); endShots(pl); block.v = Math.max(0, block.v - 1); pl.lock = .2; if (m) m.hold = null; const a = yaw(); cam.yaw = Math.atan2(G.camera.position.x - pl.pos.x, G.camera.position.z - pl.pos.z); save(true); emit('vestiu', id); }, nav(n) { if (n === 'prev' || n === 'next') { rot += n === 'next' ? .5 : -.5; return true; } } }); return s;
}
