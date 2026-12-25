// O varal da Chuvarada: 60 peças, todas costuradas por código. As 48 primeiras vêm de Capy2 (mesmos ids).
import { Color } from '../../vendor/three.js';
import { loft, box, cyl, cone, ball, sph, tor, limb, quad, leaf, xf, join, paint, blob, tube } from '../geo.js';
import { bodySec, bodyW } from '../actors/capy.js';
import { TAU } from '../util.js';
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => xf(g, x, y, z, rx, ry, rz);
const petals = (n, r, w, col, core, s = 1) => [Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return ball(w, col, { d: 0 }).scale(1, .45, 1).translate(Math.cos(a) * r, 0, Math.sin(a) * r); }), ball(w * .8, core, { d: 0 }).translate(0, .03, 0)].flat().map(g => g.scale(s, s, s));
const bow = (c, s = 1) => [ball(.12, c).scale(1.35, .85, .6).translate(-.15, 0, 0), ball(.12, c).scale(1.35, .85, .6).translate(.15, 0, 0), ball(.065, new Color(c).multiplyScalar(.8).getHex())].map(g => g.scale(s, s, s));
const star = (r, c) => [0, 1, 2, 3, 4].map(i => cone(r * .42, r, c, 4).translate(0, r * .55, 0).rotateZ(i / 5 * TAU).scale(1, 1, .5)).concat(ball(r * .42, c, { d: 0 }).scale(1, 1, .6));
const hat = (brim, top, h, c, band) => [cyl(brim, brim * 1.06, .045, c, 12).translate(0, .02, 0), cyl(top * .92, top, h, c, 10).translate(0, h / 2 + .03, 0), band != null && cyl(top * 1.05, top * 1.06, .06, band, 10).translate(0, .07, 0)];
const bug = (c, list) => [ball(.13, c).scale(1, .72, 1.25).translate(0, .08, 0), ...list];
const eyes = (y, z, s = .1) => [-1, 1].map(k => ball(.028, 0x1a1210, { d: 0 }).translate(k * s, y, z));
export const H = 'head', K = 'body', W = 'wrap';
// g(P): lista de geometrias. Cabeça: origem no alto da cabeça. Corpo: origem no lombo. Traje: casca que nasce do próprio corpo.
export const OUTFITS = {};
const O = (id, slot, pt, en, g, o = {}) => { OUTFITS[id] = { id, slot, n: [pt, en], g, ...o }; };
O('cartola', H, 'Cartola', 'Top hat', () => hat(.34, .2, .36, 0x2b2b33, 0xc23b4f));
O('bone', H, 'Boné', 'Cap', () => [sph(.24, 0xd94f4f, 10, 6).scale(1, .7, 1).translate(0, .02, 0), box(.32, .035, .26, 0xb03a3a).translate(0, .02, .29), ball(.03, 0xfff0e0, { d: 0 }).translate(0, .19, 0)]);
O('chapeu_palha', H, 'Chapéu de palha', 'Straw hat', () => hat(.5, .22, .18, 0xe3c878, 0xc23b4f));
O('chapeu_festa', H, 'Chapéu de festa', 'Party hat', () => [cone(.18, .42, 0x6fb7ff, 9).translate(0, .2, 0), ball(.07, 0xffd75e).translate(0, .43, 0), [0, 1, 2, 3, 4].map(i => ball(.03, 0xff8fb0, { d: 0 }).translate(Math.cos(i * 2) * (.15 - i * .022), .07 + i * .06, Math.sin(i * 2) * (.15 - i * .022)))]);
O('coroa', H, 'Coroa', 'Crown', () => [cyl(.21, .2, .12, 0xf2c14e, 10).translate(0, .07, 0), Array.from({ length: 6 }, (_, i) => [cone(.055, .15, 0xf2c14e, 4).translate(Math.cos(i / 6 * TAU) * .17, .19, Math.sin(i / 6 * TAU) * .17), ball(.028, i % 2 ? 0xd8324a : 0x3aa6d8, { d: 0 }).translate(Math.cos(i / 6 * TAU) * .21, .07, Math.sin(i / 6 * TAU) * .21)])]);
O('laco_rosa', H, 'Lacinho', 'Little bow', () => bow(0xff8fb0, 1.15).map(g => g.translate(0, .07, 0)));
O('flor_rosa', H, 'Flor rosa', 'Pink flower', () => petals(5, .13, .1, 0xff9db8, 0xffd75e, 1.15).map(g => g.translate(.1, .03, 0)));
O('margarida', H, 'Margarida', 'Daisy', () => petals(8, .15, .075, 0xfffaf4, 0xffd24a, 1.15).map(g => g.translate(.1, .03, 0)));
O('girassol', H, 'Girassol', 'Sunflower', () => petals(9, .18, .08, 0xffc93c, 0x6b4423, 1.25).map(g => g.translate(.08, .04, 0)));
O('tiara', H, 'Tiara', 'Tiara', () => [tor(.24, .025, 0xf0e8f8, 5, 14, Math.PI).translate(0, -.02, 0), ball(.05, 0xff9dc8).translate(0, .24, 0), [-1, 1].map(s => ball(.035, 0x9ad8ff).translate(s * .13, .19, 0))]);
O('orelhas_coelho', H, 'Orelhas de coelho', 'Bunny ears', () => [-1, 1].map(s => [at(ball(.09, 0xfff3ec).scale(.8, 2.6, .5), s * .12, .22, 0, 0, 0, -s * .18), at(ball(.05, 0xffb8c4).scale(.8, 2.8, .5), s * .12, .22, .03, 0, 0, -s * .18)]));
O('chifre_unicornio', H, 'Chifre de unicórnio', 'Unicorn horn', () => [cone(.085, .42, 0xf4e4ff, 7).rotateX(.25).translate(0, .18, .12), [0, 1, 2].map(i => tor(.075 - i * .02, .012, 0xd9a8ff, 4, 8).rotateX(1.8).translate(0, .06 + i * .1, .09 + i * .025))]);
O('folhinha', H, 'Folhinha', 'Little leaf', () => [leaf(.42, .24, 0x5da662, { droop: .7, lift: .8 }), limb([0, -.02, 0], [0, .08, 0], .015, .015, 0x4f7a3a, 4)]);
O('borboleta_rosa', H, 'Borboleta', 'Butterfly', () => wings(0xffa3c0));
O('cogumelo', H, 'Cogumelo', 'Mushroom', () => [cyl(.07, .09, .14, 0xfff3e4, 8).translate(0, .06, 0), sph(.19, 0xd94f4f, 10, 6).scale(1, .62, 1).translate(0, .15, 0), [[.1, .23, .08], [-.09, .24, .02], [.02, .2, -.14], [.02, .27, .02]].map(p => ball(.032, 0xfff3ec, { d: 0 }).translate(...p))]);
O('estrelinha', H, 'Estrelinha', 'Little star', () => star(.17, 0xffd75e).map(g => g.translate(0, .2, 0)).concat(limb([0, 0, 0], [0, .1, 0], .01, .01, 0xcaa040, 3)));
O('cerejas', H, 'Cerejas', 'Cherries', () => [ball(.09, 0xc8283c).translate(-.09, .06, 0), ball(.09, 0xd8384a).translate(.09, .05, .03), limb([-.09, .12, 0], [.02, .3, 0], .013, .013, 0x4f8a3a, 4), limb([.09, .12, .03], [.02, .3, 0], .013, .013, 0x4f8a3a, 4), leaf(.2, .1, 0x5da662).translate(.02, .3, 0)]);
O('pena', H, 'Penas', 'Feathers', () => [[0x3a9ad8, 0, .44], [0xffc93c, .3, .38], [0xe0483c, -.3, .38], [0x4aa65a, .6, .3]].map(([c, a, l]) => at(leaf(l, .11, c, { lift: 1.5, droop: .15, fold: .1 }), 0, 0, -.02, 0, 0, a)));
O('abacaxi', H, 'Abacaxi', 'Pineapple', () => [ball(.14, 0xe8a832, { jit: .3 }).scale(1, 1.35, 1).translate(0, .17, 0), Array.from({ length: 7 }, (_, i) => leaf(.2, .06, 0x4f9757, { lift: 1.2, droop: .7, n: 2 }).rotateY(i / 7 * TAU).translate(0, .33, 0))]);
O('fita_brasil', H, 'Laço do Brasil', 'Brazil bow', () => [...bow(0x2e9e4f, 1.2), ball(.05, 0xffdf3a).scale(1, 1, 1.2).translate(0, 0, .05), ball(.026, 0x2a4fb0, { d: 0 }).translate(0, 0, .11)].map(g => g.translate(0, .08, 0)));
O('passarinho', K, 'Passarinho', 'Birdie', () => bug(0xffcf4d, [ball(.09, 0xffcf4d).translate(0, .22, .1), cone(.035, .09, 0xff8c42, 5).rotateX(1.57).translate(0, .22, .21), cone(.06, .18, 0xe8b030, 4).rotateX(-1.9).translate(0, .11, -.2), ...eyes(.24, .17, .05)]));
O('patinho', K, 'Patinho', 'Duckling', () => bug(0xfffbe8, [ball(.09, 0xfffbe8).translate(0, .24, .12), box(.09, .03, .1, 0xff9a3c).translate(0, .22, .23), cone(.06, .15, 0xf4ecd0, 4).rotateX(-1.2).translate(0, .14, -.18), ...eyes(.26, .19, .055)]));
O('sapinho', K, 'Sapinho', 'Froglet', () => bug(0x6cbf6e, [[-1, 1].map(s => [ball(.05, 0xfffbe8).translate(s * .07, .18, .1), ball(.026, 0x1a110a, { d: 0 }).translate(s * .07, .19, .145), ball(.06, 0x5aa85c).scale(1, .6, 1.4).translate(s * .14, .04, -.03)])]));
O('tartaruguinha', K, 'Tartaruguinha', 'Baby turtle', () => [sph(.19, 0x4f9757, 8, 5).scale(1, .7, 1.15).translate(0, .06, 0), ball(.07, 0x9fcf7a).translate(0, .08, .25), [[-.16, .12], [.16, .12], [-.15, -.13], [.15, -.13]].map(p => ball(.05, 0x9fcf7a, { d: 0 }).translate(p[0], .02, p[1])), ...eyes(.11, .3, .035)]);
O('caracol', K, 'Caracol', 'Snail', () => [ball(.08, 0xe3c878).scale(1, .6, 3).translate(0, .04, .02), tor(.09, .055, 0xc9864f, 6, 10).rotateY(1.57).translate(0, .16, -.04), ball(.06, 0xa86a3c).translate(0, .16, -.04), [-1, 1].map(s => [limb([s * .03, .06, .2], [s * .06, .2, .25], .012, .012, 0xe3c878, 4), ball(.022, 0x2a1a10, { d: 0 }).translate(s * .06, .21, .25)])]);
O('borboleta_azul', K, 'Borboleta azul', 'Blue morpho', () => wings(0x3a8cf0, 1.4));
O('joaninha', K, 'Joaninha', 'Ladybug', () => [sph(.16, 0xd83a34, 10, 6).scale(1, .72, 1.15).translate(0, .05, 0), ball(.08, 0x1a1210).translate(0, .07, .17), box(.012, .02, .3, 0x1a1210).translate(0, .16, 0), [[-.08, .13, .06], [.08, .13, .06], [-.1, .11, -.07], [.1, .11, -.07]].map(p => ball(.028, 0x1a1210, { d: 0 }).translate(...p))]);
O('mochilinha', K, 'Mochilinha', 'Backpack', () => [box(.36, .32, .24, 0x4a90d9).translate(0, .16, 0), box(.26, .15, .08, 0x3a74b8).translate(0, .12, -.15), box(.37, .1, .25, 0xf2c14e).translate(0, .3, 0), tor(.05, .014, 0x3a3a3a, 4, 8).translate(0, .38, 0)]);
O('selinha', K, 'Selinha', 'Saddle', P => [shell(P, -.42, .12, .025, z => 0x8a5a2b, .5), box(.12, .1, .06, 0x6b4423).translate(0, P.by + .56 * P.bh, .1 * P.bl)], { fit: 1 });
O('capa_heroi', K, 'Capa de herói', 'Hero cape', P => [shell(P, -1.02, .5, .07, z => z < -.9 ? 0xffd75e : 0xc8304a, .42), neck(P, 0xffd75e, .06), star(.12, 0xffd75e).map(g => g.scale(1, 1, .7).rotateX(-1.57).translate(0, P.by + .56 * P.bh + .06, -.28 * P.bl))], { fit: 1 });
O('asinhas', K, 'Asinhas', 'Little wings', () => [-1, 1].map(s => [[0, .42], [.35, .34], [.7, .26]].map(([a, l]) => at(leaf(l, .17, 0xfffbf2, { lift: .4, droop: .3, fold: .1 }), s * .08, .04, 0, 0, s * (1.35 + a * .5), 0).rotateZ(s * .12))));
O('cachecol', K, 'Cachecol', 'Scarf', P => { const c = i => i % 4 === 3 ? 0xfff0e0 : 0xd94f4f, p = gola(P, -.95, .03, .05), k = P.bh; return [neck(P, c, .085), ball(.1 * k, 0xd94f4f).translate(...p), [0, 1].map(q => [box(.15 * k, .26 * k, .045, 0xd94f4f).translate(0, -.15 * k, 0), box(.155 * k, .05, .05, 0xfff0e0).translate(0, -.24 * k, 0)].map(g => g.rotateZ(q ? .32 : -.22).rotateX(-.25).translate(p[0], p[1], p[2] + .03 + q * .03)))]; }, { fit: 1 });
O('cesta_frutas', K, 'Cesta de frutas', 'Fruit basket', () => [cyl(.22, .17, .18, 0xc99a5f, 9, { jit: .25 }).translate(0, .09, 0), tor(.2, .02, 0xa87840, 4, 12, Math.PI).translate(0, .16, 0), [[-.08, 0xd94f4f], [.08, 0xffb030], [0, 0x8fbf52]].map(([x, c], i) => ball(.09, c).translate(x, .21, i === 2 ? .09 : -.04))]);
O('flor_lombo', K, 'Flor no lombo', 'Back flower', () => petals(6, .17, .13, 0xff6f91, 0xffd75e, 1.35).map(g => g.translate(0, .04, 0)));
O('brotinho', K, 'Brotinho', 'Sprout', () => [limb([0, -.03, 0], [0, .22, 0], .025, .018, 0x5a9a44, 5), leaf(.26, .15, 0x7cc860, { lift: .6 }).translate(0, .2, 0), leaf(.26, .15, 0x6cbf56, { lift: .6 }).rotateY(3.14).translate(0, .2, 0)]);
O('pedrinhas_zen', K, 'Pedrinhas zen', 'Zen stones', () => [[.19, .05, 0x9a948c], [.14, .16, 0xb5afa5], [.09, .25, 0x8a857c], [.05, .31, 0xc8c2b8]].map(([r, y, c], i) => ball(r, c, { jit: .1 }).scale(1, .5, .9).translate(i % 2 * .02, y, 0)));
O('coco', K, 'Coco', 'Coconut', () => [ball(.18, 0x6b4423, { jit: .25 }).translate(0, .15, 0), [[-.05, .2], [.05, .2], [0, .13]].map(p => ball(.024, 0x2a1a0c, { d: 0 }).translate(p[0], p[1], .17)), limb([.06, .28, 0], [.14, .46, 0], .013, .013, 0xff6f91, 4)]);
O('melancia', K, 'Melancia', 'Watermelon', () => [cyl(.24, .24, .12, 0x2e9e4f, 14).rotateX(1.57).translate(0, .1, 0), cyl(.2, .2, .125, 0xff5c6c, 14).rotateX(1.57).translate(0, .1, 0), Array.from({ length: 6 }, (_, i) => ball(.018, 0x1a110a, { d: 0 }).translate(Math.cos(i) * .11, .1 + Math.sin(i) * .11, .065))]);
O('bandeirinha', K, 'Bandeirinha', 'Little flag', () => [limb([0, -.02, 0], [0, .62, 0], .018, .014, 0x8a6a44, 4), box(.34, .22, .015, 0x2e9e4f).translate(.18, .5, 0), at(box(.15, .15, .02, 0xffdf3a), .18, .5, 0, 0, 0, .785), ball(.05, 0x2a4fb0).scale(1, 1, .4).translate(.18, .5, 0)]);
O('laco_grande', K, 'Laço grande', 'Big bow', () => bow(0xff8fb0, 2.1).map(g => g.translate(0, .14, 0)));
O('casaco_marrom', W, 'Casaco', 'Coat', P => [shell(P, -.9, .55, .04, () => 0x8a5a2b), neck(P, 0x6b4423, .08), btn(P, 0xf2c14e)]);
O('capa_chuva', W, 'Capa de chuva', 'Raincoat', P => [shell(P, -.98, .55, .045, () => 0xffd23a), neck(P, 0xe0b030, .1), btn(P, 0x3a6ab0)]);
O('sueter_listrado', W, 'Suéter listrado', 'Striped sweater', P => [shell(P, -.7, .55, .04, z => Math.floor((z + 2) * 6.5) % 2 ? 0xc23b4f : 0xfff3ec), neck(P, 0xc23b4f, .07)]);
O('colete_salvavidas', W, 'Colete salva-vidas', 'Life vest', P => [shell(P, -.45, .5, .07, () => 0xff8c42), shell(P, -.06, .06, .078, () => 0x4a4a4a), neck(P, 0xe0651f, .09)]);
O('fantasia_dino', W, 'Fantasia de dino', 'Dino costume', P => [shell(P, -.98, .55, .045, (z, y) => y < .35 ? 0xcfe08a : 0x6cbf6e), [0, 1, 2, 3, 4].map(i => cone(.11 * P.bh, .26 * P.bh, 0x3f9a5a, 4).translate(0, P.by + (i > 3 ? .58 : .62) * P.bh, (.36 - i * .27) * P.bl)), cone(.16 * P.bw, .5 * P.bl, 0x6cbf6e, 7).rotateX(-1.75).translate(0, P.by - .05 * P.bh, -1.12 * P.bl)]);
O('armadura', W, 'Armadura', 'Armour', P => [shell(P, -.85, .5, .05, z => Math.floor((z + 2) * 4) % 2 ? 0xb5bcc7 : 0x98a0ae), [-1, 1].map(s => ball(.2 * P.bw, 0xc8d0da).scale(1, .8, 1.1).translate(s * .46 * P.bw, P.by + .22 * P.bh, .38 * P.bl)), neck(P, 0x7d8594, .08)]);
O('pijama_estrelas', W, 'Pijama de estrelas', 'Starry pyjamas', P => [shell(P, -.9, .55, .04, () => 0x5a6fb5), [[.52, .1, .2], [.54, .15, -.35], [.3, .47, -.1], [-.52, .12, .1], [-.54, .1, -.5], [-.28, .47, -.4], [.1, .52, .25]].map(p => ball(.045, 0xffe07a, { d: 0 }).translate(p[0] * 1.04 * P.bw, P.by + p[1] * P.bh, p[2] * P.bl))]);
O('fantasia_abelha', W, 'Fantasia de abelha', 'Bee costume', P => [shell(P, -.98, .55, .045, z => Math.floor((z + 3) * 5.2) % 2 ? 0x2b2420 : 0xffcf2e), cone(.07 * P.bw, .2 * P.bl, 0x2b2420, 5).rotateX(-1.57).translate(0, P.by, -1.1 * P.bl), [-1, 1].map(s => at(leaf(.5 * P.bw, .3 * P.bw, 0xeaf6ff, { lift: .5, droop: .2, fold: .1 }), s * .1 * P.bw, P.by + .5 * P.bh, -.1 * P.bl, 0, s * 1.9, 0))]);
// novidades de Capy3
O('chapeu_cangaco', H, 'Chapéu de cangaceira', 'Cangaço hat', () => [sph(.24, 0x9a6234, 10, 6).scale(1, .8, 1).translate(0, .02, 0), at(cyl(.4, .4, .05, 0x9a6234, 14).scale(1, 1, 1).rotateX(1.57), 0, .16, .1, -.18), star(.09, 0xffe08a).map(g => g.translate(0, .24, .16)), [-1, 1].map(s => star(.06, 0xf4f0e0).map(g => g.translate(s * .2, .2, .15)))]);
O('chapeu_boiadeiro', H, 'Chapéu de boiadeira', 'Pantanal hat', () => [...hat(.46, .22, .24, 0xb08a5c, 0x5a3a22), [-1, 1].map(s => at(box(.05, .16, .5, 0xb08a5c), s * .43, .09, 0, 0, 0, -s * .5))]);
O('veu_noiva', H, 'Véu de noiva', 'Bridal veil', () => [Array.from({ length: 7 }, (_, i) => petals(5, .05, .04, 0xfffaf6, 0xffe08a).map(g => g.rotateX(.4).translate(Math.cos(i / 6 * Math.PI) * .24, .02 + Math.sin(i / 6 * Math.PI) * .12, .03))), [0, 1, 2, 3].map(i => box(.46 + i * .06, .02, .2, 0xffffff).rotateX(.5 + i * .28).translate(0, .06 - i * .1 - i * i * .012, -.12 - i * .15))]);
O('chapeu_junino', H, 'Chapéu com tranças', 'Festa Junina hat', () => [...hat(.46, .22, .17, 0xe8cc7c, 0x3a8ad8), [-1, 1].map(s => [0, 1, 2, 3].map(i => ball(.055 - i * .006, i === 3 ? 0xe0483c : 0x6a4020).translate(s * (.3 + i * .015), -.06 - i * .085, .08)))]);
O('vitoria_regia', H, 'Vitória-régia', 'Giant lily pad', () => [cyl(.42, .36, .05, 0x5fae52, 14).translate(0, .03, 0), tor(.41, .03, 0x9ab84a, 4, 14).rotateX(1.57).translate(0, .07, 0), petals(7, .08, .055, 0xffd6e6, 0xffd24a).map(g => g.translate(.14, .12, .1))]);
O('laranja', H, 'Laranjinha', 'Little orange', () => [ball(.15, 0xff9a2c, { d: 2 }).translate(0, .12, 0), leaf(.16, .09, 0x4f9757, { lift: .5 }).translate(0, .26, 0)]);
O('capacete_astro', H, 'Antenas de vaga-lume', 'Firefly antennae', () => [-1, 1].map(s => [limb([s * .06, 0, 0], [s * .17, .32, .06], .014, .012, 0x3a3a30, 4), ball(.06, 0xe8ff7a).translate(s * .17, .35, .06)]));
O('poncho', W, 'Poncho gaúcho', 'Poncho', P => [shell(P, -.55, .5, .09, z => [0x9a3a34, 0xe8c070, 0x2f5a7a, 0xe8c070, 0x9a3a34, 0x4a3a30][Math.floor((z + 3) * 7) % 6], .1), neck(P, 0x4a3a30, .1)]);
O('camisa_xadrez', W, 'Camisa xadrez', 'Plaid shirt', P => [shell(P, -.72, .55, .04, (z, y) => (Math.floor((z + 3) * 8) + Math.floor((y + 3) * 8)) % 2 ? 0xd8423c : 0xf4e6d4, -9, 1), neck(P, 0x3a5a9a, .07)]);
O('vestido_chita', W, 'Vestido de chita', 'Chita dress', P => [shell(P, -.95, .5, .05, (z, y, x) => { const n = Math.sin(z * 23) * Math.sin(y * 19 + x * 11); return n > .45 ? 0xffd23a : n < -.45 ? 0x3aa6a0 : 0xe8407a; }), shell(P, -.98, -.8, .11, () => 0xfff0e0), neck(P, 0xfff0e0, .08)]);
O('boia', W, 'Boia de praia', 'Pool ring', P => [Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU, b = (i + 1) / 16 * TAU, r = .6; return limb([Math.cos(a) * r * P.bw, P.by + Math.sin(a) * .58 * P.bh, -.1 * P.bl], [Math.cos(b) * r * P.bw, P.by + Math.sin(b) * .58 * P.bh, -.1 * P.bl], .13 * P.bw, .13 * P.bw, i % 4 < 2 ? 0xff6a5a : 0xfffaf0, 7); })]);
O('terno_noivo', W, 'Terno de noivo', 'Groom suit', P => [shell(P, -.8, .55, .04, (z, y, x) => y < .3 && z > .1 ? 0xfffaf0 : 0x34405c), neck(P, 0xfffaf0, .07), bow(0xc23b4f, 1.1 * P.bw).map(g => { const p = gola(P, -Math.PI / 2, .1, .06); return g.rotateX(.75).translate(p[0], p[1] + .03, p[2] + .05); })]);
O('gorro', H, 'Gorro de lã', 'Wool beanie', () => [sph(.25, 0x3f7fb8, 10, 6).scale(1, .82, 1).translate(0, .04, 0), tor(.235, .05, 0xfff3e4, 5, 12).rotateX(1.57).translate(0, .01, 0), ball(.09, 0xfff3e4, { jit: .2 }).translate(0, .27, 0)]);
O('gorro_noel', H, 'Gorro de Natal', 'Christmas hat', () => [sph(.25, 0xc8323a, 10, 6).scale(1, .82, 1).translate(0, .04, 0), limb([0, .16, 0], [.16, .36, -.12], .17, .06, 0xc8323a, 7), tor(.235, .05, 0xfff3e4, 5, 12).rotateX(1.57).translate(0, .01, 0), ball(.085, 0xfff3e4, { jit: .2 }).translate(.2, .38, -.15)]);
O('bone_verde', H, 'Boné da seleção', 'Team cap', () => [sph(.24, 0xffd83a, 10, 6).scale(1, .7, 1).translate(0, .02, 0), box(.32, .035, .26, 0x2e9e4f).translate(0, .02, .29), ball(.045, 0x2a4fb0, { d: 0 }).translate(0, .1, .22), ball(.03, 0x2e9e4f, { d: 0 }).translate(0, .19, 0)]);
O('concha_hat', H, 'Concha', 'Seashell', () => [[-2, -1, 0, 1, 2].map(i => at(cone(.075, .34, i % 2 ? 0xffc9b4 : 0xffe4d6, 5).rotateX(Math.PI).translate(0, .17, 0), 0, 0, 0, 0, 0, i * -.36)), box(.16, .06, .08, 0xf0a890).translate(0, .02, 0)]);
O('oculos', H, 'Óculos de leitura', 'Reading glasses', () => spec(0x3a2a22, 0xcfeaf4, .02));
O('oculos_sol', H, 'Óculos escuros', 'Sunglasses', () => spec(0xd23a50, 0x14121c, .06));
O('siri_hat', H, 'Siri', 'Little crab', () => [ball(.15, 0xe8553a).scale(1.25, .6, .9).translate(0, .08, 0), [-1, 1].map(s => [ball(.07, 0xf0704a).scale(1, .7, .8).translate(s * .27, .14, .08), cone(.04, .1, 0xf0704a, 4).translate(s * .3, .22, .1), limb([s * .15, .07, .03], [s * .26, .12, .07], .025, .025, 0xe8553a, 4), ball(.03, 0x1a1210, { d: 0 }).translate(s * .06, .2, .1), [0, 1].map(i => limb([s * .14, .06, -.04 - i * .05], [s * .27, -.01, -.08 - i * .08], .018, .012, 0xe8553a, 4))])]);
O('jacarezinho', K, 'Jacarezinho', 'Little caiman', () => [ball(.13, 0x5a8f4a).scale(1, .6, 1.8).translate(0, .07, 0), box(.13, .06, .22, 0x68a055).translate(0, .08, .3), cone(.08, .36, 0x5a8f4a, 5).rotateX(-1.57).translate(0, .06, -.36), [-1, 1].map(s => [ball(.035, 0xfff6d8, { d: 0 }).translate(s * .05, .14, .2), ball(.018, 0x111111, { d: 0 }).translate(s * .055, .15, .23)]), [0, 1, 2, 3].map(i => cone(.03, .06, 0x3f7038, 4).translate(0, .16 - i * .012, .1 - i * .1))]);
O('xale', W, 'Xale da vovó', 'Grandma’s shawl', P => [shell(P, -.1, .55, .05, (z, y) => (Math.floor(z * 11) + Math.floor(y * 9)) % 2 ? 0x8f4a78 : 0xa8628e), neck(P, 0xd8a8c8, .07)], { npc: 1 });
export const N_OUT = Object.values(OUTFITS).filter(o => !o.npc).length;
function spec(c, l, t) { return [[-1, 1].map(s => [tor(.115, .02, c, 5, 12).rotateY(Math.PI / 2).translate(s * .4, -.185, .3), cyl(.105, .105, .012, l, 12).rotateZ(Math.PI / 2).translate(s * .402, -.185, .3), limb([s * .4, -.1, .36], [s * .3, -.02, .46], .016, .016, c, 4)]), limb([-.3, -.02, .46], [.3, -.02, .46], .016, .016, c, 4)]; }

