// Sets <lastmod> in sitemap.xml to each page's last git commit date. Run after editing pages:
//   node scripts/sitemap-lastmod.mjs
// URLs served from other repos (e.g. /QR-Code/) have no file here and get no lastmod.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const SITE = 'https://samsonpg.github.io/';
const fileFor = (loc) => {
  const p = loc.slice(SITE.length);
  return !p ? 'index.html' : p.endsWith('/') ? `${p}index.html` : p;
};
const xml = readFileSync('sitemap.xml', 'utf8');
const eol = xml.includes('\r\n') ? '\r\n' : '\n';
let dated = 0;
const out = xml.replace(/(<url>\s*<loc>([^<]+)<\/loc>)(\s*<lastmod>[^<]*<\/lastmod>)?/g, (all, head, loc) => {
  const file = fileFor(loc);
  const date = existsSync(file) && execFileSync('git', ['log', '-1', '--format=%cs', '--', file], { encoding: 'utf8' }).trim();
  if (!date) return head;
  dated++;
  return `${head}${eol}    <lastmod>${date}</lastmod>`;
});
writeFileSync('sitemap.xml', out);
console.log(`sitemap.xml: ${dated} URLs dated`);
