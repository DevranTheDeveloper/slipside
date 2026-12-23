// site/ → dist/: tek dosyaya paketler, yazı tiplerini ve three.js'i kendi adresimizden sunar.
import { build } from 'esbuild'; import fs from 'fs'; import path from 'path'; import { createHash } from 'crypto';
const src = 'site', mods = 'node_modules', out = 'dist', url = (JSON.parse(fs.readFileSync('adres.json', 'utf8')).url || '').replace(/\/$/, '');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out + '/font', { recursive: true });
const r = await build({ entryPoints: { oyun: src + '/js/main.js' }, bundle: true, minify: true, format: 'esm', target: 'es2022', outdir: out + '/assets', entryNames: '[name]-[hash]', metafile: true, legalComments: 'eof', alias: { three: path.resolve(mods, 'three/build/three.module.js'), 'three/addons': path.resolve(mods, 'three/examples/jsm') } });
const js = '/' + path.relative(out, Object.keys(r.metafile.outputs).find(f => f.endsWith('.js')));
for (const d of ['css', 'img']) if (fs.existsSync(`${src}/${d}`)) fs.cpSync(`${src}/${d}`, `${out}/${d}`, { recursive: true });
let face = ''; for (const [w, st] of [[500, 'normal'], [600, 'normal'], [700, 'normal'], [600, 'italic'], [700, 'italic']]) for (const [sub, range] of [['latin-ext', 'U+0100-02BA,U+1E00-1E9F,U+20A0-20C0'], ['latin', 'U+0000-00FF,U+0131,U+0152-0153,U+2000-206F']]) { const f = `barlow-condensed-${sub}-${w}-${st}.woff2`; fs.copyFileSync(`${mods}/@fontsource/barlow-condensed/files/${f}`, `${out}/font/${f}`); face += `@font-face{font-family:"Barlow Condensed";font-style:${st};font-weight:${w};font-display:swap;src:url(/font/${f}) format("woff2");unicode-range:${range}}`; }
let h = fs.readFileSync(src + '/index.html', 'utf8'); const must = (a, b) => { const n = h.replace(a, b); if (n === h) throw new Error('index.html değişmiş: ' + a); h = n; };
must(/<link[^>]+fonts\.googleapis[^>]+>/, () => `<style>${face}</style>`); must(/<script type="importmap">[\s\S]*?<\/script>\s*/, ''); must(/<script type="module" src="js\/main\.js"><\/script>/, `<script type="module" src="${js}"></script>`); h = h.replace(/<meta name="claude:search"[^>]*>\s*/, '');
must(/<meta charset="utf-8">/, m => m + '\n<script>window.__SITE=true;window.__ODA=(/^\\/([A-Z2-9]{5})\\/?$/i.exec(location.pathname)||[])[1]?.toUpperCase()||""</script>');
h = h.replace(/(href|src)="(css|img|js)\//g, '$1="/$2/').replace(/content="\/?(img\/[^"]+)"/g, (_, f) => `content="${url}/${f}"`); if (url) h = h.replace('</head>', `<link rel="canonical" href="${url}/">\n<meta property="og:url" content="${url}/">\n</head>`);
fs.writeFileSync(out + '/index.html', h);
const hash = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`).join(' ');
fs.writeFileSync(out + '/_headers', `/*
  Content-Security-Policy: default-src 'none'; script-src 'self' ${hash}; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/font/*
  Cache-Control: public, max-age=31536000, immutable
`); console.log('hazır', js, (fs.statSync(out + js).size / 1024 | 0) + ' KB');