function wings(c, s = 1) { const w = (k, r, y) => [at(leaf(.26 * r, .22 * r, c, { lift: .5, droop: .1, fold: .05, n: 3 }), 0, y, .02, 0, k * 1.0, 0), at(leaf(.18 * r, .16 * r, c, { lift: .4, droop: .1, fold: .05, n: 3 }), 0, y, 0, 0, k * 2.0, 0)]; return [w(1, 1, .07), w(-1, 1, .07), box(.03, .035, .2, 0x3a2a20).translate(0, .07, 0)].flat().map(g => g.scale(s, s, s)); }
// casca justa: mesmas seções do corpo, infladas; por isso nunca afunda no pelo
function shell(P, z0, z1, grow, col, yMin = -9, fine) {
  const S = bodySec(P), at = z => { const q = z * P.bl; let i = 1; while (i < S.length - 1 && S[i][0] < q) i++; const a = S[i - 1], b = S[i], t = Math.max(0, Math.min(1, (q - a[0]) / (b[0] - a[0]))); return a.map((v, k) => k ? v + (b[k] - v) * t : q); };
  const zs = new Set([z0, z1]); for (const s of S) { const z = s[0] / P.bl; if (z > z0 && z < z1) zs.add(z); } const st = .072; for (let z = z0; z < z1; z += st) zs.add(z);
  const sec = [...zs].sort((a, b) => a - b).filter((z, i, l) => !i || z - l[i - 1] > .012).map(at), g = loft(sec, 0xffffff, { n: 14, grow: grow * (P.bw + .25) * .85 + .012, capA: z0 < -.9, capB: false }), p = g.attributes.position, c = g.attributes.color, q = new Color(), keep = [];
  for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = ((p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 - P.by) / P.bh + .5, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3 / P.bl; q.set(col(z, y, x)); for (let k = 0; k < 3; k++) c.setXYZ(i + k, q.r, q.g, q.b); }
  return g;
}
const secAt = (P, z) => { const S = bodySec(P), q = z * P.bl; let i = 1; while (i < S.length - 1 && S[i][0] < q) i++; const a = S[i - 1], b = S[i], t = Math.max(0, Math.min(1, (q - a[0]) / (b[0] - a[0]))); return a.map((v, k) => k ? v + (b[k] - v) * t : q); };
// ponto na gola: acompanha a seção do corpo naquela altura, então nunca vira bambolê
function gola(P, a, off = 0, out = .015) { const y = Math.sin(a), z = .54 + off + y * .06, S = secAt(P, z), e = 2 / (S[4] || 2.5), x = Math.cos(a); return [Math.sign(x) * Math.pow(Math.abs(x), e) * (S[2] + out), S[1] + Math.sign(y) * Math.pow(Math.abs(y), e) * (S[3] + out), z * P.bl]; }
function neck(P, c, r, off = 0) { const n = 16, o = [], R = r * (P.bw * .7 + .3); for (let i = 0; i < n; i++) o.push(limb(gola(P, i / n * TAU, off), gola(P, (i + 1.12) / n * TAU, off), R, R, typeof c === 'function' ? c(i) : c, 6)); return o; }
const btn = (P, c) => [-1, 1].map(s => [0, 1].map(i => ball(.04 * P.bh + .01, c).translate(s * .5 * P.bw, P.by + (.2 - i * .22) * P.bh, .3 * P.bl)));

