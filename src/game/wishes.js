// Quem mora com você: conversa, desejos, amizade, passeio, roupa, nome.
import { S, save } from '../save.js';
import { L } from '../i18n.js';
import * as ui from '../ui/ui.js';
import * as fx from '../fx.js';
import { fig, dropFig } from '../ui/figs.js';
import { icon } from '../ui/icons.js';
import { sfx } from '../audio/sfx.js';
import { sting } from '../audio/music.js';
import { pl } from '../actors/player.js';
import * as parade from '../actors/parade.js';
import * as bb from '../actors/babies.js';
import * as resid from '../actors/residents.js';
import { TR } from '../data/traits.js';
import { FRUITS } from '../data/fruits.js';
import { PLACES } from '../data/places.js';
import { OUTFITS, wear } from '../data/outfits.js';
import { PROJ } from './projects.js';
import { provide } from './interact.js';
import { gainOutfit, give } from './collect.js';
import { scene, chat, wait } from './cutscene.js';
import { on, emit, after, rand, pick, dist2, strHash } from '../util.js';
import { hop } from '../actors/move.js';
import { clock } from '../world/sky.js';
import { wardrobe } from '../ui/dress.js';
// três desejos por morador: fruta → passeio → roupa ou obra. hearts = desejos feitos.
export const hearts = id => S.fam[id]?.w || 0;
export function wish(id) {
  const b = bb.baby(id), f = S.fam[id]; if (!f || !b) return null; const w = f.w || 0; if (w >= 3) return null; const h = strHash(id); const pl0 = Object.keys(PLACES).filter(k => bb.open[PLACES[k].r] && PLACES[k].r < 6);
  if (w === 0) return { k: 'fruta', f: b.f, i: b.f, t: [`Tô com vontade de ${FRUITS[b.f].n[0]}.`, `I’m craving ${FRUITS[b.f].n[1]}.`] };
  if (w === 1) { let l = b.l || pl0[h % pl0.length]; if (!PLACES[l] || !bb.open[PLACES[l].r]) l = PLACES[l] && f.lq || pl0[h % pl0.length]; return { k: 'lugar', l, i: 'mapa', t: [`Queria conhecer: ${PLACES[l].n[0]}. Me leva pra passear?`, `I’d love to see ${PLACES[l].n[1]}. Will you take me?`] }; }
  let o = b.w || Object.keys(OUTFITS).filter(k => !OUTFITS[k].npc)[h % 48]; if (o.startsWith('proj:')) { const p = o.slice(5); return { k: 'obra', p, i: 'obra', t: S.proj[p] ? [`Quero estrear isso com você: ${PROJ[p].n[0].toLowerCase()}!`, `I want to try the ${PROJ[p].n[1].toLowerCase()} with you!`] : [`Sonhei que a gente tinha: ${PROJ[p].n[0].toLowerCase()}.`, `I dreamed we had a ${PROJ[p].n[1].toLowerCase()}.`] }; } return { k: 'roupa', o, i: 'roupa', t: [`Já pensou eu de ${OUTFITS[o].n[0].toLowerCase()}?`, `Imagine me in a ${OUTFITS[o].n[1].toLowerCase()}!`] };
}
export const canGrant = id => { const w = wish(id); if (!w) return false; if (w.k === 'fruta') return (S.fruit[w.f] || 0) > 0; if (w.k === 'roupa') return !!S.outfits[w.o]; if (w.k === 'obra') return !!S.proj[w.p]; return false; };
const memb = id => resid.byId(id) || parade.line.find(m => m.b.id === id);
export function grant(id, how) {
  const f = S.fam[id], b = bb.baby(id), m = memb(id); if (!f) return; f.w = (f.w || 0) + 1; S.stat.desejos++; const n = bb.nameOf(id); if (m) { m.capy.feel('feliz', 6); hop(m, 5); fx.hearts({ x: m.x, y: m.y + .6, z: m.z }, 12); sfx('filhote', { b, at: m, k: 'feliz' }); } sting(f.w >= 3 ? 'grande' : 'item'); emit('desejo', id);
  if (f.w < 3) { ui.toast({ t: `<b>${n}</b> ${'♥'.repeat(f.w)}${'♡'.repeat(3 - f.w)}`, sub: L([['Barriga feliz.', 'Que passeio!'][f.w - 1], ['Happy belly.', 'What an outing!'][f.w - 1]]), fig: ['bebe', id], cls: 'rosa', d: 3 }); save(true); return; }
  scene(async () => { if (m) { await wait(.4); } await ui.say(n, b.am || pick(AMT), { f: 420 + (b.voz || .5) * 260 }); const gift = pick(Object.keys(FRUITS).filter(k => S.got[k]).concat(b.f)); give(gift, 4, m || pl.pos); ui.toast({ t: L([`${n} é amigo do peito`, `${n} is a true friend`]), sub: L(['e desenterrou um presente pra você', 'and dug up a gift for you']), fig: ['bebe', id], cls: 'rosa' }); save(true); });
}
const AMT = [['Eu vim de longe porque me disseram que aqui a água era morna. Não disseram que você também era.', 'I came a long way because they said the water was warm here. They didn’t say you were too.'], ['Eu ia só passar uma noite. Já faz quantas?', 'I was only staying one night. How many has it been?'], ['Na estrada eu inventei uma casa. Era igualzinha a esta, mas sem o pato.', 'On the road I made up a home. It was just like this one, minus the duck.'], ['Agora quando eu canto alguém responde. Que coisa boa.', 'Now when I sing, someone answers. What a lovely thing.']];
const OI = { curioso: [['Por que a água é molhada só de um lado?', 'Why is water only wet on one side?'], ['Você já olhou embaixo daquela pedra? Tem outra pedra.', 'Have you looked under that rock? There’s another rock.']], comilao: [['Almocei. Agora tô esperando o almoço.', 'I had lunch. Now I’m waiting for lunch.'], ['Nuvem tem gosto de quê?', 'What do clouds taste like?']], cantor: [['Fiz uma música! Só tem uma nota, mas é uma nota boa.', 'I wrote a song! It only has one note, but it’s a good one.'], ['Eu canto e o lago faz segunda voz.', 'I sing and the lake does the harmony.']], valente: [['Vigiei o lago a noite toda. Um sapo veio. Conversamos.', 'I guarded the lake all night. A toad came. We talked it out.'], ['Tá tudo sob controle. Eu sou o controle.', 'Everything’s under control. I am the control.']], dorminhoco: [['Zzz… oi… zzz.', 'Zzz… hi… zzz.'], ['Tirei um cochilo pra descansar da soneca.', 'I took a doze to rest from my nap.']], bagunceiro: [['Não fui eu. O que foi?', 'It wasn’t me. What happened?'], ['O Síndico tá me procurando? Fala que eu mudei.', 'Is the Warden looking for me? Tell him I moved.']], carinhoso: [['Encosta aqui um tiquinho.', 'Lean here a little bit.'], ['Guardei esse abraço desde ontem.', 'I’ve been saving this hug since yesterday.']], dancarino: [['Um, dois, três, splash!', 'One, two, three, splash!'], ['Meu pé dança e eu vou atrás.', 'My feet dance and I follow.']], medroso: [['Ouvi um barulho! Ah. Era eu.', 'I heard a noise! Oh. It was me.'], ['Fica aqui até eu fingir que não tô com medo?', 'Stay till I can pretend I’m not scared?']], aventureiro: [['Amanhã eu escalo o pato.', 'Tomorrow I’m climbing the duck.'], ['Fui até a outra margem. É longe! Tem outra beirada lá.', 'I went to the far shore. It’s far! There’s another edge there.']], tagarela: [['Oi! Sabe o que eu vi? Tudo! Vou contar desde o começo!', 'Hi! Guess what I saw? Everything! I’ll tell you from the start!'], ['Conversei com o eco. Ele concorda comigo em tudo.', 'I chatted with the echo. It agrees with me on everything.']], sabido: [['Tecnicamente, boiar é cair muito devagar.', 'Technically, floating is falling very slowly.'], ['Contei os pingos. São muitos.', 'I counted the drops. There are many.']] };
export const heartsHTML = id => `<span class="cor">${[0, 1, 2].map(i => icon('coracao', i < hearts(id) ? '' : 'oco')).join('')}</span>`;
export const wear3 = (id, w) => { S.fam[id].wear = w; const m = memb(id); if (m) resid.dress(m, id); };
export function card(id, m) {
  const f = S.fam[id], b = bb.baby(id); if (!f || !b) return; if (m) { m.capy.feel('feliz', 2); m.at = Math.max(m.at, 6); m.st = m.sw ? m.st : 'oi'; m.tgt = null; sfx('filhote', { b, at: m, k: 'oi', v: .8 }); } const line = L(pick(OI[b.tr]));
  return ui.open({ t: bb.nameOf(id), icon: 'capi', cls: 'sol', w: 540, body(p, s) {
    const w = wish(id), inL = S.line.includes(id), tr = TR[b.tr]; const fc = ui.$('<div class="fic"></div>', p); fc.append(fig('bebe', id)); ui.$(`<div>${heartsHTML(id)}<p>“${line}”</p>${w ? `<p style="display:flex;gap:8px;align-items:center">${icon(w.i)}<b>${L(w.t)}</b></p>` : `<p><b>${L(['Amigo do peito.', 'A true friend.'])}</b> ${b.am ? `<br>“${L(b.am)}”` : ''}</p>`}</div>`, fc); ui.$(`<p class="dica"><b>${L(tr.n)}</b>: ${L(tr.dom).toLowerCase()}, ${L(['no desfile', 'when in your parade'])}.</p>`, p);
    const o = ui.$('<div class="ops"></div>', p); if (w && canGrant(id)) ui.op(o, w.i, L(w.k === 'fruta' ? ['Dar ' + FRUITS[w.f].n[0], 'Give ' + FRUITS[w.f].n[1]] : w.k === 'roupa' ? ['Vestir ' + OUTFITS[w.o].n[0], 'Put on ' + OUTFITS[w.o].n[1]] : ['Estrear juntos', 'Try it together']), () => { s.close(); if (w.k === 'fruta') { S.fruit[w.f]--; emit('frutas'); if (m) { m.capy.play('eat'); } } if (w.k === 'roupa') { const h = OUTFITS[w.o].slot === 'head'; wear3(id, { ...(f.wear || {}), ...(h ? { head: w.o, hp: 'centro' } : { body: w.o, bp: 'meio' }) }); dropFig('bebe:' + id); } if (w.k === 'obra' && m && !inL) { const sp = resid.spots.find(q => !q.busy); if (sp) { m.at = -1; } } after(.25, () => grant(id)); }, 'rosa', 'data-first');
    ui.op(o, 'chamego', L(['Chamego', 'Cuddle']), () => { s.close(); cuddle(id, m); }, 'sol', w && canGrant(id) ? '' : 'data-first'); if (m && !inL && S.line.length < 12) ui.op(o, 'pe', L(['Vem passear!', 'Come for a walk!']), () => { s.close(); invite(id, m); }, 'mato'); if (inL) ui.op(o, 'casa', L(['Pode ir pra casa', 'You can go home']), () => { s.close(); dismiss(id); }, 'ceu'); ui.op(o, 'roupa', L(['Vestir', 'Dress up']), () => { s.close(); wardrobe(id); }, 'lil'); ui.op(o, 'texto', L(['Mudar o nome', 'Rename']), () => ui.askName(L(['Novo nome', 'New name']), L(['O antigo era tão bonito… mas tá bom.', 'The old one was so pretty… but alright.']), bb.nameOf(id), v => { f.n = v; save(true); s.close(); card(id, m); }, { max: 16, icon: 'capi', cls: 'sol' }), ''); } });
}
export function cuddle(id, m) { m ||= memb(id); S.stat.chamegos++; pl.capy.play('nuzzle', 1.4); pl.capy.feel('feliz', 3); pl.lock = 1; sfx('chamego'); if (m) { pl.yaw = Math.atan2(m.x - pl.pos.x, m.z - pl.pos.z); m.capy.play('nuzzle', 1.4); m.capy.feel('feliz', 4); fx.hearts({ x: m.x, y: m.y + .5, z: m.z }, bb.inParade('carinhoso') ? 14 : 7); after(.6, () => sfx('filhote', { b: m.b, at: m, k: 'feliz' })); } emit('chamego', id); }
export function invite(id, m) { m ||= resid.byId(id); if (!m || S.line.length >= 12) return; resid.drop(m, true); m.pose = null; m.fix = false; m.st = null; hop(m, 5); parade.join(m); S.line.push(id); sfx('filhote', { b: m.b, at: m, k: 'ri' }); ui.fam(true); emit('entrouGuia', id); }
export function dismiss(id) { const m = parade.line.find(m => m.b.id === id); if (!m) return; parade.leave(m); S.line = S.line.filter(i => i !== id); ui.fam(true); sfx('filhote', { b: m.b, at: m, k: 'oi' }); const h = S.fam[id]?.h || 1; let t = 0; m.pose = null; resid.res.push(m); m.id = id; m.st = 'casa'; m.at = 99; m.oi = 1; m.tgt = null; m.hold = (q, dt) => { t += dt; const a = m.yaw0 ??= Math.atan2(-m.x, -m.z); resid.steerOut(m, a, dt); if (t > 4.5) { m.hold = null; if (dist2(m.x, m.z, 0, 0) > 70) { resid.drop(m); } else { m.at = 0; } } }; }
export function dismissAll() { for (const id of S.line.slice()) if (S.fam[id]) dismiss(id); }
provide.push(offer => { if (bb.pausedW.v) return; for (const m of resid.res) { if (m.hold || m.spot?.rota && m.fase) continue; const id = m.id, g = canGrant(id); if (Math.abs(m.x - pl.pos.x) > 4 || Math.abs(m.z - pl.pos.z) > 4) continue; offer(m.x, m.y, m.z, m.sw ? 2.9 : 2.3, { icon: g ? 'presente' : 'capi', label: [bb.nameOf(id), bb.nameOf(id)], pri: g ? .9 : 0, h: 1.45, dy: 3.2, do: () => card(id, m) }); }
  if (pl.speed < .3 && pl.idle > 1.1) for (const m of parade.line) if (Math.cos(Math.atan2(m.x - pl.pos.x, m.z - pl.pos.z) - pl.yaw) > .55) offer(m.x, m.y, m.z, 3.5, { icon: canGrant(m.b.id) ? 'presente' : 'chamego', label: [bb.nameOf(m.b.id), bb.nameOf(m.b.id)], pri: S.fam[m.b.id] ? -.7 : -1, h: 1.75, do: () => S.fam[m.b.id] ? card(m.b.id, m) : cuddle(m.b.id, m) }); });
// passeio realizado: chegou ao lugar sonhado com ele na fila
let t = 0; export function update(dt) { if ((t -= dt) > 0) return; t = .8; for (const m of parade.line) { const id = m.b.id; if (!S.fam[id]) continue; const w = wish(id); if (w?.k !== 'lugar') continue; const p = PLACES[w.l].p; if (dist2(p[0], p[1], pl.pos.x, pl.pos.z) < (PLACES[w.l].s != null ? 20 : 12)) { S.fam[id].lq = null; grant(id, 'lugar'); t = 4; return; } } }
export const wishers = () => resid.res.filter(m => S.fam[m.id] && canGrant(m.id));
