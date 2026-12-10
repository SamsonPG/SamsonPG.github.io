// Builds the case-study pages work/<product>/index.html from docs-src/<product>/page.json + docs.json
// (docs and thumbnails come from build-docs.mjs). Same look as the homepage: styles.css + work/work.css.
// node scripts/docs/build-work-pages.mjs [product ...]
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = join(ROOT, 'docs-src');
const SITE = 'https://samsonpg.github.io';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const products = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(SRC).filter((d) => existsSync(join(SRC, d, 'page.json')));
const pagesOf = (file) => (readFileSync(file, 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;

const docCard = (product, d, era) => {
  const pdf = join(ROOT, 'static', 'docs', product, `${d.out}.pdf`);
  if (!existsSync(pdf)) throw new Error(`missing ${pdf}: run build-docs.mjs ${product} first`);
  const href = `../../static/docs/${product}/${d.out}.pdf`;
  const meta = `${pagesOf(pdf)} page${pagesOf(pdf) === 1 ? '' : 's'} · PDF · ${Math.max(1, Math.round(statSync(pdf).size / 1024))} KB`;
  return `<article class="doc">
        <a class="doc__thumb" href="${href}" target="_blank" rel="noopener" aria-label="Preview ${esc(d.title)} (PDF, opens in a new tab)">
          <img src="../../static/docs/${product}/${d.out}.jpg" alt="" width="794" height="1123" loading="lazy" decoding="async"></a>
        <div class="doc__body">
          <p class="doc__era">${era}</p>
          <h3>${esc(d.title.replace(/^[^—]+— /, '').replace(/^./, (c) => c.toUpperCase()))}</h3>
          <p>${esc(d.note || d.subtitle || '')}</p>
          <p class="doc__meta">${meta}</p>
          <div class="doc__actions"><a class="btn btn--fill" href="${href}" target="_blank" rel="noopener">Preview</a><a class="btn btn--line" href="${href}" download>Download</a></div>
        </div>
      </article>`;
};

for (const product of products) {
  const page = JSON.parse(readFileSync(join(SRC, product, 'page.json'), 'utf8'));
  const docs = JSON.parse(readFileSync(join(SRC, product, 'docs.json'), 'utf8'));
  const url = `${SITE}/work/${product}/`;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.name)} — case study · Samson P G</title>
<meta name="description" content="${esc(page.summary)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(page.name)} — case study · Samson P G">
<meta property="og:description" content="${esc(page.summary)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/static/docs/${product}/${docs.docs[0].out}.jpg">
<meta name="theme-color" content="#f8f6fa" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0c0a09" media="(prefers-color-scheme: dark)">
<link rel="icon" href="../../media/favicon.png" type="image/png" sizes="64x64">
<script>(function(){try{var s=localStorage.getItem('samsonpg-theme');var t=(s==='light'||s==='dark')?s:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);document.documentElement.style.colorScheme=t;}catch(e){document.documentElement.setAttribute('data-theme','light');}})();</script>
<link rel="stylesheet" href="../../styles.css">
<link rel="stylesheet" href="../work.css">
</head>
<body class="work-page">
<main class="work" id="main">
  <a class="work__back" href="../../#${esc(page.anchor || product)}">← Samson P G · all work</a>
  <header class="work__head">
    <p class="tag">${esc(page.kicker)}</p>
    <h1>${esc(page.name)}</h1>
    <p class="work__summary">${esc(page.summary)}</p>
    <div class="work__links">${(page.links || []).map((l) => `<a class="btn btn--${l.kind || 'line'}" href="${esc(l.href)}" target="_blank" rel="noopener noreferrer"${l.wake ? ` data-wake="${esc(l.wake)}"` : ''}>${esc(l.label)}</a>`).join('')}</div>
    ${page.note ? `<p class="work__note">${esc(page.note)}</p>` : ''}
  </header>

  ${page.glance ? `<section class="work__block" aria-labelledby="glance-h"><h2 id="glance-h">At a glance</h2>
    <ul class="glance">${page.glance.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
    ${page.stack ? `<ul class="chips" aria-label="Tech stack">${page.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}</section>` : ''}

  ${page.code ? `<section class="work__block" aria-labelledby="code-h"><h2 id="code-h">Explore the code</h2>
    <p>${esc(page.codeIntro || 'Public repositories. github.dev opens the code in a VS Code editor in your browser; GitDiagram draws an interactive map of the repository.')}</p>
    ${page.code.map((r) => `<div class="repo"><p class="repo__name">${esc(r.label)} <code>${esc(r.repo)}</code></p><div class="work__links">${[
      ['GitHub', `https://github.com/${r.repo}`], ['Open in VS Code (github.dev)', `https://github.dev/${r.repo}`], ['Interactive diagram (GitDiagram)', `https://gitdiagram.com/${r.repo}`],
    ].map(([label, href]) => `<a class="btn btn--line" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`).join('')}</div></div>`).join('\n    ')}
    ${page.diagram ? `<figure class="code-map"><div class="code-map__canvas">${readFileSync(join(ROOT, 'static', 'docs', product, 'code-diagram.svg'), 'utf8')}</div>
      <figcaption>${esc(page.diagram.caption)}</figcaption></figure>` : ''}</section>` : ''}

  ${page.figma ? `<section class="work__block" aria-labelledby="design-h"><h2 id="design-h">Design · Figma prototype</h2>
    <p>${esc(page.figma.caption || '')}</p>
    <div class="figma"><iframe title="${esc(page.name)} prototype in Figma" src="${esc(page.figma.embed)}" loading="lazy" allowfullscreen></iframe></div>
    <p><a class="btn btn--line" href="${esc(page.figma.open)}" target="_blank" rel="noopener noreferrer">Open in Figma ↗</a></p></section>` : ''}

  <section class="work__block" aria-labelledby="docs-h"><h2 id="docs-h">${esc(page.docsTitle || 'Architecture & documentation')}</h2>
    <p>${esc(page.docsIntro || 'Click a page to preview the PDF; Download saves it.')}</p>
    <div class="docs">${docs.docs.map((d) => docCard(product, d, 'As built · 2026')).join('\n      ')}</div></section>

  ${docs.legacy && docs.legacy.length ? `<section class="work__block" aria-labelledby="plan-h"><h2 id="plan-h">${esc(page.legacyTitle || 'The original plan')}</h2>
    <p>${esc(page.legacyIntro || '')}</p>
    <div class="docs">${docs.legacy.map((d) => docCard(product, d, page.legacyEra || 'Original plan')).join('\n      ')}</div></section>` : ''}

  <footer class="work__foot"><a href="../../">samsonpg.github.io</a> · <a href="../../Samson-P-G-CV.pdf">CV</a> · <a href="https://www.linkedin.com/in/samsonpg/" rel="noopener noreferrer" target="_blank">LinkedIn</a></footer>
</main>
${(page.links || []).some((l) => l.wake) ? '<script src="../../live-status.js" defer></script>' : ''}
</body>
</html>
`;
  mkdirSync(join(ROOT, 'work', product), { recursive: true });
  writeFileSync(join(ROOT, 'work', product, 'index.html'), html);
  console.log(`work/${product}/index.html  ${docs.docs.length} docs${docs.legacy ? ` + ${docs.legacy.length} original` : ''}${page.figma ? ' + Figma' : ''}`);
}
