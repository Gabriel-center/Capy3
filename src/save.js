// Guarda tudo sozinho, com cópia de reserva. Exporta e importa. Lê (sem tocar) as famílias de Capy2.
import { emit } from './util.js';
export const KEY = 'santuario-das-capivaras-3', BAK = KEY + '.reserva', OPT = KEY + '.opcoes', OLD = 'santuario-das-capivaras.v1';
export const fresh = () => ({ v: 3, born: Date.now(), day: 1, h: 6.6, pos: null, fam: {}, trav: [], line: [], springs: [], flags: {}, fruit: {}, got: {}, outfits: {}, wearing: null, proj: {}, ani: {}, places: {}, causos: {}, names: { 1: '' }, stat: { resgates: 0, tempo: 0, frutas: 0, metros: 0, chamegos: 0, desejos: 0, barrigadas: 0, festas: 0 }, today: null, letters: [], found: {}, tseed: (Math.random() * 1e6) | 0, npc: {}, last: Date.now(), old: 0, fotos: [], marcas: [], segue: null });
export let S = fresh(); export const setS = o => { S = Object.assign(fresh(), o); for (const k of ['flags', 'fruit', 'stat', 'names']) S[k] = Object.assign(fresh()[k], o[k] || {}); };
export const opts = { music: .8, sfx: .9, q: -1, text: 1, reduced: matchMedia('(prefers-reduced-motion:reduce)').matches, lang: 'pt', sens: 1, inv: false, vib: true, icons: true };
const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem(k); } catch { } } };
export function loadOpts() { try { Object.assign(opts, JSON.parse(ls.get(OPT) || '{}')); } catch { } } export const saveOpts = () => ls.set(OPT, JSON.stringify(opts));
const parse = s => { try { const o = JSON.parse(s); return o && o.v === 3 && o.fam && o.stat ? o : null; } catch { return null; } };
export const has = () => !!(parse(ls.get(KEY)) || parse(ls.get(BAK)));
export const peek = () => parse(ls.get(KEY)) || parse(ls.get(BAK));
export function load() { const o = peek(); if (!o) return false; setS(o); return true; }
let hooks = []; export const beforeSave = f => hooks.push(f); let okBak = 0, warned = false; export const hold = { v: false };
export function save(quiet) { if (hold.v) return; hooks.forEach(f => f(S)); S.last = Date.now(); const s = JSON.stringify(S); if (Date.now() - okBak > 6e4) { const p = ls.get(KEY); if (parse(p)) ls.set(BAK, p); okBak = Date.now(); } const ok = ls.set(KEY, s); if (!ok && !warned) { warned = true; emit('semespaco'); } if (ok && !quiet) emit('salvou'); return ok; }
// jogo novo não apaga ninguém: a família atual vai para a gaveta e dá para voltar
const ANT = KEY + '.anterior'; export const anterior = () => parse(ls.get(ANT));
export const wipe = () => { const o = peek(); if (o && (Object.keys(o.fam).length || o.stat.tempo > 60) && !ls.set(ANT, JSON.stringify(o))) return false; ls.del(KEY); ls.del(BAK); return true; };
export function trocaAnterior() { const a = anterior(); if (!a) return false; const o = peek(); if (!ls.set(KEY, JSON.stringify(a))) return false; ls.del(BAK); if (o && (Object.keys(o.fam).length || o.stat.tempo > 60)) ls.set(ANT, JSON.stringify(o)); else ls.del(ANT); return true; }
export const exportText = () => { save(true); return 'CAPY3.' + btoa(unescape(encodeURIComponent(JSON.stringify(S)))); };
export function importText(t) { try { t = t.trim(); const o = parse(t.startsWith('CAPY3.') ? decodeURIComponent(escape(atob(t.slice(6)))) : t); if (!o) return false; ls.set(BAK, ls.get(KEY) || ''); return ls.set(KEY, JSON.stringify(o)); } catch { return false; } }
export function oldFamily() { // só leitura
  try { const o = JSON.parse(ls.get(OLD) || 'null'); if (!o || !Array.isArray(o.moradores)) return null; const nm = new Map(o.nomes || []), out = []; for (const [k, l] of o.moradores) for (const s of l || []) if (s && s.name) out.push({ ...s, pond: nm.get(k) || '' }); return out.length ? { babies: out, ponds: [...nm.values()].filter(Boolean), outfits: o.acessorios || [], visual: o.visual || null, saves: o.salvas || out.length } : null; } catch { return null; }
}
