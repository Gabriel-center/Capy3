// node tools.gen.mjs : refaz a lista de arquivos do sw.js (o jogo abre sem internet) e a versão do cache.
import fs from 'fs'; import path from 'path'; import crypto from 'crypto';
const skip = new Set(['.git', 'docs', 'node_modules', 'sw.js', 'tools.gen.mjs', 'README.md', '.gitignore', 'dev.js']); const out = []; const w = d => { for (const f of fs.readdirSync(d).sort()) { if (skip.has(f)) continue; const p = path.posix.join(d, f); fs.statSync(p).isDirectory() ? w(p) : out.push(p); } }; w('.');
// o navegador pede todos os módulos de uma vez, em vez de descobrir um atrás do outro (pesa muito em 4G)
{ const p = fs.readFileSync('index.html', 'utf8'), l = ['vendor/three.js', ...out.filter(f => f.startsWith('src/') && f.endsWith('.js'))]; fs.writeFileSync('index.html', p.replace(/(<!-- modulos[^\n]*-->\n)[\s\S]*?(<!-- fim -->)/, (_, a, b) => a + l.map(f => `<link rel="modulepreload" href="${f}">\n`).join('') + b)); }
const h = crypto.createHash('sha1'); for (const f of out) h.update(fs.readFileSync(f)); const v = h.digest('hex').slice(0, 10);
fs.writeFileSync('sw.js', `// Gerado por tools.gen.mjs. Guarda o jogo inteiro para abrir sem internet; a rede vem primeiro quando existe.
const V = 'capivaras-3-${v}', F = ${JSON.stringify(['./', ...out])};
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('capivaras-3-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL(registration.scope).pathname)) return; e.respondWith((async () => { const c = await caches.open(V), hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit; try { return await fetch(e.request); } catch { return (await c.match('./')) || Response.error(); } })()); });
`); console.log(out.length, 'arquivos', v);
