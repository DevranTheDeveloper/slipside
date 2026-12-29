// Blender kapağına logoyu işler: node test/oyun/kapak-yazi.mjs render.png  → site/img/kapak.jpg (yazılı) ve acilis.jpg (yazısız)
import { chromium } from 'playwright'; import fs from 'fs';
const d = /<symbol id="yazi"[\s\S]*?d="([^"]+)"/.exec(fs.readFileSync('site/index.html', 'utf8'))[1], img = 'data:image/png;base64,' + fs.readFileSync(process.argv[2]).toString('base64');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
const dash = Array.from({ length: 5 }, (_, i) => `<path fill="#eef3f4" transform="translate(${3420 + i * 540})" d="M22 558h340L336 700H-4Z"/>`).join('');
for (const [out, logo, q] of [['kapak', 1, 86], ['acilis', 0, 66]]) {
  await p.setContent(`<body style="margin:0;background:url(${img})"><svg width="1200" height="630" style="display:block${logo ? '' : ';display:none'}"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#07090b" stop-opacity=".78"/><stop offset=".46" stop-color="#07090b" stop-opacity="0"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/><g transform="translate(52 46) scale(.205)"><path fill="#eef3f4" fill-rule="evenodd" d="${d}"/>${dash}</g></svg>`);
  await p.waitForTimeout(300); await p.screenshot({ path: `site/img/${out}.jpg`, type: 'jpeg', quality: q });
}
await b.close();
