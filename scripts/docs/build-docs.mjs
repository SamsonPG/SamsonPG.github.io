// Builds the product docs shown on the case-study pages (work/<product>/):
//   docs-src/<product>/docs.json lists Markdown files → static/docs/<product>/<out>.pdf + <out>.jpg (page-1 thumbnail)
//   docs.json "legacy" lists existing PDFs (e.g. the 2023 SoundShoppie designs) → copied + thumbnailed via pdf.js.
// Markdown may include generated tables with <!-- include: file.md --> and diagrams with ```mermaid blocks.
// node scripts/docs/build-docs.mjs [product ...]
import { chromium } from 'file:///G:/MY%20Company/TryTokka/trytokka/node_modules/playwright/index.mjs';
import { marked } from 'file:///G:/MY%20Company/TryTokka/trytokka-vscode-ext/node_modules/marked/lib/marked.esm.js';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'node:http';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = join(ROOT, 'docs-src');
const products = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(SRC).filter((d) => existsSync(join(SRC, d, 'docs.json')));
const MERMAID = 'https://cdn.jsdelivr.net/npm/mermaid@11.17.2/dist/mermaid.esm.min.mjs';
const MERMAID_ELK = 'https://cdn.jsdelivr.net/npm/@mermaid-js/layout-elk@1.0.2/dist/mermaid-layout-elk.esm.min.mjs';
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const page = (meta, body) => `<!doctype html><html><head><meta charset="utf-8"><title>${esc(meta.title)}</title>
<style>
@page{size:A4;margin:14mm 14mm 16mm}
@font-face{font-family:Inter;src:url('${pathToFileURL(join(ROOT, 'fonts', 'Inter-ExtraBold.woff2')).href}') format('woff2');font-weight:800}
body{font:10.5px/1.5 'Segoe UI',system-ui,sans-serif;color:#1c1917;margin:0}
.cover{border-bottom:3px solid #5b3a6e;padding:0 0 10px;margin:0 0 14px}
.cover .kicker{color:#5b3a6e;font-weight:700;letter-spacing:.04em;text-transform:uppercase;font-size:9.5px;margin:0}
.cover h1{font-family:Inter,'Segoe UI',sans-serif;font-weight:800;font-size:24px;margin:2px 0 4px;color:#3d2750}
.cover p{margin:0;color:#6b6570}
h2{font-size:14px;color:#3d2750;margin:16px 0 6px;padding-bottom:3px;border-bottom:1px solid #ebe4f0;break-after:avoid}
h3{font-size:11.5px;margin:12px 0 4px;break-after:avoid}h3 small{color:#6b6570;font-weight:400}
p{margin:4px 0 6px}ul,ol{margin:4px 0 8px 18px;padding:0}li{margin:2px 0}
table{width:100%;border-collapse:collapse;margin:4px 0 10px;font-size:9.5px;break-inside:auto}
th,td{border:1px solid #e4dcea;padding:3px 6px;text-align:left;vertical-align:top}th{background:#f3eef7;color:#3d2750}
tr{break-inside:avoid}code{font-family:Consolas,monospace;font-size:9px;background:#f6f2f9;padding:0 3px;border-radius:3px}
pre{background:#f6f2f9;padding:8px;border-radius:6px;overflow:hidden;font-size:9px}pre code{background:none;padding:0}
.mermaid{background:#f3ecfd;border-radius:10px;padding:10px;text-align:center;margin:8px 0 12px;break-inside:avoid}
.mermaid svg{max-height:236mm;width:auto!important;max-width:100%!important;height:auto}
blockquote{margin:6px 0;padding:6px 10px;border-left:3px solid #5b3a6e;background:#faf7fc;color:#3d2750}
.foot{margin-top:18px;padding-top:6px;border-top:1px solid #ebe4f0;color:#6b6570;font-size:9px}
</style></head><body>
<header class="cover"><p class="kicker">${esc(meta.kicker || '')}</p><h1>${esc(meta.title)}</h1><p>${esc(meta.subtitle || '')}</p></header>
${body}
<p class="foot">Samson P G · samsonpg.github.io · ${esc(meta.date || new Date().toISOString().slice(0, 10))}${meta.source ? ` · ${esc(meta.source)}` : ''}</p>
<script type="module">
if (!document.querySelector('.mermaid')) document.body.dataset.ready = '1';
else {
  const [{ default: mermaid }, { default: elk }] = await Promise.all([import('${MERMAID}'), import('${MERMAID_ELK}')]);
  mermaid.registerLayoutLoaders(elk);
  // GitDiagram's look: ELK orthogonal routing, pastel groups with mono caps titles, rounded shadowed boxes, mono file line + edge labels.
  mermaid.initialize({ startOnLoad: false, securityLevel: 'loose', theme: 'base', layout: 'elk',
    flowchart: { htmlLabels: true, curve: 'linear', padding: 12, nodeSpacing: 30, rankSpacing: 40 },
    elk: { nodePlacementStrategy: 'BRANDES_KOEPF', mergeEdges: false },
    er: { fontSize: 11 },
    themeVariables: { fontFamily: 'Segoe UI, system-ui, sans-serif', fontSize: '12px', primaryColor: '#f7f4ff', primaryBorderColor: '#b3a8d9',
      primaryTextColor: '#1f1a2e', lineColor: '#7a6ea3', clusterBkg: '#ece6fb', clusterBorder: '#cfc4f1', edgeLabelBackground: '#f3ecfd', tertiaryColor: '#f3ecfd' },
    themeCSS: '.cluster rect{rx:14px;ry:14px}.cluster-label .nodeLabel,.cluster-label span,.cluster-label p{font:600 9.5px Consolas,ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:#4b4f8c}'
      + '.node rect,.node polygon,.node circle,.node path{filter:drop-shadow(0 1px 1.5px rgba(50,30,90,.28))}.node rect{rx:8px;ry:8px}.nodeLabel{font-weight:600;line-height:1.25}'
      + '.nodeLabel code{display:block;font:400 9.5px Consolas,ui-monospace,monospace;color:#5c5873;background:none;padding:0;margin-top:1px}'
      + '.edgeLabel,.edgeLabel p,.edgeLabel span,.labelBkg{font:9.5px Consolas,ui-monospace,monospace;color:#3f3a55;background:#f3ecfd}.flowchart-link{stroke-width:1.3px}' });
  // Shared tones (GitDiagram's palette): write "class a,b blue" in any flowchart.
  const TONES = '\\nclassDef blue fill:#dde5ff,stroke:#8ea2e8,color:#1e2a5a\\nclassDef mint fill:#dcf3e6,stroke:#79c79a,color:#14432a'
    + '\\nclassDef amber fill:#fdecd6,stroke:#e2a95c,color:#5a3608\\nclassDef rose fill:#fde3e8,stroke:#e58ea2,color:#5c1427'
    + '\\nclassDef indigo fill:#e8e3fb,stroke:#9d8fe0,color:#2c2366\\nclassDef sand fill:#f6efe6,stroke:#c9b49a,color:#3f3222';
  document.querySelectorAll('.mermaid').forEach((el) => { if (/^\\s*flowchart/.test(el.textContent)) el.textContent += TONES; });
  mermaid.run({ querySelector: '.mermaid' }).then(() => { document.body.dataset.ready = '1'; }, (e) => { document.body.dataset.ready = 'error:' + e.message; });
}
</script>
</body></html>`;

