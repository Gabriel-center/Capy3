// Português primeiro. Todo texto é um par [pt, en]; {x} recebe valores.
import { emit } from './util.js';
export const lang = { v: 0 };
export const setLang = v => { lang.v = v === 'en' || v === 1 ? 1 : 0; document.documentElement.lang = lang.v ? 'en' : 'pt-BR'; emit('idioma'); };
export const L = (p, v) => { let s = Array.isArray(p) ? (typeof p[0] === 'string' ? p[lang.v] ?? p[0] : p) : p ?? ''; if (v && typeof s === 'string') s = s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m); return s; };
export const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + (lang.v ? ' and ' : ' e ') + a[a.length - 1];
