// Voltar é gostoso: carta, cesta, viajante. Faltar não custa nada.
import { S, save } from '../save.js';
import { L, list, lang } from '../i18n.js';
import { on, emit, pick, rng, strHash } from '../util.js';
import * as ui from '../ui/ui.js';
import * as bb from '../actors/babies.js';
import { FRUITS } from '../data/fruits.js';
import { PROJ, basket } from './projects.js';
import { give } from './collect.js';
import { provide } from './interact.js';
import { sfx } from '../audio/sfx.js';
import { sting } from '../audio/music.js';
import { pl } from '../actors/player.js';
import { ONTEM, SEMPRE } from '../data/cartas.js';
import { icon } from '../ui/icons.js';
import { fig } from '../ui/figs.js';
const key = () => { const d = new Date(); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
const names = r => { const l = Object.keys(S.fam); if (!l.length) return null; const a = l[(r() * l.length) | 0]; let b = l[(r() * l.length) | 0]; if (b === a) b = l[(l.indexOf(a) + 1) % l.length]; return [bb.nameOf(a), bb.nameOf(b), a, b]; };
const FEST = [[(m, d) => m === 6 && d < 31, ['Junho! O João pendurou bandeirinha até no Síndico.', 'June! João hung little flags on everything, even the Warden.'], 'chapeu_junino'], [(m, d) => m === 12 && d >= 20 && d <= 26, ['Feliz Natal! {a} deixou mangas na sua porta. Uma só veio mordida.', 'Merry Christmas! {a} left mangoes at your door. Only one has a bite in it.'], 'gorro_noel'], [(m, d) => m === 1 && d <= 3, ['Feliz ano novo! {a} prometeu acordar cedo. Já desistiu.', 'Happy new year! {a} promised to wake up early. Already gave up.']], [(m, d) => m === 6 && d === 12, ['Feliz Dia dos Namorados. {a} e {b} fizeram um coração de pedra. Tá torto. Tá lindo.', 'Happy Sweethearts’ Day. {a} and {b} made a heart out of stones. It’s crooked. It’s beautiful.']]];
export function check() {
  const k = key(); if (S.today?.k === k) return; const first = !S.today; S.today = { k, trav: {}, box: false, basket: false }; if (first || !Object.keys(S.fam).length) { S.today.box = true; return; } const r = rng(k + S.tseed), n = names(r); const ev = (S.diario || []).filter(e => ONTEM[e[0]]), e = ev.length && r() < .65 ? ev[(r() * ev.length) | 0] : null; S.diario = []; const m = Math.floor(k / 100) % 100, d = k % 100, f = FEST.find(x => x[0](m, d)); S.lt ||= []; const dif = l => { const q = l.filter(t => !S.lt.includes(t[0].slice(0, 24))), t = (q.length ? q : l)[(r() * (q.length || l.length)) | 0]; S.lt.push(t[0].slice(0, 24)); if (S.lt.length > 34) S.lt.shift(); return t; }; const t = f && !S.lt.includes(f[1][0].slice(0, 24)) ? (S.lt.push(f[1][0].slice(0, 24)), f[1]) : dif(e && ONTEM[e[0]].some(q => !S.lt.includes(q[0].slice(0, 24))) ? ONTEM[e[0]] : SEMPRE); const v = { a: n[0], b: n[1], x: e?.[1] || n[0], y: e?.[2] || n[1] }, date = `${d}/${m}`; S.letters.push({ t: [L([t[0]], v), t[1].replace(/\{(\w)\}/g, (q, c) => v[c])], a: `${n[0]}, ${date}`, id: n[2], x: f?.[2] }); if (S.letters.length > 60) S.letters.shift(); S.today.gift = t === f?.[1] && m === 12 ? 'manga' : Object.keys(FRUITS).filter(q => S.got[q])[(r() * 99 | 0) % Math.max(1, Object.keys(S.got).length)] || 'manga'; save(true);
}
export const mail = () => S.today && !S.today.box && S.letters.length > 0;
const BX = { x: 4.2, z: 45.5 };
provide.push(offer => { if (mail()) offer(BX.x, pl.pos.y, BX.z, 2.6, { icon: 'carta', label: ['Abrir a carta', 'Open the letter'], pri: 1.4, h: 2, do: openMail }); if (S.proj.pomar && basket.x != null && !S.today?.basket && !(S.today?.k == null)) offer(basket.x, basket.y, basket.z, 2.5, { icon: 'presente', label: ['Cesta de hoje', 'Today’s basket'], pri: .8, do: () => { S.today.basket = true; const g = Object.keys(FRUITS).filter(k => S.got[k]); for (let i = 0; i < 4; i++) give(pick(g.length ? g : ['manga']), 2, { x: basket.x, y: basket.y + .8, z: basket.z }); sting('item'); save(true); } }); });
export function openMail() { const c = S.letters[S.letters.length - 1]; S.today.box = true; sfx('pagina'); ui.open({ t: ['Carta de casa', 'Letter from home'], icon: 'carta', cls: '', w: 500, body(p, s) { const f = ui.$('<div class="fic"></div>', p); f.append(fig('bebe', c.id)); ui.$(`<div><p style="font-size:calc(18.5px*var(--ts))">${L(c.t)}</p><p style="text-align:right"><b>${c.a}</b></p></div>`, f); ui.op(ui.$('<div class="ops"></div>', p), 'coracao', L(['Que saudade', 'I missed you too']), () => s.close(), 'rosa', 'data-first'); }, onClose() { give(S.today.gift, 5, { x: BX.x, y: pl.pos.y + 1.2, z: BX.z }); if (c.x && !S.outfits[c.x]) emit('ganharoupa', c.x); save(true); } }); }
