// Renders a Mermaid file (e.g. a GitDiagram export) to a static SVG for a case-study page,
// so the page inlines it with no third-party script at runtime. Node `click` lines become links.
// node scripts/docs/render-diagram.mjs <input.mmd> <product>   → static/docs/<product>/code-diagram.svg
import { chromium } from 'file:///G:/MY%20Company/TryTokka/trytokka/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const [input, product] = process.argv.slice(2);
if (!input || !product) { console.error('usage: render-diagram.mjs <input.mmd> <product>'); process.exit(1); }
const src = readFileSync(input, 'utf8').replace(/^\uFEFF/, '');

const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
const page = await browser.newPage();
await page.setContent('<!doctype html><body></body>');
await page.addScriptTag({ url: 'https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js' });
const svg = await page.evaluate(async (code) => {
  // htmlLabels off: plain SVG text, so the result needs no foreignObject and scales cleanly.
  mermaid.initialize({ startOnLoad: false, securityLevel: 'loose', theme: 'base', flowchart: { htmlLabels: false, curve: 'basis' },
    themeVariables: { fontFamily: 'DM Sans, system-ui, sans-serif', fontSize: '14px', lineColor: '#64748b', primaryTextColor: '#0f172a' } });
  const { svg } = await mermaid.render('code-diagram', code);
  return svg;
}, src);
await browser.close();

if (!svg.includes('<svg') || !/<a\b/.test(svg)) throw new Error('render failed or node links missing');
const out = join(ROOT, 'static', 'docs', product, 'code-diagram.svg');
// Open file links in a new tab; drop the fixed max-width so CSS sizes it.
writeFileSync(out, svg.replace(/<a /g, '<a target="_blank" rel="noopener" ').replace(/style="max-width: [\d.]+px;"/, ''));
console.log(`${out}  ${Math.round(svg.length / 1024)} KB, ${(svg.match(/<a /g) || []).length} file links`);
