// Renders a Mermaid code map in GitDiagram's style to a WebP for a case-study page, for repos GitDiagram can't
// read (private ones). Same theme as the PDFs (mermaid-gitdiagram.mjs).
// node scripts/docs/render-codemap.mjs <map.mmd> <product>   → static/docs/<product>/codemap-<product>.webp
import { chromium } from 'file:///G:/MY%20Company/TryTokka/trytokka/node_modules/playwright/index.mjs';
import { readFileSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { MERMAID_SCRIPT } from './mermaid-gitdiagram.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const [input, product] = process.argv.slice(2);
if (!input || !product) { console.error('usage: render-codemap.mjs <map.mmd> <product>'); process.exit(1); }
const code = readFileSync(input, 'utf8').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#f3ecfd;font:13px 'Segoe UI',system-ui,sans-serif}
.mermaid{display:inline-block;padding:28px 32px 40px;background:#f3ecfd;position:relative;margin:0}
.mark{position:absolute;right:18px;bottom:12px;font:12px Consolas,monospace;color:#6b6290}
</style></head><body><div class="mermaid-wrap"><pre class="mermaid">${code}</pre></div>${MERMAID_SCRIPT}</body></html>`;

const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
const page = await browser.newPage({ viewport: { width: 1800, height: 1200 }, deviceScaleFactor: 2 });
await page.setContent(html);
await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
const state = await page.evaluate(() => document.body.dataset.ready);
if (state !== '1') throw new Error('diagram failed: ' + state);
await page.evaluate(() => { // natural size from the viewBox (Mermaid's width="100%" would shrink it to the container)
  const svg = document.querySelector('.mermaid svg'); const vb = svg.viewBox.baseVal;
  svg.removeAttribute('width'); svg.style.maxWidth = 'none'; svg.style.width = `${vb.width}px`; svg.style.height = `${vb.height}px`; });
await page.evaluate(() => { const m = document.createElement('span'); m.className = 'mark'; m.textContent = 'samsonpg.github.io · drawn from the code'; document.querySelector('.mermaid').appendChild(m); });
const png = join(ROOT, 'static', 'docs', product, `codemap-${product}.png`);
await (await page.$('.mermaid')).screenshot({ path: png });
await browser.close();
const out = png.replace(/\.png$/, '.webp');
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', png, '-vf', "scale='min(2400,iw)':-1", '-c:v', 'libwebp', '-quality', '84', out]);
unlinkSync(png);
console.log(out);
