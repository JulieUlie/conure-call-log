// Paints the birds once with art/art.js and saves every moving part as a small WebP, so phones,
// tablets and older browsers only have to move pictures. Run: npm run birds
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const out = fileURLToPath(new URL('../public/birds/', import.meta.url));
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const browser = await chromium.launch(), page = await browser.newPage();
await page.addScriptTag({ path: fileURLToPath(new URL('../art/art.js', import.meta.url)) });
const files = await page.evaluate(() => {
  const K = 2, files = {}, box = {};
  // cut the empty space around a part and remember where it belongs (units of the 400x480 picture)
  const trim = (c, k) => {
    const { width: w, height: h } = c, d = c.getContext('2d').getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 3) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const t = document.createElement('canvas'); t.width = x1 - x0 + 1; t.height = y1 - y0 + 1; t.getContext('2d').drawImage(c, -x0, -y0);
    return [t, [x0, y0, t.width, t.height].map(v => +(v / k).toFixed(1))];
  };
  const webp = (c, q = .86) => c.toDataURL('image/webp', q).split(',')[1];
  for (const sp of ['gcc', 'tiel', 'budgie']) {
    box[sp] = {};
    for (const [n, c] of Object.entries(ART.paint(sp, K))) { const [t, b] = trim(c, K); files[`${sp}-${n}.webp`] = webp(t); box[sp][n] = b; }
    files[`${sp}-feather.webp`] = webp(trim(ART.plumelet(sp), 3)[0]);
    files[`${sp}.webp`] = webp(ART.flat(sp, 1.25, ART.ORDER.slice(1)), .84);
    files[`${sp}-back.webp`] = webp(ART.flat(sp, 1.25, ['tail']), .84);
  }
  files['bark.webp'] = webp(ART.bark(), .8);
  return { files, box };
});
let total = 0;
for (const [n, b] of Object.entries(files.files)) { const d = Buffer.from(b, 'base64'); total += d.length; writeFileSync(out + n, d); console.log(n, d.length); }
writeFileSync(out + 'parts.js', `// Made by scripts/render-birds.mjs: x, y, width, height of every part\nwindow.PARTS=${JSON.stringify(files.box)};\n`);
console.log('total', total);
await browser.close();