const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
const report = [];
for (const product of products) {
  const dir = join(SRC, product);
  const manifest = JSON.parse(readFileSync(join(dir, 'docs.json'), 'utf8'));
  const out = join(ROOT, 'static', 'docs', product);
  mkdirSync(out, { recursive: true });
  for (const doc of manifest.docs || []) {
    let md = readFileSync(join(dir, doc.file), 'utf8').replace(/<!-- include: ([\w.-]+) -->/g, (_, f) => readFileSync(join(dir, f), 'utf8'));
    const html = marked.parse(md).replace(/<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g,
      (_, code) => `<pre class="mermaid">${code}</pre>`);
    const tmp = join(out, `${doc.out}.html`);
    writeFileSync(tmp, page({ ...manifest.meta, ...doc }, html));
    const p = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    await p.goto(pathToFileURL(tmp).href);
    await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 30000 });
    const state = await p.evaluate(() => document.body.dataset.ready);
    if (state !== '1') throw new Error(`${product}/${doc.file}: diagram failed — ${state}`);
    await p.pdf({ path: join(out, `${doc.out}.pdf`), format: 'A4', printBackground: true, margin: { top: '14mm', bottom: '16mm', left: '14mm', right: '14mm' } });
    await p.screenshot({ path: join(out, `${doc.out}.jpg`), type: 'jpeg', quality: 72, clip: { x: 0, y: 0, width: 794, height: 1123 } });
    await p.close();
    if (!process.env.KEEP_HTML) unlinkSync(tmp); // only the PDF and its thumbnail are published (KEEP_HTML=1 keeps it for checking)
    const pages = (readFileSync(join(out, `${doc.out}.pdf`), 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    report.push(`${product}/${doc.out}.pdf  ${pages} page(s)  ${Math.round(statSync(join(out, `${doc.out}.pdf`)).size / 1024)} KB`);
  }
  // Existing PDFs (kept as they are): copy and render page 1 with pdf.js for the thumbnail.
  if (manifest.legacy && manifest.legacy.length) {
    // The renderer page and the PDFs come from one local server (same origin), and the pdf.js worker
    // is started from a blob so a cross-origin worker script is allowed.
    const thumbPage = (file) => `<canvas id="c"></canvas><script src="${PDFJS}/pdf.min.js"></script><script>
        pdfjsLib.GlobalWorkerOptions.workerPort = new Worker(URL.createObjectURL(new Blob(["importScripts('${PDFJS}/pdf.worker.min.js')"], { type: 'text/javascript' })));
        pdfjsLib.getDocument('/pdf/' + ${JSON.stringify(encodeURIComponent(file))}).promise.then(async (d) => {`;
    let current = '';
    const srv = createServer((req, res) => {
      if (req.url.startsWith('/pdf/')) { const f = join(manifest.legacyDir, decodeURIComponent(req.url.slice(5))); res.writeHead(existsSync(f) ? 200 : 404, { 'content-type': 'application/pdf' }); return res.end(existsSync(f) ? readFileSync(f) : ''); }
      res.writeHead(200, { 'content-type': 'text/html' }); res.end(current);
    });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    for (const l of manifest.legacy) {
      copyFileSync(join(manifest.legacyDir, l.from), join(out, `${l.out}.pdf`));
      const p = await browser.newPage({ viewport: { width: 900, height: 1300 } });
      current = thumbPage(l.from) + `
          const pg = await d.getPage(1); const v = pg.getViewport({ scale: 794 / pg.getViewport({ scale: 1 }).width });
          const c = document.getElementById('c'); c.width = v.width; c.height = Math.min(v.height, 1123);
          await pg.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; document.body.dataset.pages = d.numPages; document.body.dataset.ready = '1'; },
          (e) => { document.body.dataset.ready = 'error:' + e.message; });</script>`;
      await p.goto(`http://127.0.0.1:${srv.address().port}/`);
      await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 30000 });
      const st = await p.evaluate(() => document.body.dataset.ready);
      if (st !== '1') throw new Error(`${l.from}: ${st}`);
      l.pages = Number(await p.evaluate(() => document.body.dataset.pages));
      await (await p.$('#c')).screenshot({ path: join(out, `${l.out}.jpg`), type: 'jpeg', quality: 72 });
      await p.close();
      report.push(`${product}/${l.out}.pdf  ${l.pages} page(s)  (2023 original)`);
    }
    srv.close();
  }
}
await browser.close();
console.log(report.join('\n'));
