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
import { icon } from '../ui/icons.js';
import { fig } from '../ui/figs.js';
const key = () => { const d = new Date(); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
const names = r => { const l = Object.keys(S.fam); if (!l.length) return null; const a = l[(r() * l.length) | 0]; let b = l[(r() * l.length) | 0]; if (b === a) b = l[(l.indexOf(a) + 1) % l.length]; return [bb.nameOf(a), bb.nameOf(b), a, b]; };
const C = [ // cartas: fatos da noite, com quem mora de verdade aí
  ['{a} dormiu em cima de {b}. {b} achou ótimo, porque tava frio. {a} achou ótimo, porque tava {b}.', '{a} slept on top of {b}. {b} loved it because it was cold. {a} loved it because it was {b}.'],
  ['Hoje {a} ensinou {b} a boiar de olho fechado. Os dois foram parar na outra margem. Voltaram a pé, discutindo.', 'Today {a} taught {b} to float with eyes closed. They both ended up on the far shore. They walked back, arguing.'],
  ['Choveu um tiquinho de madrugada. {a} fechou os olhos bem forte. {b} foi ficar do lado e não disse nada. Era o que precisava.', 'It rained a little at dawn. {a} shut both eyes very tight. {b} went and sat close and said nothing. It was just what was needed.'],
  ['O Síndico multou {a} por “excesso de fofura em área comum”. {b} pagou a multa com uma folha.', 'The Warden fined {a} for “excessive cuteness in a common area”. {b} paid the fine with a leaf.'],
  ['{a} fez uma pergunta e {b} não sabia. Perguntaram pra vó. A vó não sabia. Agora ninguém dorme. A pergunta era: água cansa?', '{a} asked something and {b} didn’t know. They asked Gran. Gran didn’t know. Now nobody can sleep. The question was: does water get tired?'],
  ['Escondemos um presente pra você. {a} contou pra {b}, {b} contou pra todo mundo. Finge surpresa.', 'We hid a present for you. {a} told {b}, {b} told everyone. Please act surprised.'],
  ['{a} sonhou que você tinha chegado. Aí acordou e contou o sonho pra {b}. Os dois ficaram olhando o caminho até dar fome.', '{a} dreamed you had come back. Then woke up and told {b}. They both watched the path until they got hungry.'],
  ['Campeonato de cochilo: {a} em primeiro, {b} em segundo. O terceiro lugar ainda não acordou pra receber.', 'Nap championship: {a} first, {b} second. Third place hasn’t woken up to collect the prize.'],
  ['{a} aprendeu a assobiar. {b} aprendeu a tapar o ouvido.', '{a} learned to whistle. {b} learned to cover both ears.'],
  ['Teve estrela cadente. {a} pediu fruta. {b} pediu você. Os dois pedidos tão chegando, pelo visto.', 'There was a shooting star. {a} wished for fruit. {b} wished for you. Looks like both are arriving.'],
];
const FEST = [[(m, d) => m === 6 && d < 31, ['Junho! O João pendurou bandeirinha até no Síndico.', 'June! João hung little flags on everything, even the Warden.'], 'chapeu_junino'], [(m, d) => m === 12 && d >= 20 && d <= 26, ['Feliz Natal! {a} deixou uma manga na sua porta. Com uma mordida só.', 'Merry Christmas! {a} left a mango at your door. With only one bite in it.'], 'gorro'], [(m, d) => m === 1 && d <= 3, ['Feliz ano novo! {a} prometeu acordar cedo. Já desistiu.', 'Happy new year! {a} promised to wake up early. Already gave up.']], [(m, d) => m === 6 && d === 12, ['Feliz Dia dos Namorados. {a} e {b} fizeram um coração de pedra. Tá torto. Tá lindo.', 'Happy Sweethearts’ Day. {a} and {b} made a heart out of stones. It’s crooked. It’s beautiful.']]];
export function check() {
  const k = key(); if (S.today?.k === k) return; const first = !S.today; S.today = { k, trav: {}, box: false, basket: false }; if (first || !Object.keys(S.fam).length) { S.today.box = true; return; } const r = rng(k + S.tseed), n = names(r); const m = Math.floor(k / 100) % 100, d = k % 100, f = FEST.find(x => x[0](m, d)); const t = f ? f[1] : C[(k + S.letters.length) % C.length]; const v = { a: n[0], b: n[1] }, date = `${d}/${m}`; S.letters.push({ t: [L([t[0]], v), t[1].replace(/\{(\w)\}/g, (q, c) => v[c])], a: `${n[0]}, ${date}`, id: n[2], x: f?.[2] }); if (S.letters.length > 60) S.letters.shift(); S.today.gift = Object.keys(FRUITS).filter(q => S.got[q])[(r() * 99 | 0) % Math.max(1, Object.keys(S.got).length)] || 'manga'; save(true);
}
export const mail = () => S.today && !S.today.box && S.letters.length > 0;
const BX = { x: 4.2, z: 45.5 };
provide.push(offer => { if (mail()) offer(BX.x, pl.pos.y, BX.z, 2.6, { icon: 'carta', label: ['Abrir a carta', 'Open the letter'], pri: 1.4, h: 2, do: openMail }); if (S.proj.pomar && basket.x != null && !S.today?.basket && !(S.today?.k == null)) offer(basket.x, basket.y, basket.z, 2.5, { icon: 'presente', label: ['Cesta de hoje', 'Today’s basket'], pri: .8, do: () => { S.today.basket = true; const g = Object.keys(FRUITS).filter(k => S.got[k]); for (let i = 0; i < 4; i++) give(pick(g.length ? g : ['manga']), 2, { x: basket.x, y: basket.y + .8, z: basket.z }); sting('item'); save(true); } }); });
export function openMail() { const c = S.letters[S.letters.length - 1]; S.today.box = true; sfx('pagina'); ui.open({ t: ['Carta de casa', 'Letter from home'], icon: 'carta', cls: '', w: 500, body(p, s) { const f = ui.$('<div class="fic"></div>', p); f.append(fig('bebe', c.id)); ui.$(`<div><p style="font-size:calc(18.5px*var(--ts))">${L(c.t)}</p><p style="text-align:right"><b>${c.a}</b></p></div>`, f); ui.op(ui.$('<div class="ops"></div>', p), 'coracao', L(['Que saudade', 'I missed you too']), () => s.close(), 'rosa', 'data-first'); }, onClose() { give(S.today.gift, 5, { x: BX.x, y: pl.pos.y + 1.2, z: BX.z }); if (c.x && !S.outfits[c.x]) emit('ganharoupa', c.x); save(true); } }); }