import * as T from '../../vendor/three.js';
import { VM } from '../actors/rig.js';
const cache = new Map();
export const HEAD_AT = { esquerda: .15, centro: 0, direita: -.15 }, BODY_AT = { frente: .3, meio: -.1, tras: -.52 };
// w = { head, hp, body, bp }: ids e posições. Tudo entra numa malha só, no mesmo esqueleto.
export function wear(capy, w) {
  if (capy.outfit) { capy.mesh.remove(capy.outfit); capy.outfit = null; } capy.wearing = w; if (!w || !(w.head || w.body)) return;
  const key = JSON.stringify([capy.baby, w.head, w.hp, w.body, w.bp]); let geo = cache.get(key);
  if (!geo) {
    const P = capy.P, k = capy.kit, tmp = { b: k.b, idx: k.idx, g: [], add: k.add }, bw = bodyW(P);
    const h = OUTFITS[w.head]; if (h) for (const g of h.g(P).flat(9).filter(Boolean)) { const s = P.hs * (capy.baby ? 1.08 : 1); tmp.add('head', g.scale(s, s, s).translate((HEAD_AT[w.hp] || 0) * P.hs, .385 * P.hs, .06 * P.hs)); }
    const b = OUTFITS[w.body]; if (b) for (const g of b.g(P).flat(9).filter(Boolean)) {
      if (b.slot === W || b.fit) tmp.add('body', g, { world: true, w: bw });
      else { const s = P.bw * .55 + .45, z = (BODY_AT[w.bp] ?? -.1); g.scale(s, s, s).translate(0, P.by + (.47 - Math.abs(z) * .03) * P.bh, z * P.bl); const f = z > .2 ? .7 : z > -.3 ? .35 : 0; tmp.add('body', g, { world: true, w: () => ['chest', f] }); }
    }
    geo = join(tmp.g); geo.computeBoundingSphere(); geo.boundingSphere.radius *= 1.6; cache.set(key, geo); if (cache.size > 140) cache.delete(cache.keys().next().value);
  }
  const m = new T.SkinnedMesh(geo, VM); m.bind(capy.sk, new T.Matrix4()); m.castShadow = true; m.boundingSphere = geo.boundingSphere; capy.mesh.add(m); capy.outfit = m;
}
